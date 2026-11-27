# 07. Engine

Decode, render, play, export. This document exists mainly to prevent one class of bug: stutter, shutter and judder in the editor and in exported files. The rules below are not preferences. Each one closes a specific way that screen-demo editors go wrong.

## The smoothness rules

| # | Rule | The failure it prevents |
|---|---|---|
| R1 | **One renderer.** Preview and export call the same render code on the same scene data. They differ only in the target surface | Preview looks fine, export looks different or stutters |
| R2 | **Stateless scene.** The scene at time `t` is a pure function of the project and `t`. No integrators, springs or smoothing run in the render path; they are baked beforehand ([06](06-MOTION-DIRECTOR.md)) | After a seek, the camera or cursor "catches up" for a moment; preview and export diverge |
| R3 | **One clock.** During playback the audio device clock is master. Video frames are selected by time. Nothing is advanced by a timer | Video and audio drift; frames repeat or skip in a visible pattern |
| R4 | **Integer time.** Time is `i64` nanoseconds; frame boundaries use integer arithmetic | Float drift that drops or doubles a frame after a few minutes |
| R5 | **Own the decoder.** No HTML video element. Frames are decoded by the engine into a GPU frame cache | Imprecise seeking, decode stalls, a second hidden decode competing for the GPU |
| R6 | **Never show nothing.** While a seek is resolving, keep showing the last good frame, then replace it. No black frames, no flash | Flicker on scrub |
| R7 | **No CPU readback to the UI.** The preview is presented directly from the GPU through a swapchain | Per-frame cost that grows with resolution and causes pacing jitter |
| R8 | **Render off the UI thread**, present on the display's vsync with a waitable swapchain, with a hard frame budget | UI work (layout, scrolling a long panel) stealing frames from playback |
| R9 | **Cadence lock on variable-rate sources** (below) | Judder when a 60 Hz capture is shown on a 60 Hz grid |
| R10 | **Measure it.** Every build runs the smoothness analyzer on preview and export output ([12](12-QUALITY.md)) | Regressions that are real but hard to describe |

## Source normalisation

Recordings are variable frame rate with true timestamps ([05](05-CAPTURE.md)). The engine selects, for each output instant `t`, the source frame to show.

- **Default rule:** the frame with the greatest presentation time at or before `t` (hold the last frame).
- **Cadence lock:** capture timestamps carry small jitter around a regular cadence. If a source frame's time is within a small tolerance of an output tick, it is treated as belonging to that tick. Without this, a frame that arrived a millisecond "late" is shown one tick late, and the result is irregular repeats and skips even though nothing was dropped. The tolerance is a fraction of the frame interval and is tuned in S3 against real captures.
- **Static content:** long gaps with no new frame simply hold the last frame, which is correct.

## Decode service

One decoder per source, run ahead of the playhead.

| Aspect | Design |
|---|---|
| Backend | FFmpeg with D3D11VA, output as D3D11 textures on the engine's device |
| Cache | A ring of decoded GPU frames around the playhead (target: about two seconds either side), sized from available video memory |
| Prefetch | Direction-aware: forward when playing, both ways when scrubbing, nothing when idle |
| Seeking | Seek to the previous keyframe, decode forward to the target. Short GOPs ([05](05-CAPTURE.md)) keep this cheap. Frames decoded on the way are kept, so scrubbing nearby is instant |
| Scrubbing | The playhead moves immediately; the displayed frame is the nearest cached one and is replaced as exact frames arrive (R6) |
| Multiple sources | Screen and webcam are decoded independently and synchronised by timestamp |
| Errors | A corrupt or missing frame holds the previous one and is logged; it never stops playback |
| 4K and high frame rate | If decode cannot keep up, the preview lowers its **preview resolution** (not its frame rate or its accuracy) and says so in the corner. Export is never degraded |
| Proxies | Not by default. The scrub benchmark in S3 decides whether an optional background proxy for very large sources is needed |

## Scene and render graph

The scene at time `t` is evaluated into an ordered list of layers, then drawn in one pass sequence.

1. **Background**: wallpaper, colour, gradient, image, looping video, optional blur.
2. **Screen layer**: the source frame, cropped, transformed by the camera track, with rounded corners, border and shadow.
3. **Webcam layer(s)**: shape mask, optional background-removal mask, border, shadow, zoom-reactive size.
4. **Cursor layer**: from the baked cursor track; click effects.
5. **Annotations**: text, arrows, shapes, images, privacy blur and pixelate regions.
6. **Captions**: laid out text with the chosen style.
7. **Overlays**: keystroke pills, spotlight.
8. **Post**: motion blur, optional vignette, final dither.

