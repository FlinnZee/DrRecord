# 03. Architecture

How the pieces fit. The reasons behind each technology choice are in [04](04-TECH-STACK.md); the rules that keep playback smooth are in [07](07-ENGINE.md).

## Shape of the system

Three processes, one disk format.

```mermaid
flowchart LR
    subgraph APP["DrRecord.exe  (UI + editing engine)"]
        UI["UI<br/>WebView2 / React"]
        CORE["Core<br/>document, commands, undo"]
        ENG["Engine<br/>decode, render, audio, export"]
        UI <--> CORE
        CORE <--> ENG
    end
    subgraph REC["drr-recorder.exe  (capture)"]
        CAP["Screen + audio + input capture"]
        ENC["Encode + write take"]
        CAP --> ENC
    end
    subgraph WRK["Worker threads, split to drr-worker.exe if needed"]
        ML["Transcribe, segment, denoise,<br/>waveforms, thumbnails, bake motion"]
    end
    APP <-->|"named pipe, control only"| REC
    ENG --> WRK
    ENC --> DISK[("Project bundle on disk")]
    DISK --> ENG
```

| Process | Responsibility | Why separate |
|---|---|---|
| `DrRecord.exe` | Windows and UI, document, preview, export, audio playback | The main app. Restartable without touching a recording in progress |
| `drr-recorder.exe` | Screen capture, audio capture, input telemetry, encoding, writing the take, crash recovery metadata | A GPU driver crash or encoder fault must not take down the UI or lose the take. Runs at a higher scheduling priority with its own clocks |
| Workers (threads first) | Speech recognition, background segmentation, denoise batches, waveform and thumbnail generation, motion baking | Heavy and cancellable. Native ML libraries can leak or crash, so the interface is designed to move them into `drr-worker.exe` if that ever happens |

The recorder is a separate process from day one. The worker split is deferred until measurement shows a reason.

## Module map

A Cargo workspace of small libraries. Dependency direction is strictly downward; nothing depends on the app crate.

```mermaid
flowchart TD
    types["drr-types<br/>ids, ns time, geometry, colour, errors"]
    doc["drr-doc<br/>document, commands, undo, migrations"]
    cvid["drr-capture-video"]
    caud["drr-capture-audio"]
    cin["drr-capture-input"]
    media["drr-media<br/>demux, decode, encode, mux, frame cache"]
    dir["drr-director<br/>Motion Director planner and baker"]
    rend["drr-render<br/>D3D11 renderer, HLSL, effects"]
    dsp["drr-audio-dsp<br/>voice chain, loudness, mixing"]
    ml["drr-ml<br/>ONNX Runtime, speech recognition"]
    eng["drr-engine<br/>playback, clock, preview, export"]
    recb["drr-recorder (bin)"]
    app["apps/desktop<br/>shell + UI"]

    types --> doc & cvid & caud & cin & media & dsp & ml
    doc --> dir & rend & eng
    media --> eng
    dir --> eng
    rend --> eng
    dsp --> eng
    ml --> eng
    cvid & caud & cin & media --> recb
    eng --> app
    doc --> app
```

Each crate has a README in `crates/<name>/` stating its purpose and public surface. Platform code lives behind traits so a second platform stays possible:

| Trait | First implementation |
|---|---|
| `ScreenSource` | Windows Graphics Capture; desktop duplication as fallback |
| `AudioSource` | WASAPI (microphone, loopback, process loopback) |
| `InputSource` | Low-level mouse hook plus Raw Input; UI Automation for focus and caret |
| `VideoEncoder` / `VideoDecoder` | FFmpeg with NVENC, AMF, QSV, D3D11VA; Media Foundation software fallback |
| `Renderer` | Direct3D 11 |

## Threads in the editing engine

| Thread | Owns | Rule |
|---|---|---|
| UI (WebView2) | DOM, input | Never waits on the engine. Sends commands, receives events |
| Command thread | The document, undo stack | Applies one command at a time; publishes immutable snapshots |
| Render thread | The D3D11 immediate context and swapchain | Presents on the display's vsync; the only thread that touches the swapchain |
| Decode threads (one per source) | Decoder, GPU frame ring | Decode ahead of the playhead; back-pressure when the ring is full |
| Audio thread | WASAPI render stream | Event-driven, MMCSS "Pro Audio" priority. Its clock is the master clock during playback |
| Bake pool | Motion tracks, waveforms, thumbnails | Cancellable; results are cache entries keyed by input hash |
| Export engine | A separate engine instance | Own device and decoders, so exporting never stalls the preview |

