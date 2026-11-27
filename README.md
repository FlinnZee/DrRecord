<p align="center">
  <img src="public/openscreen.png" alt="DrRecord" width="72" />
</p>

<h1 align="center">DrRecord</h1>

<p align="center"><strong>Free, open-source screen recorder and demo editor for Windows.</strong><br/>
Record once. Get a polished demo with a camera that follows your cursor, a clean voice and a finished frame.</p>

<p align="center">
  <a href="https://flinnzee.github.io/DrRecord/">Website</a> ·
  <a href="https://github.com/FlinnZee/DrRecord/releases/latest">Download</a> ·
  <a href="docs/plan/00-INDEX.md">Plan</a>
</p>

---

## Download

Grab `DrRecord.Setup.<version>-x64.exe` from the [latest release](https://github.com/FlinnZee/DrRecord/releases/latest).

The installer is not code-signed yet, so Windows SmartScreen shows **"Windows protected your PC"**. Choose **More info**, then **Run anyway**. Only download it from this repository's Releases page.

**Requirements:** Windows 10 (build 19041 or later) or Windows 11, x64, 8 GB RAM (16 GB recommended). Linux is planned.

## What it does

- Record a display, a window or a region, with microphone and system audio.
- **Lossless microphone master.** Every take keeps an uncompressed WAV of the exact audio programme (`<take>.audio.wav`) and of the raw microphone as the device delivered it (`<take>.mic.wav`). Export decodes the uncompressed master, so your voice is compressed once, at export, not twice.
- **Look-ahead cursor follow.** Automatic zooms plan against where the pointer is about to be, hold still while it moves inside a comfort zone, and ease in and out with no lag.
- Automatic and manual zooms with depth, duration, easing and precise focus.
- Cursor size, smoothing, click effects and themes, redrawn crisp at any zoom.
- Webcam overlay with positions, shapes, mirroring and on-device background removal.
- On-device captions with an editable transcript: delete a sentence to cut it.
- Wallpapers, colours, gradients or your own image; padding, corners, shadow, motion blur.
- Crop, trim, split and per-segment speed on the timeline, with snapping and waveforms.
- Text, arrow and image annotations, and privacy blur regions.
- Export MP4 or GIF in many aspect ratios and resolutions, rendered and encoded on the GPU (Direct3D 11) with a CPU fallback.
- **No telemetry.** Nothing is sent anywhere. Recordings, transcripts and models stay on your machine.

## Build from source

Prerequisites: Node 22 or later, npm, Rust (MSVC toolchain), Visual Studio 2022 Build Tools with the C++ workload and Windows SDK, CMake, Ninja, and LLVM (for `libclang`). `scripts/check-env.ps1` checks them.

```powershell
npm ci
npm run dev          # run the app in development
npm run build:win    # build native helpers, compositor and the NSIS installer into release/
```

`npm run build:win` downloads a pinned LGPL FFmpeg build and ONNX Runtime the first time.

## Project layout

| Path | Contents |
|---|---|
| `src/` | The editor and recorder UI (React, TypeScript) |
| `electron/` | Main process, native bridges, the Windows capture helper (`electron/native/wgc-capture`) |
| `crates/` | The Rust Direct3D 11 compositor that renders both preview and export |
| `docs/plan/` | The product plan: vision, features, Motion Director, Voice Studio, quality gates, roadmap |
| `site/` | The website, published to GitHub Pages |
| `technical-documentation/` | Architecture notes for the codebase |

## Credits

DrRecord is made by **dr.v0id** (TK NiRMAL).

It is built on [OpenScreen](https://github.com/getopenscreen/openscreen) by Siddharth Vaddem and the OpenScreen contributors, used under the MIT License. Third-party components are listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## License

[MIT](LICENSE).
