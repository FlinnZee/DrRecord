# 02. Features

Every feature has an ID, a phase and a one-line spec. Phases are defined in [13](13-ROADMAP.md): **P1** minimum useful product, **P2** full editor, **P3** differentiators and polish, **P4** later or undecided.

The target is full coverage of a modern screen-demo editor (recording, motion polish, webcam, annotations, captions, audio, export) plus the features marked **NEW**, which are where this product goes further.

## REC: Recording

| ID | Feature | Phase | Spec |
|---|---|---|---|
| REC-01 | Display capture | P1 | Any monitor, native resolution up to 5K, 30/60/120 fps, GPU-resident frames |
| REC-02 | Window capture | P1 | Follows move, resize, minimise; correct under DPI scaling; popups included |
| REC-03 | Region capture | P1 | Drag a rectangle; snaps to window edges; remembers last region |
| REC-04 | Microphone | P1 | Native raw capture, device picker, live meter, clip indicator ([08](08-AUDIO.md)) |
| REC-05 | System audio | P1 | Loopback capture that excludes this app's own sound; per-application capture in P3 |
| REC-06 | Webcam | P2 | Recorded as its own track with a floating live preview |
| REC-07 | Input telemetry | P1 | Cursor position, shape, buttons, wheel, keyboard activity, focus; cursor not baked into video |
| REC-08 | Recording HUD | P1 | Floating pill, excluded from the capture, draggable, remembers position |
| REC-09 | Countdown, pause, hotkeys | P1 | 3-2-1 overlay, pause/resume, global hotkeys, all rebindable |
| REC-10 | **NEW** Pre-flight check | P1 basic, P2 full | Level, noise floor, clipping, echo risk, Bluetooth-headset warning, disk space, encoder availability |
| REC-11 | Mark at pointer | P1 | Hotkey during recording drops a zoom or highlight marker at the pointer |
| REC-12 | Crash-safe recording | P1 | Takes are written so an interrupted recording is recoverable on next launch |
| REC-13 | Notes / teleprompter | P2 | Window excluded from capture; adjustable speed and size |
| REC-14 | Camera-only recording | P2 | Record the webcam without a screen source |
| REC-15 | Multi-monitor and hybrid GPU | P1 | Correct on mixed-DPI monitors and on machines with integrated plus discrete GPUs |
| REC-16 | HDR displays | P2 | Detect HDR, tone-map to SDR so captures are not washed out |
| REC-17 | Live ink | P4 | Draw on screen while recording |
| REC-18 | Voice-over into a project | P3 | Record audio over an existing edit while watching it |

## CUR: Cursor and camera (the Motion Director, see [06](06-MOTION-DIRECTOR.md))

| ID | Feature | Phase | Spec |
|---|---|---|---|
| CUR-01 | Cursor as a separate layer | P1 | Captured shapes (arrow, hand, I-beam, resize, busy, custom) redrawn at any size, crisp at any zoom |
| CUR-02 | Cursor themes and size | P1 size, P2 themes | Original art pack, user-supplied cursors, size slider |
| CUR-03 | Path cleanup and Glide | P1 | Removes hand jitter, keeps intent; cursor lands exactly on click targets at click time |
| CUR-04 | Click effects | P1 | Ripple, bounce, highlight ring; optional click sound |
| CUR-05 | Idle hide | P1 | Cursor fades after a configurable idle time |
| CUR-06 | **NEW** Auto-zoom from intent | P1 | Proposals from clicks, typing, drags and scrolling, reviewable as ticks on the timeline |
| CUR-07 | Manual zoom regions | P1 | Depth, duration, easing, pixel-precise focus, fixed or following |
| CUR-08 | **NEW** Look-ahead camera follow | P1 | Camera starts moving before the cursor arrives; dead-zone so it does not chase |
| CUR-09 | Motion presets | P1 | Steady, Film, Snap, Raw, plus saved custom presets |
| CUR-10 | Motion blur | P2 | Camera and cursor, shutter-angle control, sub-frame sampling in export |
| CUR-11 | Caret-aware zoom | P2 | While typing, the camera frames the text caret and the line being written |
| CUR-12 | Cursor loop mode | P3 | Cursor returns to start for seamless GIF loops |
| CUR-13 | Spotlight | P3 | Dim everything except around the cursor |
| CUR-14 | 3D tilt camera | P4 | Perspective tilt on zoom |
| CUR-15 | Keystroke overlay | P3 | Opt-in; shows shortcuts as pills; never records typed text |

## EDT: Editor

