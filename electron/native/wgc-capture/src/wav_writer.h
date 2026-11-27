#pragma once

// Uncompressed WAV writer used to keep lossless audio masters beside a recording.
//
// Two masters are written by the capture helper:
//   <take>.audio.wav  the exact PCM programme fed to the AAC encoder (mic + system mix),
//                     placed on the file's timeline, so export can decode it instead of
//                     the lossy AAC track and the take is compressed only once, at export.
//   <take>.mic.wav    the microphone exactly as WASAPI delivered it: device-native rate,
//                     format and channels, unity gain, no processing.
//
// WAVE_FORMAT_EXTENSIBLE header, sizes patched on close. RIFF sizes are 32-bit, so a
// master stops growing just under 4 GiB (about 6 hours of 48 kHz 16-bit stereo) and says so
// once on stderr; the recording itself is unaffected.

#include "mf_encoder.h"

#include <windows.h>

#include <cstdint>
#include <cstdio>
#include <iostream>
#include <mutex>
#include <string>
#include <vector>

class WavWriter {
public:
    WavWriter() = default;
    WavWriter(const WavWriter&) = delete;
    WavWriter& operator=(const WavWriter&) = delete;
    ~WavWriter() { close(); }

    bool open(const std::wstring& path, const AudioInputFormat& format) {
        std::scoped_lock lock(mutex_);
        if (file_ || path.empty() || format.blockAlign == 0 || format.sampleRate == 0) {
            return false;
        }
        if (_wfopen_s(&file_, path.c_str(), L"wb") != 0 || !file_) {
            file_ = nullptr;
            std::cerr << "WARNING: could not open lossless audio master for writing" << std::endl;
            return false;
        }
        format_ = format;
        dataBytes_ = 0;
        capped_ = false;
        writeHeaderLocked();
        return true;
    }

    bool isOpen() const {
        std::scoped_lock lock(mutex_);
        return file_ != nullptr;
    }

    // Appends bytes as they arrive (the raw microphone stream).
    void append(const BYTE* data, DWORD byteCount) {
        std::scoped_lock lock(mutex_);
        writeLocked(data, byteCount);
    }

    // Places bytes at the sample position of `timestampHns` on the file timeline: a gap is
    // filled with silence and an overlap is dropped, so sample N of the WAV is always at
    // N / rate seconds, the same instant the encoder stamped.
    void writeAt(const BYTE* data, DWORD byteCount, int64_t timestampHns) {
        std::scoped_lock lock(mutex_);
        if (!file_ || !data || byteCount == 0) {
            return;
        }
        const uint64_t frame =
            static_cast<uint64_t>(timestampHns < 0 ? 0 : timestampHns) * format_.sampleRate / 10'000'000ULL;
        const uint64_t expected = frame * format_.blockAlign;
        if (expected > dataBytes_) {
            const uint64_t gap = expected - dataBytes_;
            static const std::vector<BYTE> zeros(64 * 1024, 0);
            uint64_t left = gap;
            while (left > 0 && file_ && !capped_) {
                const DWORD n = static_cast<DWORD>(left < zeros.size() ? left : zeros.size());
                writeLocked(zeros.data(), n);
                left -= n;
            }
        } else if (expected < dataBytes_) {
            const uint64_t overlap = dataBytes_ - expected;
            if (overlap >= byteCount) {
                return;
            }
            data += overlap;
            byteCount -= static_cast<DWORD>(overlap);
        }
        writeLocked(data, byteCount);
    }

    void close() {
        std::scoped_lock lock(mutex_);
        if (!file_) {
            return;
        }
        writeHeaderLocked();
        std::fclose(file_);
        file_ = nullptr;
    }

private:
    static constexpr uint64_t kMaxDataBytes = 0xFFFFFFFFULL - 256;

    void writeLocked(const BYTE* data, DWORD byteCount) {
        if (!file_ || capped_ || !data || byteCount == 0) {
            return;
        }
        uint64_t allowed = byteCount;
        if (dataBytes_ + allowed > kMaxDataBytes) {
            allowed = kMaxDataBytes - dataBytes_;
            allowed -= allowed % format_.blockAlign;
            capped_ = true;
            std::cerr << "WARNING: lossless audio master reached the 4 GiB WAV limit; "
                         "the rest of the take keeps only the encoded track"
                      << std::endl;
        }
        if (allowed > 0) {
            const size_t written = std::fwrite(data, 1, static_cast<size_t>(allowed), file_);
            dataBytes_ += written;
        }
    }

    static void put16(std::vector<BYTE>& out, uint16_t v) {
        out.push_back(static_cast<BYTE>(v & 0xFF));
        out.push_back(static_cast<BYTE>(v >> 8));
    }
    static void put32(std::vector<BYTE>& out, uint32_t v) {
        for (int i = 0; i < 4; ++i) {
            out.push_back(static_cast<BYTE>((v >> (8 * i)) & 0xFF));
        }
    }

    void writeHeaderLocked() {
        const bool isFloat = format_.subtype == MFAudioFormat_Float;
        const uint32_t dataSize = static_cast<uint32_t>(dataBytes_);
        std::vector<BYTE> h;
        h.reserve(68);
        h.insert(h.end(), {'R', 'I', 'F', 'F'});
        put32(h, 4 + (8 + 40) + (8 + dataSize));
        h.insert(h.end(), {'W', 'A', 'V', 'E', 'f', 'm', 't', ' '});
        put32(h, 40);
        put16(h, 0xFFFE);  // WAVE_FORMAT_EXTENSIBLE
        put16(h, static_cast<uint16_t>(format_.channels));
        put32(h, format_.sampleRate);
        put32(h, format_.sampleRate * format_.blockAlign);
        put16(h, static_cast<uint16_t>(format_.blockAlign));
        put16(h, static_cast<uint16_t>(format_.bitsPerSample));
        put16(h, 22);
        put16(h, static_cast<uint16_t>(format_.bitsPerSample));
        const uint32_t mask = format_.channels == 1 ? 0x4u : (format_.channels == 2 ? 0x3u : 0u);
        put32(h, mask);
        // KSDATAFORMAT_SUBTYPE_PCM / _IEEE_FLOAT: {0000000X-0000-0010-8000-00AA00389B71}
        put32(h, isFloat ? 3u : 1u);
        put16(h, 0x0000);
        put16(h, 0x0010);
        h.insert(h.end(), {0x80, 0x00, 0x00, 0xAA, 0x00, 0x38, 0x9B, 0x71});
        h.insert(h.end(), {'d', 'a', 't', 'a'});
        put32(h, dataSize);

        _fseeki64(file_, 0, SEEK_SET);
        std::fwrite(h.data(), 1, h.size(), file_);
        _fseeki64(file_, 0, SEEK_END);
        std::fflush(file_);
    }

    mutable std::mutex mutex_;
    FILE* file_ = nullptr;
    AudioInputFormat format_{};
    uint64_t dataBytes_ = 0;
    bool capped_ = false;
};

// `C:\x\recording-1.mp4` + `.audio.wav` -> `C:\x\recording-1.audio.wav`
inline std::string losslessSidecarPath(const std::string& outputPath, const char* suffix) {
    const size_t slash = outputPath.find_last_of("\\/");
    const size_t dot = outputPath.find_last_of('.');
    const std::string stem =
        (dot != std::string::npos && (slash == std::string::npos || dot > slash)) ? outputPath.substr(0, dot)
                                                                                   : outputPath;
    return stem + suffix;
}
