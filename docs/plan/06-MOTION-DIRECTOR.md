# 06. Motion Director

The signature feature: cursor styling, automatic zoom and camera movement. It turns a recording of raw mouse data into movement that looks directed.

## The idea

The cursor is data, not pixels. Because a recording is analysed **after** it is made, the whole path is known. The Director uses that:

- A camera that **chases** the cursor is always late and always twitchy.
- A camera that **reads ahead** can start moving before the cursor arrives, hold still while the cursor roams inside a comfortable area, and arrive calmly.

Everything is computed once into dense tracks ([ADR-9](04-TECH-STACK.md#architecture-decision-log)). Rendering only looks values up, so scrubbing and exporting show identical motion and no integrator state can go wrong after a seek.

## What the user feels

| Goal | Meaning |
|---|---|
| Calm | The camera does not move while the cursor stays in a comfort area |
| Early | A move toward a new area begins slightly before the cursor gets there |
| Exact | At every click, the drawn cursor is on the true target |
| Smooth | Position, zoom and their velocity change continuously; no snaps |
| Honest | Nothing is shown that did not happen; clicks and typing line up with the picture |

## Pipeline

```mermaid
flowchart LR
    RAW["Raw telemetry<br/>pointer, buttons, wheel, keys, caret, windows"] --> CLEAN["1. Clean<br/>cursor path"]
    RAW --> INT["2. Intent<br/>events"]
    INT --> ZOOM["3. Zoom plan<br/>proposals"]
    ZOOM --> CAM["4. Camera plan<br/>holds and transitions"]
    USER["Manual regions and overrides"] --> CAM
    CLEAN --> BAKE["5. Bake<br/>dense tracks"]
    CAM --> BAKE
    BAKE --> OUT["Cursor track + camera track<br/>(random access)"]
```

Each stage is a pure function of its inputs and a small parameter set. The result is cached under a hash of those inputs ([11](11-PROJECT-FORMAT.md)), so changing one slider re-runs only the stages after it.

## Stage 1: Clean the cursor path

Input is the raw, irregular pointer stream. Output is a smooth cursor track.

1. **Anchors.** Click presses and releases, drag starts and ends, and the final resting position of each stroke are anchors. They are never moved.
2. **Denoise.** A zero-phase (forward then backward) velocity-adaptive low-pass filter removes hand jitter. Slow motion is filtered hard; fast motion is left alone, so quick intentional flicks are not rounded off.
3. **Strokes.** The path is split into strokes wherever the cursor is nearly still for a short time. Within each stroke the **route is kept exactly** and the **timing is idealised**: the stroke is re-timed along a bell-shaped speed profile by arc length. The `Glide` control blends between the recorded timing (0) and the idealised timing (100). This is what makes a shaky human move look deliberate without changing where the cursor goes.
4. **Weight.** An optional second-order response adds a touch of inertia or overshoot. Because the response is baked and then time-aligned, it never lags the click.
5. **Anchor correction.** A short, smooth correction field guarantees the final path passes within half a pixel of each anchor at its exact time.

## Stage 2: Detect intent

Typed events with a time span, a location or rectangle, and a weight.

| Event | Detected from |
|---|---|
| Click, double click | Button press and release at a point |
| Drag | Press followed by movement beyond a threshold |
| Scroll | Wheel bursts, located at the pointer |
| Typing | Key activity bursts plus the caret rectangle |
| Focus change | UI Automation focus events |
| Dwell | Pointer nearly still for a while |
| Idle | No input for a long time |

These also appear as **intent ticks** on the timeline ruler ([09](09-UX-SPEC.md)), so the user can see why a zoom was proposed.

## Stage 3: Plan zooms (proposals)

1. **Cluster** events by space and time: an event joins the current cluster if it is soon enough after the last one and near enough to the cluster's bounding box; otherwise it starts a new cluster.
2. **Filter** clusters by total weight (the sensitivity setting) and minimum duration, so a single stray click does not cause a zoom.
3. **Frame** each surviving cluster: the target rectangle is the bounding box of its events plus the caret rectangle if typing, padded. The scale is the zoom that fits that rectangle, clamped between a minimum worth zooming for and `Reach`. If the rectangle is too large to benefit, the plan stays at 1x.
4. **Time** each zoom: it starts `Anticipation` before the first event, holds until a tail after the last event, then zooms out, unless the next cluster begins soon, in which case the camera **pans directly** to it without zooming out and back in.
5. **Space** zooms: a minimum duration and a minimum gap prevent a flurry of tiny zooms.

Proposals are ordinary zoom regions flagged "auto". The user can accept, reject, move or resize any of them, or add manual zooms. Manual regions are **pinned** and always win; the planner fills in around them.

## Stage 4: Plan the camera

The camera state is `(centre x, centre y, ln zoom)`. Zoom is interpolated in log space so doubling and halving feel equal.

The plan is a list of **holds** and **transitions**:

- A **hold** keeps the camera still on a target.
- A **transition** moves between states along a **quintic polynomial** that matches position, velocity and acceleration at both ends. With zero velocity and acceleration at the ends this is the minimum-jerk curve, the shape of natural human reaching. Because the start state includes current velocity and acceleration, transitions that begin while another is still running join smoothly with no kink. Position and zoom are continuous with continuous velocity and acceleration.
- A transition's **duration** grows with distance, scaled by `Weight`, within minimum and maximum bounds.

**Dead zone and look-ahead.** While zoomed, the camera defines a *comfort rectangle* inside its view. Scanning the (already known) cursor path:

- While the cursor stays inside the comfort rectangle, the camera holds.
- When the cursor is about to leave it, a transition is scheduled to start `Anticipation` earlier, targeting a centre that puts the cursor back inside, nudged in the direction the cursor is travelling.
- `Patience` sets the comfort rectangle's size and the minimum time between camera moves. High patience means a still camera that moves rarely and decisively.

Camera moves are always clamped so the view stays inside the captured canvas.

## Stage 5: Bake

Both tracks are evaluated into a dense, deterministic table (cursor at 480 Hz, camera as its list of polynomial segments, which is already exactly random-access). A lookup at time `t` is a binary search plus an interpolation. There is no state carried between frames. Sub-frame samples for motion blur are just more lookups.

## Cursor drawing and effects

| Feature | Notes |
|---|---|
| Sprite | Vector or high-resolution art, drawn crisp at any zoom; hotspot-anchored so a larger cursor still points at its target |
| Shapes | Chosen from the captured semantic type; falls back to the arrow if a theme lacks a shape |
| Click | A ripple ring, a quick scale bounce, and an optional highlight; strength is a named level (None, Light, Strong) |
| Idle | Fades out after the idle time |
| Motion blur | Velocity-based in preview, sub-frame in export |
| Glass and spotlight | Later (P3) |

## Controls

Six memorable controls, not thirty. Everything else lives under "Advanced".

| Control | Range | What it changes |
|---|---|---|
| **Glide** | 0 to 100 | Cursor retiming strength (stage 1, step 3) |
| **Weight** | 0 to 100 | Cursor inertia and camera transition duration |
| **Anticipation** | 0 to 400 ms | How early the camera and zooms start before the action |
| **Patience** | 0 to 100 | Comfort rectangle size and minimum time between camera moves |
| **Reach** | 1.2x to 4x | Maximum automatic zoom |
| **Snap** | None, Light, Strong | Click effect strength |

### Presets (starting points, to be tuned in S5 against real recordings)

| Preset | Character | Glide | Weight | Anticipation | Patience | Reach |
|---|---|---|---|---|---|---|
| **Steady** (default) | Calm and unobtrusive | 55 | 25 | 200 ms | 60 | 2.2x |
| **Film** | Slow and cinematic | 80 | 55 | 320 ms | 75 | 2.0x |
| **Snap** | Quick, energetic | 30 | 10 | 100 ms | 35 | 2.6x |
| **Raw** | No cleanup, no auto-zoom | 0 | 0 | 0 | 0 | 1x |

Users can save their own presets, and presets travel with a Look ([02](02-FEATURES.md), EDT-16).

## Acceptance criteria

These are testable and run in CI against the fixture set ([12](12-QUALITY.md)).

| # | Criterion |
|---|---|
| A1 | Camera position and log-zoom are continuous with continuous first and second derivatives; peak jerk is below a bound for every preset |
| A2 | While the cursor stays inside the comfort rectangle, camera movement over one second is under 0.05% of the canvas |
| A3 | At every click press, the drawn cursor is within 0.5 px of the true position |
| A4 | In at least 90% of region changes in the fixture set, the camera arrives within the look-ahead window (0 to 400 ms) before the cursor enters the new region |
| A5 | Identical inputs produce bit-identical baked tracks; a random-access lookup equals the sequential result |
| A6 | A full bake takes under 150 ms per minute of recording on the reference CPU; re-baking after a parameter change takes under 50 ms for a typical five-minute take |
| A7 | On ten varied reference recordings the author judges at least eight "needs no manual zoom edits" with the Steady preset |

## Edge cases to handle explicitly

Very fast flicks; cursor leaving the captured area; the cursor hidden by a game or text caret mode; multiple monitors with a single-display capture; window capture where the window moves; very long idle; a drag longer than the view; zooms requested near the canvas edge; recordings with no cursor data at all (the Director then does nothing and says so).

## Motion Lab

A small standalone tool in `tools/motion-lab/` built in Phase 0 (spike S5): load a telemetry trace, overlay raw and cleaned paths, the camera's view rectangle and the intent events, tune the six controls live, and export the baked tracks as JSON. It exists so the algorithm is tuned against real recordings **before** it is built into the engine.
