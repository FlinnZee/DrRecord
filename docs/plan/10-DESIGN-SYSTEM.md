# 10. Design system

Dark-first, calm, dense. One accent used sparingly. The signature motif is **the void ring**: a hollow circle with a gap around it. It appears in the logo, the focus ring, the selected-clip outline, the playhead head and the recording indicator.

The tokens are in [`../design/tokens.css`](../design/tokens.css). This document explains them.

## Principles

1. **Quiet chrome, loud content.** Most of the UI is neutral. Colour marks the one thing that matters on screen.
2. **One accent, at most twice per screen.** Default budget: the primary action and the active state.
3. **Surfaces step up, they do not glow.** Elevation is a change in surface tone plus a hairline, with soft shadows only on floating elements.
4. **Numbers are first-class.** Times, sizes, counts and levels use a monospaced face so they never jitter as they change.
5. **Ring and gap.** Focus and selection always draw a ring separated from the object by a small gap of the background colour. It is the product's signature and a clear accessibility cue.
6. **Motion is short and purposeful.** No bounce in chrome. Motion explains cause and effect.

## Colour

### Surfaces (dark, default)

| Token | Value | Use |
|---|---|---|
| `--void-0` | `#07070b` | Window canvas, stage surround |
| `--void-1` | `#0c0c12` | Panels |
| `--void-2` | `#12121a` | Raised controls, cards |
| `--void-3` | `#1a1a25` | Hover and active surfaces |
| `--void-4` | `#232331` | Popovers and menus |
| `--line` | white at 7% | Hairlines |
| `--line-strong` | white at 12% | Emphasis, handles |

### Ink (text)

| Token | Value | Contrast on `--void-1` | Use |
|---|---|---|---|
| `--ink-0` | `#f4f4fa` | high | Headings, values |
| `--ink-1` | `#c8c8d6` | high | Body |
| `--ink-2` | `#9a9ab0` | about 7:1 | Labels, secondary |
| `--ink-3` | `#7a7a92` | about 4.7:1 | Meta text. The lowest permitted for text |

### Accent and status

| Token | Value | Use |
|---|---|---|
| `--uv-400` | `#a58dff` | Links, active text on dark |
| `--uv-500` | `#8b6cff` | Accent fills with dark ink, focus ring |
| `--uv-600` | `#6d4aff` | Primary button fill with light text |
| `--rec` | `#ff4d5e` | Recording, cut, destructive. Reserved |
| `--ok` | `#3ddc97` | Success |
| `--warn` | `#ffb547` | Warnings |

Red is reserved for recording, cutting and destructive actions. It is not a brand colour.

### Timeline lanes ("candy" fills with dark ink)

| Lane | Token | Value |
|---|---|---|
| Screen | `--lane-screen` | `#8b6cff` |
| Camera | `--lane-camera` | `#ff6bb5` |
| Voice | `--lane-voice` | `#3fd8c4` |
| System audio | `--lane-system` | `#5fa8ff` |
| Music and effects | `--lane-audio` | `#7ee08a` |
| Zoom | `--lane-zoom` | `#56c8ff` |
| Speed | `--lane-speed` | `#ff9a4d` |
| Annotations | `--lane-note` | `#ffd166` |
| Captions | `--lane-caption` | `#b6f25c` |
| Cut | `--lane-cut` | `#ff4d5e` |

Text and waveforms on lane fills are dark ink (`#0b0b12`). Lane colours are never the only distinction: each lane also has an icon and a label.

### Light theme

A full token swap, not an inversion: surfaces `#f6f6fa` to `#ffffff`, ink `#14141c`, the same accent hue. Available as `[data-theme="light"]`. Dark is the default and the reference.

## Typography

| Role | Face | Notes |
|---|---|---|
| UI | Inter Tight (variable) | Tight, compact, legible at small sizes |
| Numbers, time, code | JetBrains Mono | Tabular, so values do not jitter |
| Brand and rare display | Bricolage Grotesque | Wordmark and onboarding only |

All three are SIL OFL 1.1 licensed and bundled locally (the app never loads fonts from the network).

Scale (base 13 px, nothing below 11 px): 11 meta, 12 secondary, 13 UI, 14 primary, 16 panel title, 20 section hero, 28 numeric display. Weights 450, 550, 650. Section labels are sentence case.

## Spacing, radius, elevation

- **Spacing:** 4 px grid (4, 8, 12, 16, 24, 32).
- **Radius:** 4 (inline), 6 (controls), 10 (cards, inputs), 14 (panels, popovers), pill. A container is always rounder than what it contains.
- **Elevation:** two levels. Resting: a hairline and a barely-there inner highlight. Floating (menus, HUD, toasts): a deep soft shadow, a hairline, and a translucent surface with background blur (only where it sits over real content, such as the HUD over the desktop).
- **Density:** controls 26 to 36 px tall. This is a desktop tool.

## Motion

| Token | Value | Use |
|---|---|---|
| `--dur-fast` | 120 ms | Hover, focus |
| `--dur-base` | 180 ms | State changes |
| `--dur-slow` | 280 ms | Panels, popovers, entrances |
| `--ease-standard` | `cubic-bezier(0.4, 0, 0.2, 1)` | Most things |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Entrances |

`prefers-reduced-motion` and the in-app setting collapse all of these to near zero. The recording indicator is a **ring that breathes**, not a filled dot that blinks.

## Component inventory

Button (primary, secondary, ghost, danger, icon), segmented choice row, toggle, slider (with numeric entry), dial, number field, colour picker with gradient builder, wallpaper grid (with an upload tile), select (long lists only), tabs, tooltip, popover, menu, context menu, dialog, toast, progress (bar and ring), level meter, waveform, timecode field, timeline lanes and region pills, stage gizmos (in the engine), keyboard-shortcut chip, empty state, command palette.

Each component documents states: default, hover, active, focus-visible, disabled, selected, loading, error. Disabled is for controls that exist but cannot be used right now; controls that make no sense in context are hidden instead.

## Iconography

A single stroke-based set at 1.5 px weight on a 16 px grid, with custom glyphs for record, zoom, motion and cursor. Icons are always paired with a label or tooltip on first encounter.

## The logo (direction)

A ring with a small solid point inside it, offset toward the upper left like a cursor hotspot. It reads as a record button and a pointer at once. Wordmark in Bricolage Grotesque. To be explored in Phase 0 and finalised with the product name.

## Voice and tone

Short, concrete verbs: Record, Trim, Split, Export, Review, Accept. Sentence case. No emoji, no exclamation marks, no "magic" or "supercharge". Empty states are factual and offer one action. Errors say what happened, what was done and what to do.

## Governing the system

- Tokens are the single source: CSS variables from `design/tokens.css`, mirrored to the engine for gizmo colours.
- A component gallery page (`apps/desktop/ui`, dev only) renders every component in every state in both themes, and is the target of visual-regression tests ([12](12-QUALITY.md)).
- Any new colour, size or radius must be a token first.
