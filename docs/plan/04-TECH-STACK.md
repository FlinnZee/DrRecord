# 04. Tech stack

Every choice below is **Proposed** until the Phase 0 spikes ([13](13-ROADMAP.md)) report. Where a choice depends on an unproven assumption, the fallback is named so a failed spike changes a line in this file, not the whole plan.

## Summary

| Area | Choice | Fallback if the spike fails |
|---|---|---|
| Engine language | Rust | none planned |
| App shell | Tauri 2 with WebView2 | A. custom Win32 host with WebView2 visual hosting. B. Electron with a native addon |
| UI | React 19, TypeScript, Vite, Tailwind 4, Radix primitives | none planned |
| Stage (video surface) | Native swapchain in a child window, gizmos drawn by the engine | Fallback A or B above |
| Renderer | Direct3D 11 (feature level 11_1), HLSL shaders compiled at build time, behind a `Renderer` trait | D3D12 or wgpu behind the same trait |
| Media | FFmpeg 8.x, LGPL build, dynamically linked; D3D11VA decode; NVENC, AMF, QSV encode | Media Foundation paths |
| Document | Rust-owned, serde JSON, versioned, generated TypeScript types | none planned |
| Audio | WASAPI via the `windows` crate; DSP in Rust | none planned |
| On-device ML | ONNX Runtime (segmentation, denoise), whisper.cpp (transcription) | alternative speech back ends behind a trait |
| Packaging | Tauri bundler, NSIS per-user installer, signed updater | WiX MSI |
| Build and tests | Cargo workspace, pnpm workspace, nextest, criterion, Vitest, Playwright | none planned |

## Decisions

### D1. Windows first
The author works on Windows 11 and the hardest problems (capture, encode, GPU interop) are platform-specific. Doing one platform well beats doing three adequately. Platform seams are traits from the start so a port is a new implementation, not a rewrite.

### D2. A native engine, not a web renderer
Both reference tools ended up here or show why they should: a browser pipeline that plays video through an HTML video element and draws through a 2D or WebGL scene has two clocks (media and display), no frame-accurate seeking, and a separate export path that can disagree with the preview. A native engine owns the clock, decodes frames itself, composites on the GPU and presents directly. It also removes the CPU readback that would otherwise cross into the page every frame.

### D3. Tauri, with the stage-hosting risk named
Tauri keeps the engine in the same process as the shell (no IPC for frame timing), uses the system WebView2 (small footprint), and gives window management, an updater and signing hooks. The real risk is the **stage**: a native swapchain in a child window always draws above web content in its rectangle. That forces three rules:
1. HTML chrome never overlaps the stage rectangle.
2. Selection boxes, handles and guides on the stage are drawn by the engine; the page only forwards pointer events.
3. Menus and popovers that must cross the stage need a strategy (spike S1 decides: temporary pop-up windows, or a transparent overlay host).

If S1 cannot meet its criteria, fallback A hosts WebView2 in a DirectComposition visual tree with the swapchain as a sibling visual underneath a transparent page. This is supported by WebView2 and removes the overlap rule, at the cost of owning window and input plumbing. Fallback B is the Electron route with a native addon, the approach the reference tool shipped.

### D4. Direct3D 11 renderer
D3D11VA decode and the GPU encoders all work with D3D11 textures, so frames can stay on the GPU from decode to encode with no copies. A D3D11 renderer avoids the D3D11/D3D12 shared-handle and fence complexity that a wgpu path adds on Windows. HLSL is compiled at build time and embedded. A `Renderer` trait keeps another backend possible. Revisit only if a port to another OS is funded.

### D5. FFmpeg, LGPL, dynamic
FFmpeg provides demux, mux, D3D11VA decode and the vendor encoders (NVENC, AMF, QSV) in one maintained place, including HEVC and AV1 without needing Windows codec extensions. The build must be **LGPL-only**: configured without GPL or non-free components, linked dynamically, with the licence notice and replacement instructions shipped. Software H.264 fallback uses the OS encoder through Media Foundation rather than x264 (GPL). See [`../legal/DEPENDENCY-POLICY.md`](../legal/DEPENDENCY-POLICY.md).

