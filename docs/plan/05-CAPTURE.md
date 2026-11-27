# 05. Capture

Everything that happens between pressing Record and having a take on disk. All of it runs in `drr-recorder.exe` ([03](03-ARCHITECTURE.md)). Microphone quality has its own document: [08](08-AUDIO.md).

## Principles

1. **Capture raw, decide later.** Video is stored near-transparent, audio lossless, input as data. The cursor is never baked into the picture.
2. **One timebase.** Every frame, audio packet and input event is stamped with the Windows performance counter (QPC) at the moment it is received, converted to integer nanoseconds from take start. Nothing is aligned afterwards by guesswork.
3. **Frames stay on the GPU** from capture to encode. No CPU copies on the hot path.
4. **Say what happened.** A take records its own health (drops, drift, encoder used). Failures are shown, never hidden.

## Screen capture

| Topic | Decision |
|---|---|
| API | Windows Graphics Capture (WGC). Desktop Duplication is the fallback where WGC is unavailable or misbehaves |
| Cursor | Excluded from the captured frames using WGC's cursor-capture switch, so the cursor can be redrawn from telemetry. Systems that cannot exclude it fall back to capture with the cursor and a clear notice (verify: S2) |
| Capture border | Request borderless capture where the OS allows it; otherwise accept the system border and crop it out (verify: S2) |
| Sources | Display, window, region of a display |
| Window capture | Two modes. **Window**: the clean window surface, occlusion-proof, no popups. **Window area**: a crop of the display that follows the window, so menus and popups are included |
| Window resize | The encoded canvas is fixed when the take starts. A resized window is placed 1:1 (never upscaled) and its rectangle is logged so the editor can re-frame it per frame |
| DPI and monitors | Per-monitor DPI awareness (v2). All coordinates are physical pixels; the monitor layout and scale factors are stored in the take |
| Multi-GPU | Capture runs on the adapter that owns the display. The encoder is chosen on the same adapter when possible; otherwise a counted cross-adapter copy is used and recorded in the health data. The integrated-plus-discrete case is a mandatory test (verify: S2) |
| HDR | Detect an HDR display, capture the floating-point surface, tone-map to SDR on the GPU. Never save washed-out captures (P2) |
| Frame rate | See below |
| Colour | Convert BGRA to NV12 on the GPU with the BT.709 matrix, tag the stream limited range BT.709 |

### Frame timing: variable rate with true timestamps

Windows delivers a frame when the screen changes, up to the display refresh rate, and nothing on a static screen. Forcing a constant rate in the recorder with a timer introduces judder, because timer ticks and frame arrivals drift against each other.

