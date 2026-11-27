# 09. UX spec

Screens, flows and behaviour. Visual language is in [10](10-DESIGN-SYSTEM.md). The editor follows the proven structure of modern screen-demo tools (stage in the middle, inspector on the right, lanes at the bottom, one accent colour, high density) with its own refinements, called out as **Ours**.

## Windows

| Window | Purpose |
|---|---|
| Main | Library (home) and Editor. One window, two views |
| Recorder HUD | The floating pill. Always on top, excluded from capture |
| Source picker | Full-screen overlay per monitor for choosing a display, window or region |
| Countdown | 3-2-1, excluded from capture |
| Webcam preview | Floating, draggable, excluded from capture |
| Notes | Teleprompter, excluded from capture |
| Tray icon | Start, stop, open, quit. Recording state at a glance |

## Library (home)

- A grid of projects with live thumbnails; hover scrubs the thumbnail.
- A prominent **Record** action and a drop zone for importing media.
- Search, sort, filter by date or length.
- A **storage manager**: how much space each project's media uses; delete media safely (the project keeps its edits and shows the media as removed).
- Recovered takes appear at the top with a clear "Recover" action.
- Empty state: one sentence and one button.

## Recorder

### HUD

```
  ┌────────────────────────────────────────────────────────────────┐
  │  ▭ Display 1 ▾   ◎ Mic: USB Mic ▾ ▁▃▅   ♪ System   ◉ Camera   │  ⬤ Record │
  └────────────────────────────────────────────────────────────────┘
```

- Chips choose the source (Display, Window, Region) and open the picker.
- The microphone chip shows the device and a **live level meter** with a clip indicator.
- Toggles for system audio and camera.
- States: idle, countdown, recording (ring pulses, timer runs), paused, stopping.
- **Ours:** a small status line under the HUD shows the active encoder and any warning ("Using software encoder: reason"). No silent degradation.

### Pre-flight panel (Ours)

Opens from the microphone chip or automatically on first use. Plain-language verdicts for device, level, noise, echo and raw mode, one recommended action, and a button to record and play back a ten-second test ([08](08-AUDIO.md)).

### Source picker

- Displays and windows with live thumbnails. Hovering a window outlines it on screen.
- Region: drag to select; shows size; snaps to window edges; aspect presets (16:9, 9:16, 1:1, 4:5, custom).
- `Esc` cancels. The last choice is remembered.

### After stop

The editor opens on the new take with the Director's proposals already applied (Steady preset). A one-line banner summarises what was done ("12 zooms proposed, voice cleaned, 1:48") with a **Review** action.

## Editor

### Layout

```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│  ◉ DrRecord   Demo-checkout-flow ▾      ↶ ↷      Look: Steady ▾              Export ▸       │ 40
├────┬────────────────┬──────────────────────────────────────────────────┬───────────────────────┤
│ ▣  │ MEDIA          │                                                  │ ◧ Look    ◧ Motion    │
│ ◫  │  screen        │                                                  │ ◧ Cursor  ◧ Voice     │
│ ✎  │  mic           │                  S T A G E                       │ ◧ Camera  ◧ Captions  │
│ ✦  │  system        │            (native, 60 fps, gizmos)              │───────────────────────│
│    │  camera        │                                                  │  Background           │
│    │ TRANSCRIPT     │                                                  │  [wall][color][grad]  │
│    │  ...           │                                                  │  Padding        ──●─  │
│    │                │                                                  │  Roundness      ─●──  │
│    │                ├──────────────────────────────────────────────────┤  Shadow  None Light … │
│    │                │  ▶  00:12.4 / 01:48.0   ◁ ▷   1x   ⌖ Fit  🔊  ⛶   │                       │
├────┴────────────────┴──────────────────────────────────────────────────┴───────────────────────┤
│ ruler  ┃ 0:00      0:10      0:20      0:30      0:40      ▏▏ ▏  intent ticks      ◆ markers   │
│ Zoom   ░░░[ 2.2x ]░░░░░░░░[ 1.8x ]░░░░░░░░░░░░░░░[ 2.4x ]                                    │ 240
│ Screen ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓  │
│ Camera ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │
│ Voice  ∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿  -16 LUFS│
└──────────────────────────────────────────────────────────────────────────────────────────────┘
```

Metrics: top bar 40 px, left rail 56 px plus a 280 px panel, inspector 320 px, timeline 240 px by default and resizable. Minimum window 1280 by 720. At narrower widths the left panel collapses to the rail.

**Rule:** web chrome never overlaps the stage ([04](04-TECH-STACK.md), D3). Floating panels sit beside or below the stage, not over it. This is a structural constraint, not a style choice, until spike S1 decides otherwise.

### Top bar

Project name (editable), undo and redo, the **Look** menu, and the **Export** button. A command-palette hint (`Ctrl+K`).

### Left panel

Tabs: **Media** (sources with usage), **Transcript** (when captions exist; text editing cuts the video), **Markers**, **Scenes** (P2). The rail also holds Library and Settings.

### Stage

- Frame-accurate, 60 fps, never black while seeking.
- **Gizmos** (drawn by the engine): selection box and handles for webcam and annotations; a focus handle for zoom regions; crop handles; snap guides; safe-area overlay.
- Click to select, drag to move, handles to resize, arrow keys to nudge, `Shift` for finer or constrained steps.
- A quiet corner indicator appears only when something is degraded (for example, reduced preview resolution).

### Transport (below the stage)

Play and pause, timecode in monospace, frame step, playback speed, fit and fill, volume, full screen. There is **no separate seek bar**: the ruler seeks. `J`, `K`, `L` for reverse, pause, forward; repeat `L` for faster.

