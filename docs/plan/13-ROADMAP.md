# 13. Roadmap

Plan only. **Nothing is built.** The first phase is a set of time-boxed experiments that turn the plan's assumptions into facts before the product is built on them.

> **Estimates** are for one full-time developer and are rough, unvalidated guesses. They will be recalculated at the end of Phase 0 with real numbers.

## Phases

| Phase | Name | Outcome | Rough size |
|---|---|---|---|
| 0 | Foundations and spikes | Assumptions proven or replaced; budgets baselined; toolchain pinned | 8 to 10 weeks |
| 1 | Record, polish, export | A product the author can use daily | 4 to 5 months |
| 2 | Full editor | Webcam, annotations, captions, audio chain, multi-clip, export queue | about 3 months |
| 3 | Differentiators and polish | Looks, Tighten, echo removal, keystroke overlay, device frames, localisation | 2 to 3 months |
| 4 | Later and undecided | CLI, optional assistant, port evaluation, live ink | open |
| R | Release | Private beta, public beta, 1.0 | overlaps Phase 2 and 3 |

## Phase 0: spikes

Each spike is a small throwaway program or prototype, written to answer **one question** with a **pass/fail criterion** and a time box. Results are recorded in a short report and the affected document is updated.

| ID | Question | Method | Pass criterion | If it fails | Time box |
|---|---|---|---|---|---|
| **S0** | Does the toolchain build everything we need? | Install Rust, MSVC build tools, Windows SDK, LLVM, an LGPL FFmpeg build. Build a Tauri shell and link FFmpeg. Run `scripts/check-env.ps1`. Pin versions | Both build and run on the reference machine | Fix environment | 3 days |
| **S1** | Can a native swapchain live inside the shell without hurting the UI? | Child-window swapchain beside web content. Resize, move between monitors of different DPI, drive engine-drawn gizmos from forwarded pointer events, open a menu that crosses the stage | 60 fps during resize, no flicker, pointer-to-gizmo latency under one frame, popovers solved, IME and focus work in inputs, correct on Windows 10 and 11 | Fallback A (composition hosting), then B (Electron) | 1 week, plus 1 week per fallback |
| **S2** | Can we capture and encode cleanly on this hardware? | WGC display and window capture, cursor excluded, borderless where possible, convert to NV12 on GPU, encode with each vendor encoder, hybrid-GPU case, variable-rate timestamps, delivery-rate cap, 30-minute soak | Under 0.1% drops, thread under 5% of a core, correct timestamps, hybrid GPU handled or a clear degrade path | Revisit encoder routing or capture API | 1.5 weeks |
| **S3** | Can we decode, scrub and play frame-accurately, in sync with audio? | D3D11VA into a GPU ring, GOP options (0.25 to 2 s), scrub benchmark at 1080p and 4K, cadence-lock tolerance tuning, audio-clock-master playback | Scrub latency within budget, zero duplicates or skips in the analyzer, audio and video aligned | Add proxy generation; adjust GOP | 1.5 weeks |
| **S4** | Does raw native microphone capture beat the alternatives? | Record three microphones in three rooms through: raw WASAPI, default shared WASAPI, and a call-style browser-like path. Measure drift over 30 minutes. Test process-loopback exclusion | Blind preference and measurements favour raw plus processing; drift correctable | Re-plan the processing chain | 1 week |
| **S5** | Does the Motion Director produce good movement on real recordings? | Build the telemetry logger and Motion Lab ([06](06-MOTION-DIRECTOR.md)); gather ten real demos; tune presets; test pointer-source precision | A1 to A6 pass, A7 at least 8 of 10 | Rework stages 3 and 4 | 2 weeks |
| **S6** | Can one renderer produce identical preview and export? | Prototype the D3D11 compositor (background, rounded corners, shadow, camera transform, cursor); export through a hardware encoder; golden-frame parity; first version of the smoothness analyzer | Parity within tolerance, export at least 2x real time, analyzer reports clean | Re-evaluate renderer choice | 2 weeks |
| **S7** | Is every planned dependency legally shippable? | Audit licences of every candidate, verify the FFmpeg build is LGPL-only, check model and font and asset licences, evaluate code-signing options, review the end-user agreement | Clean audit and a chosen signing route | Replace or drop dependencies | 3 days |

**Phase 0 exit:** S1 through S6 each passed or have a chosen fallback; S7 clean; budgets in [12](12-QUALITY.md) replaced by measured baselines; [04](04-TECH-STACK.md) decision log updated.

## Phase 1: record, polish, export

