# 01. Vision

## Vision

Make the first export good enough to publish. A person records their screen once, with no setup, and gets a demo with intentional camera movement, a clean cursor, a clear voice and a finished frame. When they want to change something, the editor is fast, predictable and gets out of the way.

## Who it is for

| Audience | What they do | What they need most |
|---|---|---|
| Indie developers and product people | Record feature demos, launch videos, bug repros | Fast polish, great default motion, a voice that does not embarrass them |
| Educators and course creators | Long tutorials, many takes | Reliable long recordings, transcript editing, silence removal |
| Support and QA teams | Short repros and how-tos | Speed, privacy blur, small files |
| Content creators | Reactions, walkthroughs, social cuts | Webcam layouts, vertical formats, captions |

## Principles

Each principle has a consequence in the design. If a feature conflicts with one, the principle wins.

1. **Smoothness is a feature, and it is measured.** Every stutter bug we can describe, we can detect with an automated analyzer ([12](12-QUALITY.md)). A release does not ship below the smoothness gate.
2. **One engine, two outputs.** Preview and export run the same render code on the same scene data. They differ only in where the pixels go ([07](07-ENGINE.md)).
3. **Raw in, polished out.** Captured media is immutable. Every edit is a non-destructive instruction. Nothing the user does can damage a recording.
4. **Good with zero edits.** The default look, motion and audio chain are tuned so an unedited export is shippable.
5. **Local-first and private.** No account, no upload, no telemetry by default. Transcription, denoising and background removal run on the device.
6. **Dense, calm, keyboard-first.** A pro tool, not a marketing page. Every action has a command-palette entry and a shortcut.
7. **Fail loudly, recover quietly.** A failed capture path says so; it never silently degrades. A crash never loses a take.

## Goals for version 1

- Record display, window or region with the cursor captured separately, at up to 4K and 60 fps, with a microphone and system audio.
- A Motion Director that produces good camera movement automatically and exposes a few memorable controls.
- A 60 fps editor on mid-range hardware with frame-accurate scrubbing.
- Export to MP4 (H.264 and HEVC, hardware accelerated) and GIF with preview/export parity.
- Voice quality clearly better than a call-style microphone path, verified by blind comparison.
- A signed installer that updates itself, distributed as a download.

## Non-goals

- No cloud: no accounts, no hosted sharing, no billing service in the app itself.
- Not a general video editor. It edits screen recordings and the media around them, not feature films.
- No live streaming.
- No macOS or Linux in version 1. The code stays portable behind interfaces, but nothing is promised.
- No agent-written effects or plugin marketplace in version 1.

## Success metrics

| Metric | Target | How it is measured |
|---|---|---|
| Preview frame pacing | 60 fps with at most 0.5% frames over budget during playback, 1080p, all effects on, mid-range GPU | Smoothness analyzer, automated, per build |
| Scrub latency | First correct frame within 50 ms of a seek (cached), 150 ms (cold) | Playback benchmark |
| Export speed | At least 2x real time at 1080p60 on hardware encode | Export benchmark |
| Export parity | Preview and export frames differ only within codec noise | Golden-frame comparison |
| Capture health | Under 0.1% dropped frames at 1080p60, under 5% of one CPU core for the capture thread | Capture soak test, 30 minutes |
| Mic quality | Blind-test preference over a call-style path in at least 80% of trials; measured noise floor and loudness within target | Listening test plus LUFS and noise-floor measurement |
| Time to first good export | Under 60 seconds from Stop to a shareable file, no edits | Manual stopwatch on a reference machine |
| Crash safety | Zero lost takes across the crash-injection test suite | Fault injection |

All numbers are targets. Spikes S2, S3 and S6 in the [roadmap](13-ROADMAP.md) set realistic baselines before they are locked in.

## Platform scope

Windows 10 build 19041 and later, and Windows 11, on x64. Hardware encode paths for NVIDIA, AMD and Intel GPUs. Multi-GPU machines (an integrated GPU plus a discrete one) are a first-class test case, because they are common and a classic source of capture bugs.

## Name and identity

"DrRecord" is a working title. The author handle is **dr.v0id**; the void motif (a ring with a point inside) is the starting point for the logo and cursor art in the [design system](10-DESIGN-SYSTEM.md). The final product name, domain and bundle identifier are open questions.