The preview engine and the export engine are two instances of the same code. They share only the immutable project snapshot. This costs some GPU memory and a second decode, and buys isolation: background export while editing cannot cause a preview hitch.

## Data flow

**Recording.** Sources feed the recorder, which writes immutable media files to the project bundle. The cursor is not drawn into the video.

```mermaid
flowchart LR
    S["Screen frames<br/>(GPU textures)"] --> C["Colour convert<br/>BGRA to NV12 on GPU"] --> E["Hardware encode"] --> W["screen.mkv"]
    M["Microphone<br/>WASAPI raw, float"] --> F1["mic.flac"]
    L["System audio<br/>loopback"] --> F2["sys.flac"]
    I["Input events<br/>QPC timestamps"] --> T["input.drrin"]
    Q["QPC master timebase"] -.-> S & M & L & I
```

**Editing and preview.** Everything between the project and the screen is a pure function of the playhead time.

```mermaid
flowchart LR
    P["Project snapshot"] --> B["Bake<br/>motion tracks, waveforms"]
    B --> SC["Scene at time t<br/>(pure function)"]
    D["Decoded frame for t"] --> R["Render"]
    SC --> R
    R --> SW["Swapchain present"]
    A["Audio mix"] --> MC["Master clock"] --> SC
```

**Export.** The same scene and renderer, driven by frame index instead of a live clock; output goes to the encoder.

```mermaid
flowchart LR
    N["Frame index n"] --> T["Output time n / fps<br/>mapped through speed regions"]
    T --> SC["Scene at t"] --> R["Render"] --> NV["RGB to NV12"] --> E["Encode"] --> MUX["Mux"]
    AU["Offline audio mixdown<br/>voice chain, loudness"] --> MUX
```

## Time and clocks

- One **master timebase** at capture: the Windows performance counter (QPC). Every captured video frame, audio packet and input event carries a QPC timestamp, converted to integer nanoseconds relative to take start.
- During playback the **audio clock is master**. Video frames are chosen by time, never advanced by a timer.
- Time is integer nanoseconds. Frame boundaries are computed by exact integer arithmetic. There is no floating-point seconds value anywhere in the model.

## Settings and data locations

| Data | Location |
|---|---|
| Projects (default) | `%USERPROFILE%\Videos\DrRecord\` (changeable) |
| Settings, logs, caches, downloaded models | `%LOCALAPPDATA%\DrRecord\` |
| Crash dumps | `%LOCALAPPDATA%\DrRecord\crashes\` (local only) |

## Failure handling

| Failure | Behaviour |
|---|---|
| Hardware encoder fails to start | Fall back along a visible chain (other GPU encoder, then software). The HUD shows which encoder is in use. Never silent |
| GPU device lost during preview | Recreate device and caches; the project is untouched; a brief notice is shown |
| Disk nearly full while recording | Warn early; stop gracefully with the take intact |
| Microphone unplugged mid-take | Keep recording; mark the gap; notify; the take stays usable |
| Captured window closes | End that source cleanly; offer to keep recording the screen |
| Recorder process crashes | UI stays up; the take is recovered on the next launch from segments already on disk |
| UI process crashes | The recorder keeps recording; the UI reattaches |
| Project file corrupt | Open the last autosave or snapshot; never overwrite the original in place (write to a temp file, then atomic rename) |

## Security and privacy model

- The UI loads only bundled local files under a strict content security policy. No remote content, no remote scripts.
- The UI can call only an allow-listed set of commands. File access goes through scoped commands, not general file APIs.
- No network traffic by default. The two exceptions are the update check and optional model downloads, both explicit and user-visible.
- Keystroke capture is off by default. When on, only shortcut combinations are shown, and typed text is never written to disk.
- Logs never contain captured content, window titles are hashed unless the user opts in to include them in a diagnostics bundle.

## Observability

Structured logs via `tracing` to rolling local files. Every take records a **capture health** record (dropped frames, encoder in use, clock drift, audio discontinuities) that the editor can show. Panics write a local minidump. Nothing is sent anywhere.
