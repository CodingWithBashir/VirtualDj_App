# NEXDJ — The Next Generation of DJ Performance

Professional DJ desktop software. This repository contains the **NEXDJ web-engine build**: a fully
navigable Vue 3 application with a real Web Audio DJ engine (decks, mixer, EQ/filter, cues, loops,
pitch, sync, recording), a persistent local library (IndexedDB), real track analysis (BPM, key,
loudness, waveform peaks) and an honest capability-status layer for everything not yet implemented.

> **Honesty first.** Features that are not implemented are never faked. Every route resolves to a
> real view or a capability page that states its status (IMPLEMENTED / PARTIAL / DESIGNED / DEFERRED).
> See [docs/FEATURE_STATUS.md](docs/FEATURE_STATUS.md).

## Run

```bash
npm install
npm run dev      # dev server on 0.0.0.0:5173
npm run build    # type-check (vue-tsc) + production build
npm test         # vitest unit tests
npm run preview  # serve the production build on 0.0.0.0:4173
```

## Linux desktop app (ready to use)

```bash
npm run app:build        # builds UI, tests the desktop layer, packages both artifacts
# → release/nexdj_0.1.0_all.deb      Debian/Ubuntu installer (~1.5 MB)
# → release/nexdj_0.1.0_linux.tar.gz portable build for any distro (~1.5 MB)
```

Install (Debian/Ubuntu — dependencies are standard on desktop systems):

```bash
sudo apt install ./nexdj_0.1.0_all.deb   # python3-gi + WebKitGTK pulled in automatically
nexdj                                    # or launch "NEXDJ" from the application menu
```

Portable (other distros):

```bash
tar xzf nexdj_0.1.0_linux.tar.gz && ./nexdj-0.1.0-linux/bin/nexdj
```

How it works: a small launcher (`desktop/nexdj_launcher.py`) serves the built UI
on `127.0.0.1` and displays it in the **system WebKitGTK webview** — the same
engine Tauri Linux apps use, provided by the OS (no bundled browser). Without a
webview it says so and opens your default browser instead. Rationale:
[ADR-0006](docs/decisions/ADR-0006-linux-desktop-shell.md). Windows and macOS
packages are planned after Linux validation.

Requires Node 18+. Native audio output (ASIO/device selection), MIDI mapping and
video remain **remaining work** — see docs/FEATURE_STATUS.md and docs/decisions/.

## What works today (Web Audio build)

- Two/four-deck performance mixer: play/pause/cue/seek, pitch (+/- playback rate), nudge,
  per-deck gain, channel fader, 3-band EQ, resonant filter, 1/2/4/8-beat loops, 4 hot cues,
  crossfader, master volume + limiter, live level meters, BPM sync (pitch math).
- Library: import audio files (mp3/wav/ogg/flac/m4a/aac/opus/webm), real analysis on import
  (BPM via onset autocorrelation, key via Krumhansl-Schmuckler chroma, loudness/peak/energy,
  waveform peaks), search/filter/sort, duplicates & missing detection, backup/restore (JSON).
- Playlists & set preparation: create/edit/sort playlists, compatibility analysis, M3U export.
- Recording: captures the live master output via MediaRecorder; downloadable sessions.
- Visuals: audio-reactive visualizer driven by engine meters.
- Sampler: 16 pads, load clips, one-shot/loop, gain (independent output; mixer routing planned).
- AI DJ assist: local rules only (Camelot harmonic + tempo matching). No cloud, no trained model.
- Settings persistence, onboarding wizard, command palette (Ctrl/Cmd+K), keyboard control,
  diagnostics self-test, 366-route registry with zero dead links.

## Known limitations (by design of the web build)

- Output device selection, separate headphone/cue output, ASIO/CoreAudio: need the native shell.
- Key-lock (time-stretched pitch): playbackRate changes tempo and pitch together.
- WAV recording export, Studio rendering, video mixing, stems separation, MIDI learn: planned /
  deferred, documented with reasons in docs/FEATURE_STATUS.md.

## Repository layout

```
src/engine/      audioEngine.ts (Web Audio graph), analysis.ts (BPM/key/loudness/peaks)
src/stores/      engine, library (IndexedDB), settings (Pinia)
src/router/      registry.ts (366 routes), index.ts (lazy view map)
src/components/  Waveform.vue, DeckPanel.vue, TrackTable.vue
src/views/       19 specific views + GenericModuleView (capability status) + NotFoundView
src/types/       shared IPC-shaped types mirroring the future Rust core contract
desktop/         Linux desktop launcher (system WebKitGTK shell) + app icon
scripts/         build-deb.sh, build-tarball.sh, build-linux.sh (release pipeline)
docs/            architecture, decisions (ADRs), design, hardware, testing, FEATURE_STATUS
tests/           vitest unit tests (analysis, registry, engine, settings, format)
tests-desktop/   stdlib unittest tests for the desktop launcher's server layer
src-tauri/       placeholder for the future Tauri/native-audio milestone
```

## License

See [LICENSE](LICENSE).
