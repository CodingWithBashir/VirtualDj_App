# NEXDJ Feature Status

Single source of truth for what is implemented, partially implemented, designed, deferred or
blocked. Updated with the code; claims here are enforceable in review. Views in the app link to
this file; the router registry carries per-route status.

Legend: **IMPLEMENTED** (works, real behavior) · **PARTIAL** (core works, gaps listed) ·
**DESIGNED** (spec exists, not built) · **DEFERRED** (intentionally out of this build) ·
**BLOCKED** (cannot proceed in this environment).

## Core engine

| Capability | Status | Notes |
|---|---|---|
| Audio engine (decks → EQ → filter → fader → crossfader → master → limiter) | IMPLEMENTED | Web Audio API, real signal chain per deck |
| Play/pause/seek/cue/stop | IMPLEMENTED | Sample-accurate via AudioBufferSourceNode |
| Pitch/tempo | PARTIAL | playbackRate ±; changes pitch with tempo — key-lock not available in Web Audio |
| Sync (BPM match) | IMPLEMENTED | Pitch math from analysis BPM; beat-phase alignment is approximate |
| Loops (1/2/4/8 beats) | IMPLEMENTED | sample-accurate loop points from BPM |
| Hot cues (4) | IMPLEMENTED | In-memory per deck; persistence planned |
| EQ (3-band) + resonant filter | IMPLEMENTED | Biquad filters, live |
| Crossfader + curve, master limiter | IMPLEMENTED | DynamicsCompressor-based limiter |
| Level metering (deck/master) | IMPLEMENTED | AnalyserNode RMS/peak, rAF-driven |
| Waveform display | IMPLEMENTED | Canvas, cached peaks from analysis, cue/loop overlays, click-to-seek |
| Key-lock (time-stretch) | BLOCKED | No time-stretch in Web Audio; planned for native build (SoundTouch-class DSP) |

## Analysis & library

| Capability | Status | Notes |
|---|---|---|
| BPM detection | IMPLEMENTED | Onset-flux autocorrelation (60–180 BPM), estimate + confidence |
| Key detection | IMPLEMENTED | Chroma (Goertzel) + Krumhansl-Schmuckler profiles; estimate |
| Camelot notation | IMPLEMENTED | Correct relative-minor mapping (`keyToCamelot`) |
| Loudness/peak/energy | IMPLEMENTED | RMS-based estimate; not EBU R128 |
| Waveform peaks | IMPLEMENTED | Computed at import, persisted in IndexedDB |
| Library import (files) | IMPLEMENTED | mp3/wav/ogg/flac/m4a/aac/opus/webm via File input |
| Metadata tags | IMPLEMENTED | jsmediatags (ID3/Vorbis); optional, failures tolerated |
| Folder scanning | DESIGNED | Native folder pickers arrive with the Tauri shell |
| Persistence | IMPLEMENTED | IndexedDB `nexdj-library`: tracks (incl. buffers), playlists, cues, history, settings |
| Backup/restore | IMPLEMENTED | JSON export/import of metadata (audio buffers excluded by size) |
| Duplicates/missing detection | IMPLEMENTED | Name/size hash + availability flag |

## Performance workflows

| Capability | Status | Notes |
|---|---|---|
| 2/3/4-deck layouts | IMPLEMENTED | DeckPanel grid + mixer |
| Playlists, smart lists, history | PARTIAL | Manual playlists + history real; smart-rule builder designed |
| Set preparation & M3U export | IMPLEMENTED | Compatibility report + downloadable M3U/checklist |
| Recording | PARTIAL | Master capture via MediaRecorder (WebM/Ogg); WAV export designed |
| Sampler | PARTIAL | 16 pads, load/one-shot/loop/gain; output not yet routed through mixer; persistence designed |
| Visuals | PARTIAL | Meter-driven canvas scenes; full FFT/beat-sync shaders designed |
| AI DJ assist | PARTIAL | Local rules (Camelot + tempo); no neural/cloud features — by design, consent-gated |
| Command palette, hotkeys, toasts | IMPLEMENTED | Ctrl/Cmd+K; A–D decks; Shift+cues; M mute |

## Output & hardware

| Capability | Status | Notes |
|---|---|---|
| Audio device enumeration | IMPLEMENTED | `enumerateDevices` (labels may need permission) |
| Device selection / ASIO / CoreAudio / dedicated cue output | BLOCKED (web) | Requires native shell; Web Audio exposes no device pick |
| MIDI detect (Web MIDI) | PARTIAL | Real detection where the browser supports it |
| MIDI learn / mapping profiles | DESIGNED | Mapping schema typed (`MidiMapping`), no live binding yet |
| Controller jog/scratch | DESIGNED | |

## Desktop shell

| Capability | Status | Notes |
|---|---|---|
| Linux desktop app (WebKitGTK shell) | IMPLEMENTED | `desktop/nexdj_launcher.py`: localhost UI server + system WebKitGTK window (Tauri's Linux engine) |
| Debian/Ubuntu installer (.deb) | IMPLEMENTED | `scripts/build-deb.sh` → `release/nexdj_0.1.0_all.deb`; menu entry, hicolor icon, declared system deps |
| Portable Linux tarball | IMPLEMENTED | `scripts/build-tarball.sh` → unpack, run `./bin/nexdj` |
| Browser fallback (no webview present) | IMPLEMENTED | Launcher states it and opens the default browser against the same local server — explicit, not silent |
| Electron shell (bundled Chromium) | DESIGNED | Blocked here by blocked GitHub release assets; on any networked machine: `npm i -D electron electron-builder` per ADR-0006 |
| Tauri 2 shell (Rust, native audio) | DESIGNED | No Rust toolchain in sandbox; typed IPC contract already in `src/types` |
| Windows / macOS packages | NOT STARTED | Planned after Linux validation (per product plan) |
| Native decode pipeline | DESIGNED | symphonia-class Rust decoder behind the same `Track` contract |
| Offline render / Studio export | DEFERRED | Needs native file I/O + render |
| Video DJ (decode, textures, outputs) | DEFERRED | Needs ffmpeg/hardware decode |
| Stems separation | DEFERRED | Model download + native DSP |
| Cloud AI features | NOT STARTED | Consent-gated; default stays local |

## Environment constraints (this build was produced in)

No Rust/Cargo (no Tauri compile), no ffmpeg, browser-only audio. These constraints shaped the
boundaries above; nothing was faked to appear native.
