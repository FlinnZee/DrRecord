# 08. Voice Studio

Why the microphone sounds bad in many screen recorders, and the plan so that it does not here.

## Why microphones sound bad in screen recorders

These are the usual causes. The pre-flight check ([05](05-CAPTURE.md), REC-10) detects the ones it can.

| Cause | Effect |
|---|---|
| **Call-style processing at capture** (echo cancellation, noise suppression and automatic gain applied by the browser or OS) | Thin, pumping, "on a phone call" voice; breaths and word endings chopped |
| **Operating-system "audio enhancements"** on the device | Unpredictable extra processing that differs per machine |
| **Bluetooth headset microphone** | When the headset switches to its hands-free profile, the mic drops to narrow-band mono, often 8 or 16 kHz. This sounds terrible and is not a software bug |
| **Mono downmix, low-bitrate lossy encode, 16-bit capture** | Lost detail and headroom before any editing |
| **Wrong or default device** | The laptop array microphone instead of the headset or USB microphone |
| **Bad gain staging** | Too quiet (noise floor audible after boosting) or clipped |
| **Separate clocks** | Voice drifts out of sync with video over a long take |
| **Room and echo** | Speaker output leaking into the microphone |

## Capture specification

| Topic | Decision |
|---|---|
| API | WASAPI, shared mode, event-driven, low-latency client where available |
| Processing | **None at capture.** Request the raw stream so driver and OS effects are bypassed; if the device cannot, say so and name the setting to turn off. No echo cancellation, noise suppression or gain control in the capture path |
| Format | Device-native sample rate, floating point internally |
| Channels | Keep what the device provides. A "stereo" microphone with identical channels is detected and stored mono |
| Storage | Lossless **FLAC, 24-bit**, one file per source. Never mixed with system audio at capture |
| Gain | The application never changes system volume silently. The pre-flight check can suggest a level |
| Sync | Each packet is mapped to the QPC timebase. The device clock's drift against QPC is measured over the take and **corrected at mix and export time** with a very small resampling ratio, so the voice stays in sync over multi-hour recordings |
| Pause | Recorded as a gap, not a splice |
| Errors | Discontinuities and device changes are counted in the take health record |

System audio is captured separately by loopback with this application's own output excluded. Per-application capture is planned for P3 on Windows builds that support it (verify: S4).

## Processing chain (non-destructive)

The raw file is never altered. The chain is a set of instructions in the project, applied in preview from a cache and at export.

| # | Stage | Notes |
|---|---|---|
| 1 | Trim and fades | Sample-accurate |
| 2 | High-pass filter | About 70 to 90 Hz, removes rumble and handling noise |
| 3 | Hum removal | Detects 50 or 60 Hz mains hum and harmonics and notches them |
| 4 | **Neural denoise** | Strength 0 to 100. Runs offline into a cache so editing stays responsive; a real-time variant is used for monitoring |
| 5 | Gate or expander | Soft, with hold and look-ahead so word starts are not clipped |
| 6 | De-esser | Split-band, only acts on harsh sibilance |
| 7 | Compressor | Feed-forward, soft knee, gentle ratio, automatic make-up |
| 8 | Equaliser | Presets (Clarity, Warm, Broadcast, Flat) plus a four-band parametric |
| 9 | Limiter | True-peak limited to leave headroom |
| 10 | **Loudness normalisation** | At export. Measure integrated loudness and apply one static gain to reach the target, then the limiter |

A **Clean voice** control in the inspector drives stages 2 to 9 together for the common case, with a drawer of the individual stages for people who want them.

### Mixing with system audio

System audio is mixed under the voice with **ducking**: it lowers while speech is present and returns after. The balance control is one slider with a sensible default.

### Loudness targets

Destination presets carry their own target: voice-led web video around -16 LUFS integrated, music-heavy or streaming-platform presets around -14 LUFS, with a true-peak ceiling of about -1 dBTP. Targets are measured with an EBU R128 meter and shown live in the editor.

## Echo removal (P3)

When the user records with speakers and a microphone, the speaker output leaks into the mic. Because the system audio is recorded separately, it is a **perfect reference signal**. Offline echo cancellation (delay estimation followed by an adaptive filter) removes the bleed far more cleanly than real-time call processing can. The editor reports how much echo was removed.

## Pre-flight check and mic check

Before recording, and on demand (AUD-05):

| Measure | How | Result |
|---|---|---|
| Device type | Endpoint name, form factor and sample rate | Warn on Bluetooth hands-free microphones and on laptop array microphones |
| Noise floor | Two seconds of room tone | Red, amber or green |
| Speech level | A few seconds of the user reading a line | Suggest raising or lowering the input gain |
| Clipping | Peak of the test | Red if any |
| Echo risk | Speakers active and a non-headset mic | Amber with a suggestion to use headphones or enable echo removal |
| Raw mode | Whether the driver honoured the raw request | Names the exact setting to change if not |

The result is a plain-language verdict with one recommended action, and a playback of the test so the user can hear it.

## Interface

- Waveform and a live **loudness meter** (momentary, short-term, integrated, true peak).
- **A/B toggle between original and processed**, **level-matched** so the louder one does not just sound better.
- One main control, an Advanced drawer, and per-stage bypass.
- Presets for common voices and rooms.

## Export

AAC at 48 kHz stereo, at least 192 kbps, using the encoder bundled in the media library (no non-free encoder). Lossless FLAC or WAV for audio-only export. Opus for WebM if added.

## How we will know it works

A small reference set: three microphones (laptop, headset, USB) across five rooms. Measured per recording: noise floor, signal-to-noise estimate, integrated loudness, loudness range, true peak and spectral balance. Then **blind listening comparisons** against a call-style capture path. The release gate is in [12](12-QUALITY.md).

## Device pitfalls to test

| Device or situation | Test |
|---|---|
| Bluetooth headset | Pre-flight warning appears; take quality is reported honestly |
| USB microphone with built-in processing | Raw mode behaviour |
| Laptop vendor "voice enhancement" | Raw request honoured or named |
| Virtual devices (broadcast or mixer software) | Detected and labelled |
| Sample rate 44.1, 48, 96 kHz | No resampling at capture; correct at mix |
| Device removed or changed mid-take | Gap marked, take intact |
| Windows microphone privacy setting off | Clear message with a link to the exact page |

## Dependencies to confirm

Time-stretch with pitch preservation for preview and export (a permissively licensed library, verify licence), neural denoise model licence, and the echo-cancellation approach. All subject to [`../legal/DEPENDENCY-POLICY.md`](../legal/DEPENDENCY-POLICY.md).
