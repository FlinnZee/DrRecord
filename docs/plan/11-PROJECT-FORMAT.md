# 11. Project format

What is on disk. The principles: captured media is **immutable**, all edits are **instructions**, everything derived is a **regenerable cache**, and writes are **atomic**.

## Bundle layout

A project is a folder with the extension `.drr`.

```
MyDemo.drr/
├─ project.json            the document (edits, look, settings)
├─ media/                  immutable captured files
│  ├─ take-0001/
│  │  ├─ screen.mkv
│  │  ├─ mic.flac
│  │  ├─ sys.flac
│  │  ├─ cam.mkv           (optional)
│  │  ├─ input.drrin       pointer, buttons, wheel, keys, focus, windows
│  │  └─ session.json      the take manifest ([05](05-CAPTURE.md))
│  └─ imported/            user-added media, copied or linked
├─ cache/                  regenerable, safe to delete
│  ├─ motion/              baked cursor and camera tracks
│  ├─ waveform/  thumbs/  transcript/  segmentation/  denoise/
├─ snapshots/              named, user-visible versions of project.json
└─ autosave/               rolling autosaves of project.json
```

A single-file package (`.drrpack`, a zip with no compression of media) exists for moving a project between machines; it is an export format, not the working format.

## The document

`project.json` is versioned JSON owned by the Rust core ([04](04-TECH-STACK.md), D6).

```json
{
  "schema_version": 1,
  "project": { "id": "…", "title": "Checkout flow", "created_utc": "…", "updated_utc": "…" },
  "assets": [
    { "id": "a1", "kind": "take", "path": "media/take-0001/session.json", "duration_ns": 108000000000 }
  ],
  "timeline": {
    "clips": [
      { "id": "c1", "asset": "a1", "src_in_ns": 0, "src_out_ns": 108000000000,
        "crop": { "x": 0, "y": 0, "w": 2560, "h": 1440 } }
    ],
    "zoom":        [ { "id": "z1", "clip": "c1", "src_start_ns": 0, "src_end_ns": 0, "scale": 2.2,
                       "focus": { "mode": "follow" }, "origin": "auto|manual", "accepted": true } ],
    "speed":       [ { "id": "s1", "clip": "c1", "src_start_ns": 0, "src_end_ns": 0, "rate": 2.0 } ],
    "annotations": [],
    "captions":    [],
    "audio_tracks": []
  },
  "look": {
    "frame": { "aspect": "16:9", "padding": 0.06, "radius": 0.02, "shadow": "light", "border": null },
    "background": { "kind": "gradient", "value": "…" },
    "cursor": { "theme": "default", "size": 1.0, "snap": "light", "idle_hide_ms": 2500 },
    "motion": { "preset": "steady", "glide": 55, "weight": 25, "anticipation_ms": 200, "patience": 60, "reach": 2.2 },
    "webcam": null,
    "voice": { "clean": 60, "denoise": 50, "eq": "clarity", "target_lufs": -16 }
  },
  "export": { "last_preset": "web", "history": [] }
}
```

## Time

- All times are **integer nanoseconds** (`i64`). Frame and sample boundaries are derived by exact integer arithmetic.
- Edits on the timeline are stored in **source time of their clip** (`src_start_ns`, `src_end_ns`), plus the clip id. The position on the output timeline is derived. This is why trimming, splitting or reordering a clip carries its zooms, speed changes and annotations with it.
- **Primary track invariant:** clips on the primary track are contiguous, with no gaps and no overlaps. Export and audio junction logic rely on it. Gaps are expressed as explicit "blank" clips.

## Regions

Zoom, speed, annotation and caption regions share one shape: an id, an anchoring clip, a source-time span, parameters, and (for auto-generated ones) an `origin` and an `accepted` flag. Regions of the same kind do not overlap on one lane; the editor prevents it.

## Derived data and cache keys

Everything in `cache/` is a function of its inputs and is keyed by a hash of them:

| Cache | Key includes |
|---|---|
| Baked motion tracks | input telemetry hash, motion parameters, accepted and manual zoom regions, canvas size |
| Waveforms, thumbnails | media file hash, resolution |
| Transcript | audio hash, model id and language |
| Denoised audio | audio hash, denoise settings, model id |
| Segmentation masks | camera media hash, model id |

A stale key means the cache entry is ignored and rebuilt. Deleting `cache/` loses nothing.

## Versioning and migration

- `schema_version` is an integer. Migrations are **forward-only**, run on open, and each is a pure function with a test and a fixture project for every version.
- A project from a **newer** version is opened read-only with a clear message, never silently truncated.
- Unknown fields are preserved on save, so an older build does not destroy data it does not understand.

## Saving and recovery

- **Atomic writes:** write to a temporary file in the same folder, flush, then rename over the original.
- **Autosave** after every committed command (debounced), to `autosave/`, keeping a rolling set.
- **Snapshots** are explicit and named, listed in the editor, restorable.
- **Undo history** is in memory for the session; the undo stack is not persisted (snapshots cover that need).
- If `project.json` fails validation on open, the editor offers the newest valid autosave or snapshot and never overwrites the damaged file until the user chooses.

## Missing media

If a media file is absent (moved or deleted), the project opens, the affected clip shows a "media missing" state with a **Locate** action, and every edit stays intact. A project is never discarded for lack of media. The storage manager ([09](09-UX-SPEC.md)) can delete media deliberately, leaving the same state.

## Compatibility promise

From the first public release, every released schema version remains openable by later versions.