### D6. The document lives in Rust
One owner, one source of truth. The UI holds a read-only replica and sends **commands**. Undo, redo, autosave and a future command-line tool all work on the same model with no UI present. Continuous edits (dragging a slider) use **transient commands** that update the preview without creating undo steps, then one **commit** command on release. TypeScript types are generated from the Rust definitions so the two sides cannot drift.

### D7. UI stack
React and TypeScript for speed of building a dense, polished interface. Radix primitives for accessible behaviour with our own styling. Tailwind 4 driven by the tokens in `design/tokens.css`. Zustand holds the replica. The `motion` library is for UI transitions only. The timeline lanes, waveforms and thumbnails draw on canvas with virtualisation, because a long project has thousands of items.

### D8. Audio
Native WASAPI capture ([05](05-CAPTURE.md)) and playback, with the audio device clock as the playback master clock. DSP in Rust ([08](08-AUDIO.md)). The browser audio stack is not used for capture or playback.

### D9. On-device ML
ONNX Runtime for models (background segmentation, neural denoise) with CPU as the guaranteed path and DirectML or CUDA as optional accelerators. whisper.cpp for transcription with word timestamps. Models are bundled or downloaded on first use with explicit consent. **Every model's licence is checked before it is added**; several popular models carry GPL or non-commercial terms that would block a proprietary product.

## Alternatives considered

| Alternative | Why not chosen (or not first) |
|---|---|
| Electron plus native addon | Proven by a reference tool, and the standing fallback B. Heavier footprint, and frames must cross from the native process into the page |
| Tauri plus wgpu | Cross-platform renderer, but on Windows it adds D3D11 to D3D12 interop for decode and encode surfaces. Not worth it while Windows is the only target |
| Pure native UI (egui, Slint, GPUI) | Best raw performance, but the polish and accessibility of a dense editor UI take much longer than in a web stack |
| WinUI 3 with C++/WinRT | Strong Windows integration, slower UI iteration, weaker design flexibility |
| Qt / QML | Capable, but heavy and a licensing burden for a closed product |
| Flutter | Good UI, but the video-surface embedding problem is the same and the ecosystem for this job is thinner |
| Browser-only (WebCodecs plus WebGPU) | Measured capable by the reference project but with less headroom, and keeping preview and export identical remains a discipline instead of a property |

## Dependency candidates

Licences are recorded from memory of each project and **must be re-verified when versions are pinned** (task in Phase 0). The enforced policy is in [`../legal/DEPENDENCY-POLICY.md`](../legal/DEPENDENCY-POLICY.md).

| Purpose | Candidate | Licence (verify) |
|---|---|---|
| OS bindings | `windows` crate | MIT or Apache-2.0 |
| Shell | Tauri 2, wry, `webview2-com` | MIT or Apache-2.0 |
| Media | FFmpeg (LGPL build) | LGPL 2.1 or later |
| Resampling | `rubato` | MIT |
| Loudness | `ebur128` | MIT |
| Noise suppression | `nnnoiseless` (RNNoise port), DeepFilterNet | BSD-3, MIT or Apache-2.0 |
| FLAC | `flacenc` | Apache-2.0 |
| GIF | `gif` plus `color_quant` | MIT or Apache-2.0 |
| ML runtime | ONNX Runtime | MIT |
| Speech | whisper.cpp and its models | MIT |
| Logging, async, parallelism | `tracing`, `tokio`, `rayon` | MIT or Apache-2.0 |
| UI | React, Radix, Zustand, Tailwind, `motion` | MIT |
| Fonts | Inter Tight, JetBrains Mono, Bricolage Grotesque | SIL OFL 1.1 |

## Architecture decision log

| ID | Decision | Status | Resolved by |
|---|---|---|---|
| ADR-1 | Windows first | Proposed | Author confirmation |
| ADR-2 | Rust native engine | Proposed | S2, S3, S6 |
| ADR-3 | Tauri 2 shell and child-window stage | Proposed | **S1** |
| ADR-4 | D3D11 renderer | Proposed | S3, S6 |
| ADR-5 | FFmpeg LGPL dynamic | Proposed | S2, licence check |
| ADR-6 | Rust-owned document | Proposed | Phase 1 start |
| ADR-7 | Recorder as a separate process | Proposed | S2 |
| ADR-8 | Audio-clock-master playback | Proposed | S3 |
| ADR-9 | Baked, stateless motion tracks | Proposed | **S5** |