Shaders (HLSL, compiled at build): colour conversion, camera transform with high-quality resampling, signed-distance-field rounded corners, borders and shadows, gradient, dual-filter blur, mask composite, text and glyph atlas draw, motion blur, dither.

### Quality choices

- Work in a **16-bit float** intermediate and convert to 8-bit at the end with a **dither** pass. This removes visible banding in gradients and soft shadows, a common complaint on flat backgrounds.
- Blend and blur in a linear colour space where it matters (shadows, blur); do the camera resampling with a high-quality filter, not bilinear, so text stays sharp when zoomed.
- Text is rasterised through DirectWrite into a glyph atlas and drawn on the GPU.
- The cursor and annotation sprites are drawn from vector or high-resolution sources, so they stay crisp at 4x zoom.

### Motion blur

Preview: velocity-based blur from the camera and cursor tracks. Export: **temporal supersampling**, rendering several sub-frame positions per output frame and accumulating them, with a configurable shutter angle (default 180 degrees). Both consume the same tracks.

## Playback controller

States: stopped, playing, scrubbing, seeking. A single controller owns the playhead.

- **Playing:** the audio thread drives the master clock; the render thread reads it, asks the decode service for the frame at that time, evaluates the scene and presents. If a frame is late the engine drops **display** frames, never audio.
- **Scrubbing and stepping:** frame-accurate. Arrow keys step one output frame.
- **Speed regions:** the playhead uses the speed map; audio is time-stretched with pitch preserved up to a limit (2x) and muted above it, configurable.
- **Loop and range play:** supported; the loop point is sample-accurate for audio.
- **The UI** never receives a per-frame event. It receives clock sync a few times per second and extrapolates the playhead locally.

## The preview surface

A swapchain in a child window, using a flip-model presentation chain with a waitable object. It is resized without recreating decode state. Selection boxes, handles, snap guides and the safe-area overlay are drawn by the engine in a final pass (D3 in [04](04-TECH-STACK.md)); the page forwards pointer events and receives the resulting commands.

## Export

The export engine is a second, independent engine instance.

```mermaid
flowchart LR
    N["Output frame n"] --> T["t = n / fps<br/>through the speed map"]
    T --> D["Decode source frame<br/>(cadence lock)"]
    T --> S["Scene at t"]
    D & S --> R["Render (supersampled if blur on)"]
    R --> C["Dither, convert to NV12"]
    C --> E["Hardware encode"]
    A["Audio mixdown:<br/>decode, voice chain,<br/>loudness"] --> M["Mux"]
    E --> M
```

- **Frame-index driven.** Frame `n` is rendered at `t = n / fps` by exact integer arithmetic, so the output has a perfectly regular cadence by construction.
- **Time mapping.** Speed regions map output time to source time; effects are evaluated at source time so zooms and cursor stay glued to the picture.
- **Audio** is mixed offline from the decoded tracks through the voice chain ([08](08-AUDIO.md)), loudness-normalised, and encoded in parallel with video.
- **Encoder chain** is the same as capture: GPU encoder, then software fallback, always visible to the user.
- **Controls:** progress with time remaining, pause, cancel, and resume after a crash from the last completed segment.
- **GIF:** the same renderer, with a custom palette generator and dithering, size presets and loop control.
- **After export,** the smoothness report ([12](12-QUALITY.md)) checks the file's frame timing and reports anything unusual (EXP-08).

## Performance budgets (targets)

To be replaced by measured values after S3 and S6.

| Stage | 1080p60 | 4K60 |
|---|---|---|
| Frame budget (60 Hz) | 16.6 ms | 16.6 ms |
| Decode (hardware) | under 2 ms | under 5 ms |
| Scene evaluation (CPU) | under 0.3 ms | under 0.3 ms |
| Render, all effects | under 4 ms | under 9 ms |
| Present and wait | remainder | remainder |
| Video memory for caches | under 1.5 GB | under 3 GB |

## Diagnostics

- GPU timestamp queries around each pass, written to a **frame trace** the analyzer consumes.
- An in-app developer overlay (`Ctrl+Shift+D`) shows per-pass times, cache hit rate, dropped display frames and decode queue depth.
- `tracing` spans for seek, decode and present, so a user-reported hitch can be located from a log.

## Failure handling

| Failure | Behaviour |
|---|---|
| Device lost or driver reset | Recreate the device, swapchain, caches and shaders; keep the playhead; show a brief notice |
| Decoder error on a frame | Hold the previous frame, mark the frame, continue |
| Out of video memory | Shrink caches first, then preview resolution; never crash |
| Export encoder failure | Restart the encoder from the last segment boundary, or fall to the next encoder, with a notice |
