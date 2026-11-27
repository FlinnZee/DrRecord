# DrRecord plan: index

> **Update 2026-11-27.** DrRecord is now **free and open source (MIT)** with a public repository, and it is built on the OpenScreen codebase (Electron, React, and a Rust Direct3D 11 compositor) instead of the from-scratch Tauri stack described in [04](04-TECH-STACK.md). The product goals, the Motion Director, Voice Studio and the quality gates below still guide the work; the sections about a closed-source, proprietary distribution and the Tauri shell are historical.

Last updated 2026-11-26. Status: **plan**. Version 0.1 implements the first pieces (lossless audio masters, look-ahead follow, no telemetry).

Read in this order the first time. After that, use the table as a map.

| # | Document | What it settles |
|---|---|---|
| 01 | [Vision](01-VISION.md) | Who it is for, principles, goals and non-goals, success metrics |
| 02 | [Features](02-FEATURES.md) | Every feature with an ID, a phase and a one-line spec |
| 03 | [Architecture](03-ARCHITECTURE.md) | Processes, modules, threads, data flow, failure handling |
| 04 | [Tech stack](04-TECH-STACK.md) | Technology decisions, the alternatives rejected, fallbacks |
| 05 | [Capture](05-CAPTURE.md) | Screen, input, microphone and webcam capture; encoding; recovery |
| 06 | [Motion Director](06-MOTION-DIRECTOR.md) | Cursor styling, auto-zoom, camera follow: the signature feature |
| 07 | [Engine](07-ENGINE.md) | Decode, render, playback, export, and the rules that prevent stutter |
| 08 | [Voice Studio](08-AUDIO.md) | Microphone quality: capture, processing chain, loudness |
| 09 | [UX spec](09-UX-SPEC.md) | Windows, screens, flows, timeline behaviour, shortcuts |
| 10 | [Design system](10-DESIGN-SYSTEM.md) | Colour, type, spacing, motion, components. Tokens in `design/tokens.css` |
| 11 | [Project format](11-PROJECT-FORMAT.md) | What a saved project contains on disk |
| 12 | [Quality](12-QUALITY.md) | Performance budgets, the smoothness analyzer, test plan, release gates |
| 13 | [Roadmap](13-ROADMAP.md) | Phases, spikes with pass/fail criteria, risk register |
| 14 | [Release](14-RELEASE.md) | Packaging, signing, updates, distribution as a download |

Also: [`../legal/DEPENDENCY-POLICY.md`](../legal/DEPENDENCY-POLICY.md) (which licences may enter the product).

## Conventions used in these documents

- **MUST / SHOULD / MAY** follow their usual meaning in specifications.
- **(verify: Sx)** marks a claim that depends on an unproven assumption. Spike `Sx` in the [roadmap](13-ROADMAP.md) exists to prove or kill it. Treat these as open until the spike reports.
- **Phase tags** P1 to P4 refer to the [roadmap](13-ROADMAP.md).
- Numbers labelled *target* are goals to be validated on real hardware, not measurements.
- Time is stored as integer nanoseconds everywhere. Never floating-point seconds.