| ID | Feature | Phase | Spec |
|---|---|---|---|
| EDT-01 | Project library | P1 | Grid with thumbnails, search, rename, duplicate, storage manager that can delete media safely |
| EDT-02 | Stage preview | P1 | 60 fps, frame-accurate scrubbing, never shows black while seeking ([07](07-ENGINE.md)) |
| EDT-03 | Timeline editing | P1 | Trim, split, ripple delete, speed regions (0.1x to 16x), freeze frame |
| EDT-04 | Multi-clip sequence | P2 | Contiguous primary track; edits anchored to clip source time so they follow trims |
| EDT-05 | Backgrounds | P1 | Wallpapers, solid colour, gradient builder, image, looping video, background blur |
| EDT-06 | Frame styling | P1 | Padding, corner radius, shadow, border; device frames in P3 |
| EDT-07 | Crop and aspect ratio | P1 | Numeric and handle crop; 16:9, 9:16, 1:1, 4:5, 21:9, custom |
| EDT-08 | Webcam overlay | P2 | Picture-in-picture, snap positions, shapes, mirror, border, shadow, zoom-reactive size; per-scene layout presets |
| EDT-09 | Webcam background removal | P2 | On-device segmentation; blur or replace |
| EDT-10 | Annotations | P2 | Text with animation presets, arrows and shapes, images, tracked privacy blur or pixelate regions |
| EDT-11 | Captions and transcript | P2 | On-device transcription, edit text to edit the video, styles, SRT in and out, optional translation |
| EDT-12 | Audio tracks | P2 | Music, voice-over, effects; per-track gain, mute, fades; automatic ducking under speech |
| EDT-13 | Timeline aids | P1 | Snapping, waveform, markers, **NEW** intent ticks (clicks, typing, scroll) on the ruler |
| EDT-14 | Undo, redo, autosave | P1 | Unlimited undo within a session, autosave, named snapshots |
| EDT-15 | Shortcuts and command palette | P1 palette, P2 rebinding | Every action reachable from `Ctrl+K` |
| EDT-16 | **NEW** Looks | P3 | One-click bundles of background, frame, cursor and motion; shareable files |
| EDT-17 | **NEW** Tighten | P3 | Remove silences and filler words in one pass, reviewable |
| EDT-18 | Title cards | P3 | Simple intro and outro cards |
| EDT-19 | Chroma key | P4 | Key out a solid background on webcam |
| EDT-20 | Transitions | P3 | Cut, fade, push between clips |
| EDT-21 | Multi-layer layouts | P4 | Split screen and several video layers |

## AUD: Voice Studio (see [08](08-AUDIO.md))

| ID | Feature | Phase | Spec |
|---|---|---|---|
| AUD-01 | Raw lossless capture | P1 | 48 kHz float, one file per source, no call-style processing |
| AUD-02 | Non-destructive voice chain | P2 | High-pass, neural denoise, gate, de-ess, compressor, EQ presets, limiter; every stage adjustable and undoable |
| AUD-03 | Loudness targeting | P2 | Normalise to a target LUFS with a true-peak limit at export |
| AUD-04 | **NEW** Offline echo removal | P3 | Uses the recorded system audio as the reference signal to remove speaker bleed from the mic |
| AUD-05 | **NEW** Mic check and coaching | P2 | Short test recording, plays it back, suggests gain and placement |
| AUD-06 | Click, breath, plosive reduction | P3 | Targeted repair tools |

## EXP: Export (see [07](07-ENGINE.md))

| ID | Feature | Phase | Spec |
|---|---|---|---|
| EXP-01 | MP4 video | P1 | H.264 and HEVC via GPU encoders; AV1 where the GPU supports it (P2); software fallback |
| EXP-02 | GIF | P1 | Own encoder and palette quantiser, size presets, loop control; WebP and APNG in P3 |
| EXP-03 | Destination presets | P2 | Web and YouTube, Social vertical, Studio (high bitrate), README GIF; details behind "Advanced" |
| EXP-04 | Resolution and frame rate | P1 | Up to 4K60; custom size; quality, bitrate or target file size |
| EXP-05 | Export queue | P2 | Background export while editing, pause, cancel, resume after a crash |
| EXP-06 | Other outputs | P2 | PNG still, SRT/VTT, audio-only |
| EXP-07 | Delivery helpers | P1 | Reveal in Explorer, copy file to clipboard, drag the file out |
| EXP-08 | **NEW** Smoothness report | P2 | After export, a frame-pacing check confirms there are no dropped or doubled frames |

## SYS: System

| ID | Feature | Phase | Spec |
|---|---|---|---|
| SYS-01 | Installer and updates | P1 | Per-user install with no admin rights; signed auto-update |
| SYS-02 | Settings | P1 | Language, theme (dark, light, system), storage location, hotkeys, GPU choice |
| SYS-03 | Localisation | P1 English, P3 more | All strings externalised from day one |
| SYS-04 | Diagnostics bundle | P1 | A local zip with logs and capture health; the user decides whether to share it |
| SYS-05 | Headless CLI | P4 | Scripted record and export |
| SYS-06 | Editing assistant | Decide (P4) | Optional, off by default, user-supplied API key. See [open question](13-ROADMAP.md#decisions-needed) |
| SYS-07 | Accessibility | P2 | Keyboard navigation, screen-reader labels on chrome, reduced motion, high contrast |
| SYS-08 | Licensing and activation | Decide | Only if the product is paid |

## Deliberately left out

Cloud sharing and links, accounts and sign-in, billing inside the app, a community extension marketplace, agent-written shader effects, Microsoft Store and package-manager distribution, and macOS or Linux builds. Each can be revisited after version 1.
