# 12. Quality

How we know it is good, and how a bad build is stopped before release. The central idea: **if a problem can be seen, it can be measured, and if it can be measured, a build can fail on it.**

## Budgets and targets

Numbers marked *target* in other documents are collected here and replaced by measured baselines after spikes S2, S3 and S6.

| Area | Target |
|---|---|
| Preview pacing | 60 fps, at most 0.5% of frames over budget, p99 present interval under 20 ms, 1080p, all effects on |
| Scrub latency | Correct frame within 50 ms (cached) and 150 ms (cold) |
| Export speed | At least 2x real time at 1080p60 with hardware encode |
| Export regularity | Zero duplicated or skipped frames; frame interval variance within one millisecond of the nominal |
| Capture | Under 0.1% dropped frames, capture thread under 5% of one core, 30-minute soak |
| Memory | Editor idle under 300 MB resident; no growth over a two-hour editing soak |
| Startup | Window interactive in under 1.5 s on the reference machine |
| Bake | Under 150 ms per minute of recording; re-bake after a slider change under 50 ms for a five-minute take |

## The smoothness analyzer

A developer tool (`tools/smoothness-analyzer/`) and a CI gate. It answers "is this smooth?" with numbers.

**Test-pattern fixtures.** A synthetic source clip whose every frame carries its own **frame number** encoded as a block pattern in a corner, with a marker moving at a known constant speed. Because the number is in the picture, any output can be checked frame by frame.

**What it measures**

| Metric | Detects |
|---|---|
| Duplicate frames, skipped frames, reordered frames | Decode or timing faults |
| Present or presentation interval distribution (mean, p99, max) | Judder and hitches |
| Marker position error against the ideal path | Wrong time-to-frame mapping |
| Camera jerk and cursor error at click | Director regressions ([06](06-MOTION-DIRECTOR.md), A1 to A4) |
| Audio drift against video over a long take | Clock problems |
| Preview vs export difference per frame | Parity failures (R1 in [07](07-ENGINE.md)) |

**Inputs.** (a) The engine's own frame trace, (b) a test-mode frame dump from the preview (never shipped in the normal path), (c) any exported file. The user-facing smoothness report after export (EXP-08) is a small subset of this.

**Why this exists.** Reported symptoms like "the editor glitches" or "the export shutters" are hard to describe. With this tool, a reproduction becomes a number and a regression becomes a failing test.

## Test pyramid

| Layer | Tooling | Covers |
|---|---|---|
| Unit | `cargo nextest`, Vitest | Time arithmetic, Director stages, document commands, migrations, region anchoring, DSP blocks |
| Property | `proptest` | Integer-time invariants, undo and redo round trips, primary-track contiguity, random edit sequences never corrupt a project |
| Golden frames | Render a fixed project against a fixture clip, compare with a tolerance (PSNR or SSIM) | Rendering regressions, preview and export parity |
| Audio | Reference signals | Loudness accuracy against a known meter, drift correction, null tests for bypassed stages |
| Integration | Scripted record, edit, export on a GPU runner | The whole path |
| UI | Component gallery in light and dark, visual regression, accessibility checks | Components and states |
| Soak | 30-minute capture, two-hour editing session | Leaks, drift, slow degradation |
| Fault injection | Kill the recorder, unplug the microphone, fill the disk, reset the GPU, corrupt a frame | The failure table in [03](03-ARCHITECTURE.md) and [05](05-CAPTURE.md) |
| Performance | `criterion`, GPU timestamp queries | Budgets above |

## Fixtures

- **Synthetic:** the frame-number clip, a moving-ball clip, scripted pointer paths driven with synthesised input, tone sweeps and speech samples for audio.
- **Real:** a small set of the author's own recordings, with sensitive content removed, kept out of the repository history if large (stored separately, referenced by hash).
- A **reference recording set** of ten varied demos is used to tune and judge the Motion Director (A7).

## Hardware matrix

| Axis | Values |
|---|---|
| GPU vendor | NVIDIA, AMD, Intel |
| Topology | Single GPU; integrated plus discrete (mandatory) |
| Displays | 1080p, 1440p, 4K; 60 Hz and high-refresh; mixed DPI; HDR on and off |
| Windows | 10 22H2, current 11 |
| Microphones | Laptop array, Bluetooth headset, USB |

The author's machine (an Intel integrated GPU plus an NVIDIA RTX 3060) is the baseline reference; other combinations are covered by volunteers and cloud or lab hardware as the project matures.

## Release gates

A build does not ship if any of these fail.

| Gate | Condition |
|---|---|
| Smoothness | Analyzer passes on the fixture set for preview and export |
| Parity | Golden-frame comparison within tolerance |
| Capture | Soak test within budget; zero lost takes in fault injection |
| Director | A1 to A6 pass; A7 reviewed |
| Voice | Blind comparison and measured targets met on the reference set |
| Licences | The dependency audit is clean and notices are regenerated ([`../legal/DEPENDENCY-POLICY.md`](../legal/DEPENDENCY-POLICY.md)) |
| Security | No secrets in the repository or artifacts; installer and binaries signed |
| Accessibility | Keyboard-only walk-through and the automated checks pass |

## Bug handling

| Severity | Definition | Response |
|---|---|---|
| S0 | Data loss or a corrupted project or take | Stop and fix before anything else |
| S1 | Crash, a feature unusable, export wrong | Next release at the latest |
| S2 | Visible glitch, wrong but recoverable | Scheduled |
| S3 | Polish | Backlog |

A stutter or glitch report is attached to a **diagnostics bundle** (below), and a reproducing fixture is added to the analyzer set before the fix lands.

## Diagnostics bundle

A zip created on demand, containing: logs, the take health records, a hardware summary (GPU, driver, Windows build, displays), settings, and optionally the frame trace. It contains **no captured media and no window titles** unless the user ticks an option. It is saved locally; the user chooses whether to send it anywhere.

## Continuous integration

Public repository, hosted runners for build and unit tests, an optional self-hosted GPU runner for performance and golden-frame jobs. Every change runs: format, lint, type check, unit and property tests, the licence audit, a secrets scan, and a forbidden-asset check (no asset without a recorded licence). Nightly: performance benchmarks and the smoothness analyzer.