| Milestone | Content |
|---|---|
| M1.1 Recorder alpha | `drr-recorder`: display, window and region capture; microphone and system audio; input telemetry; HUD and hotkeys; takes on disk with manifest and recovery |
| M1.2 Engine alpha | Decode service, render graph basics, playback controller, native stage, frame-accurate scrub |
| M1.3 Director v1 | The Director stages 1 to 5 baked and rendered; six controls and presets; manual and auto zoom regions |
| M1.4 Editor v1 | Library, timeline (trim, split, ripple delete, speed), backgrounds, frame styling, crop and aspect, undo and autosave, command palette |
| M1.5 Export v1 | MP4 (H.264 and HEVC), GIF, destination presets, hardware and software encode chain, smoothness report |
| M1.6 Packaging | Signed per-user installer, signed updater, first-run flow, diagnostics bundle |
| M1.7 Private alpha | The author uses it for real work; bugs triaged against [12](12-QUALITY.md) |

**Phase 1 exit:** the release gates in [12](12-QUALITY.md) hold for the Phase 1 scope, and the author records and ships a real demo with it without opening another tool.

## Phase 2: full editor

Webcam recording and overlay with layouts and segmentation; annotations including tracked privacy blur; captions and transcript editing; the voice chain and loudness targeting; multi-clip sequences; audio tracks with ducking; export queue and more destinations; HDR capture; AV1; pre-flight and mic check in full; teleprompter; rebindable shortcuts; accessibility pass.

## Phase 3: differentiators and polish

Looks; Tighten (silence and filler removal); offline echo removal; keystroke overlay; cursor loop and spotlight; device frames; transitions and title cards; per-application audio capture; additional languages.

## Phase 4: later and undecided

Headless command-line; optional editing assistant ([decision](#decisions-needed)); 3D camera tilt; chroma key; multi-layer layouts; live ink; evaluation of a macOS or Linux port.

## Risk register

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | A native stage inside a web shell is awkward (overlap, input, focus) | Medium | High | Spike S1 first; two named fallbacks; layout rule that avoids overlap |
| R2 | Hybrid-GPU capture and encode costs extra copies or fails | Medium | High | Spike S2; explicit encoder routing; counted copies in health data |
| R3 | WGC limits (cursor exclusion, border) vary by Windows build | Medium | Medium | Detect at runtime; documented fallbacks and notices |
| R4 | 4K scrubbing is too slow without proxies | Medium | Medium | Short GOP by default; S3 decides on optional proxies |
| R5 | Raw microphone mode is not honoured by some drivers | High | Medium | Detect and name the fix; pre-flight check; processing chain compensates |
| R6 | Not every GPU exposes every encoder | Medium | Medium | Encoder chain with a visible software fallback |
| R7 | Global input hooks trigger antivirus heuristics | Medium | Medium | Mouse only by default, keyboard hook only when opted in, signed binaries, vendor submissions |
| R8 | Feature scope is very large | High | High | Phased delivery; Phase 1 is a complete small product |
| R9 | One developer: time and continuity | High | High | Small crates, documentation, tests, and automation from day one |
| R10 | A dependency or asset carries an incompatible licence | Medium | High | Policy, automated audit, asset register, S7 |
| R11 | SmartScreen distrust of a new signed binary | High | Low | Signing route chosen early; reputation builds over releases |
| R12 | Webview runtime missing on older Windows | Low | Medium | Bundle the evergreen bootstrapper in the installer |
| R13 | HDR tone-mapping looks wrong | Medium | Medium | Reference images; P2 scope; clear fallback to SDR capture |
| R14 | Variable-rate sources cause judder despite cadence lock | Medium | High | S3 tuning; analyzer fixtures from real captures |

## Decisions needed

These are the author's calls. The plan assumes the **bold** option.

1. **Platform for version 1:** **Windows only**, or also macOS?
2. **Product name, domain and bundle identifier.** "DrRecord" is a working title.
3. **Pricing model:** **free**, paid with licence keys, or free with a paid tier. This decides whether the licensing module (SYS-08) exists.
4. **Optional editing assistant** (bring your own API key, off by default): **defer**, include, or drop.
5. **Distribution location** for downloads ([14](14-RELEASE.md)): a public releases-only repository, or a website.
6. **Code-signing route** ([14](14-RELEASE.md)).
7. **Quality ambition for text sharpness:** standard 4:2:0 recording, or pursue a 4:4:4 option (depends on S2 and S3).
8. **Languages** after English, and their order.
9. **Cursor and wallpaper art:** create, commission or license an original pack (nothing is copied from other tools).
10. **ARM64** support: later, or required.