Decision: **record with the true arrival timestamp of every frame** (variable frame rate in the file) and let the editor engine produce a constant rate at render time, using the cadence-lock rule in [07](07-ENGINE.md#source-normalisation). A cap on delivery rate (WGC supports a minimum update interval on recent builds, verify: S2) keeps a 144 Hz display from producing 144 fps when the user asked for 60.

## Encoding

| Topic | Decision |
|---|---|
| Encoder order | NVENC, AMF or QSV on the capture adapter, then the other GPU encoders, then Media Foundation software H.264. The HUD always shows the encoder in use |
| Codec | HEVC by default for 4K, H.264 for 1080p and below, AV1 where the GPU has it (P2). The choice is a setting |
| Purpose | The recording is an **intermediate**: it will be re-encoded at export. Quality matters more than size |
| Rate control | Constant-quality mode with a high quality target, with a VBR ceiling as a guard. Three named tiers: Studio, Balanced, Compact |
| GOP | Closed GOP, keyframe at least every 0.5 s, **no B-frames**. Short GOPs make scrubbing cheap; the cost is a larger file. Defaults are targets to confirm in S3 |
| Chroma | 4:2:0 by default. A 4:4:4 option for crisper coloured text is evaluated in S2 and S3, because many hardware decoders cannot play it |
| Container | Matroska for the video intermediate: tolerant of crashes, handles variable frame rate, flushed about once a second |
| Disk | Estimated rate shown in the HUD before recording; low-space warning; stop-gracefully threshold |

## Input telemetry

Captured by a dedicated thread, written to `input.drrin`, a compact binary stream.

| Signal | Source | Notes |
|---|---|---|
| Pointer position | Low-level mouse hook and Raw Input, QPC-stamped on receipt | At the hardware rate, often 500 to 1000 Hz. Delta-coded. Which source is more precise is decided in S5 |
| Buttons and wheel | Same | Press and release with position |
| Cursor shape | Current cursor handle each change, rasterised with hotspot, deduplicated by hash | Mapped to a semantic type (arrow, hand, text, resize, busy, other) when it matches a system cursor, so themes can substitute |
| Keyboard activity | Low-level keyboard hook | **Off by default.** Modes: off, shortcuts only. Typed characters are never stored |
| Focus and caret | UI Automation focus events and the caret rectangle | Best effort. Drives caret-aware zoom ([06](06-MOTION-DIRECTOR.md)) |
| Window rectangles | Window events for captured and foreground windows | Needed for window capture re-framing |
| Monitor layout | Display enumeration at take start and on change | Physical pixels and scale factors |
| Markers | Hotkey during recording | Zoom or highlight markers with the pointer position |

The file begins with a header (format version, QPC frequency, take start) and is a sequence of typed, length-prefixed records. Unknown record types are skipped, so newer recorders stay readable by older editors.

## Audio capture

Summary only; the full specification is [08](08-AUDIO.md).

- Microphone and system audio are **separate files**, never mixed at capture.
- Microphone: WASAPI shared mode, raw stream where the driver supports it, event-driven, floating point, device-native sample rate. No echo cancellation, noise suppression or automatic gain at capture.
- System audio: loopback of the render endpoint, with this application's own output excluded.
- Both are written as lossless FLAC with QPC-mapped start times so they stay in sync with video across long takes.

## Webcam (P2)

Media Foundation capture, highest quality format the camera offers, hardware-encoded to its own Matroska file with QPC timestamps. A floating preview shows the same frames (shared texture, no second capture). The preview window is excluded from the capture.

## HUD, hotkeys, countdown, picker

| Part | Behaviour |
|---|---|
| Recording HUD | A compact floating pill: source chips, microphone with live meter, system audio toggle, webcam toggle, the Record button, timer. Excluded from capture using the OS's exclude-from-capture window setting. Draggable; remembers its position per monitor |
| Source picker | Live thumbnails of displays and windows. Hover highlights a window on screen. Region selection shows size, snaps to window edges, offers aspect presets, remembers the last region |
| Countdown | 3-2-1 overlay, excluded from capture, cancellable |
| Hotkeys | Registered globally. Defaults: `Ctrl+Alt+R` start/stop, `Ctrl+Alt+P` pause, `Ctrl+Alt+M` marker at pointer, `Ctrl+Alt+K` keystroke overlay. All rebindable; conflicts are detected |
| Pause | Pausing removes the paused interval from the timeline; the gap is recorded in the take |

## The take manifest

Each take has a `session.json` written at start and updated at stop. It makes the recording self-describing so the editor never has to guess.

```json
{
  "format": 1,
  "take_id": "…",
  "started_utc": "2026-11-26T10:15:00Z",
  "qpc_frequency": 10000000,
  "monitors": [{ "id": 0, "rect": [0,0,2560,1440], "scale": 1.25, "refresh_hz": 144 }],
  "screen": { "file": "screen.mkv", "source": "display:0", "encoder": "nvenc-hevc", "fps_cap": 60 },
  "audio": [
    { "role": "mic", "file": "mic.flac", "device": "…", "rate": 48000, "raw_mode": true },
    { "role": "system", "file": "sys.flac", "rate": 48000 }
  ],
  "input": { "file": "input.drrin", "keyboard": "off" },
  "health": { "dropped_frames": 0, "max_gap_ms": 22.1, "audio_discontinuities": 0, "clock_drift_ppm": { "mic": 11 } },
  "pauses": []
}
```

## Recovery

A `.recording` marker exists while a take is in progress. On the next launch, any take with a marker and no clean stop is offered for recovery: the recorder-side files are re-indexed (a lossless remux), the manifest is completed from what exists, and the take opens like any other. The aim is zero lost takes ([12](12-QUALITY.md)).

## Failure table

| Situation | Behaviour |
|---|---|
| Chosen encoder cannot start | Next encoder in the chain, with a visible notice and the reason |
| No encoder works | Refuse to start and say why. No silent low-quality mode |
| Window closes mid-take | That source ends; the take continues if another source exists |
| Display disconnected | Stop the affected source cleanly and keep what exists |
| Microphone removed | Continue; mark the gap; notify |
| Microphone permission denied by Windows | A clear message with the exact Settings page to open |
| Disk full | Early warning, then graceful stop with the take intact |
| Capture falls behind | Drop the oldest queued frame, count it in `health`, show a HUD warning if it persists |

## Proven by spikes

- **S2** (capture to encode on this machine's integrated plus discrete GPUs, borderless and cursor-less capture, rate capping).
- **S4** (raw microphone capture compared against the alternatives, drift measurement).
- **S5** (which pointer source is more precise).