### Inspector (right)

Facets: **Look**, **Motion**, **Cursor**, **Camera**, **Voice**, **Captions**, **Annotations**. Selecting an object on the stage or timeline switches to its facet.

Rules, applied consistently:
- **Settings are free rows** grouped by section labels, not boxed cards.
- **A fixed choice is a row of equal buttons**, not a dropdown. A dropdown only for a long list.
- **Named levels** where a number means nothing to a user (shadow: None, Light, Medium, Strong).
- **Sliders only for continuous amounts**, with a numeric field on double-click.
- **No hint text under settings.** The label says what it is. An option that does nothing in the current context is hidden, not disabled.
- Every control has **reset to default** on hover, and every section a reset.
- **Ours:** the Motion facet shows the six Director controls as large, labelled dials with live feedback on the stage, and the intent ticks list for review.

### Timeline

| Lane | Colour token | Content |
|---|---|---|
| Ruler | none | Time, intent ticks (clicks, typing, scroll), markers. The ruler seeks |
| Zoom | `--lane-zoom` | Zoom regions; auto proposals are outlined until accepted |
| Screen | `--lane-screen` | The recording clip(s) with waveform |
| Camera | `--lane-camera` | Webcam clip |
| Voice | `--lane-voice` | Microphone waveform, loudness colouring |
| System | `--lane-system` | System audio |
| Music and effects | `--lane-audio` | Imported audio |
| Speed | `--lane-speed` | Speed regions |
| Annotations | `--lane-note` | Text, shapes, images, blur regions |
| Captions | `--lane-caption` | Caption cues |

**Behaviour**
- **Snapping** to clip edges, regions, markers, the playhead, speech boundaries; hold `Alt` to bypass. Snap guide is drawn on the ruler.
- **Ripple delete** by default for the primary track; a modifier deletes without closing the gap.
- Regions are anchored to the **clip's source time**, so trimming or reordering a clip carries its edits with it ([11](11-PROJECT-FORMAT.md)).
- Drag edges to resize, drag bodies to move, `S` to split at the playhead, `Delete` to remove, `Ctrl+D` to duplicate, marquee to multi-select, `Shift+click` to extend.
- Zoom the timeline with `Ctrl+scroll` or `+` and `-`; fit with `\`.
- **Intent ticks (Ours):** each tick shows what happened (click, typing, scroll). Hover shows the moment; `Enter` on a tick creates a zoom there; auto proposals can be accepted with `Tab` or rejected with `Delete` while selected, and "Accept all" and "Review one by one" exist.
- The timeline stays responsive with hundreds of regions: lanes are virtualised and drawn on canvas.

### Export dialog

Named destinations first: **Web and YouTube**, **Social vertical**, **Studio**, **README GIF**. Each sets sensible values. Under **Advanced**: format, codec, resolution, frame rate, quality or target size, audio loudness target, encoder (with the detected options). A live size estimate. A running export lives in a non-blocking panel with progress, time remaining, pause and cancel, and can continue while editing ([07](07-ENGINE.md)). On completion: reveal in Explorer, copy to clipboard, and the smoothness report summary.

### Settings

General (language, theme, storage), Recording (default source, quality tier, countdown, encoder preference, keystroke mode), Audio (default device, raw-mode status), Hotkeys (all rebindable, conflict detection), Performance (GPU choice, cache size, preview resolution cap), Privacy (diagnostics, nothing is sent), About (version, credits, third-party notices).

## Command palette

`Ctrl+K` opens a fuzzy list of every action, setting, and project. Every menu item and shortcut is a command, so nothing is reachable only by mouse.

## Default shortcuts (editor)

| Action | Key |
|---|---|
| Play, pause | `Space` |
| Reverse, pause, forward | `J`, `K`, `L` |
| Step one frame | `,` and `.` |
| Split at playhead | `S` |
| Delete (ripple) | `Delete` |
| Delete (no ripple) | `Shift+Delete` |
| Add zoom at playhead | `Z` |
| Add marker | `M` |
| Undo, redo | `Ctrl+Z`, `Ctrl+Shift+Z` |
| Command palette | `Ctrl+K` |
| Export | `Ctrl+E` |
| Fit timeline | `\` |
| Toggle stage guides | `G` |

All are rebindable (P2).

## Feedback and errors

- **Non-blocking toasts** for success and information.
- Errors say **what happened, what was done about it, and what the user can do**, in plain language. No codes without a sentence.
- A blocking dialog only when the user must decide something that cannot be undone.
- Long operations show progress and are cancellable.

## First run

A short welcome, no account. It checks microphone access and offers the pre-flight check. It explains the two permissions that matter (microphone privacy, and that screen capture shows a system indicator) in one screen each. Installation needs no administrator rights.

## Accessibility and localisation

- Full keyboard navigation with visible focus, a logical order, and screen-reader names on all chrome controls.
- Colour is never the only signal (lane colours also differ in label and icon).
- **Reduced motion** setting disables non-essential transitions.
- A **high-contrast** theme.
- Contrast of text and interactive elements meets WCAG AA.
- Strings are externalised from the first commit; layouts allow longer translations; dates, numbers and time formats follow the locale; right-to-left layout is supported in the design tokens.

## Behaviour under pressure

| Situation | Behaviour |
|---|---|
| Very long recording (hours) | Library and timeline stay responsive; thumbnails and waveforms generate in the background |
| Heavy effects on a weak GPU | Preview resolution lowers with a visible indicator; export is unaffected |
| Window resized | Stage resizes without a decode restart; layout never overlaps |
| High-DPI and mixed-DPI monitors | Crisp chrome; dragging the window between monitors does not flicker |
