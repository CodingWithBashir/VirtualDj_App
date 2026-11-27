# NEXDJ Architecture (web-engine build)

## Layers

```
UI (Vue 3 SFCs, Tailwind + CSS tokens)
  → Pinia stores (engine / library / settings)   ← single source of app state
    → AudioEngine (src/engine/audioEngine.ts)    ← owns the Web Audio graph
    → analysis (src/engine/analysis.ts)          ← pure functions over AudioBuffer
    → persistence (idb: nexdj-library)           ← tracks/buffers, playlists, cues, history, settings
    → router (registry.ts → index.ts)            ← 366 routes, lazy specific views + capability fallback
```

The `Track`, `DeckState`, `MixerState`, `AppSettings` types in `src/types/index.ts` mirror the
future Rust IPC contract one-to-one, so the native shell can replace the store/engine internals
without touching view code.

## Audio signal chain (per deck)

```
AudioBufferSourceNode (playbackRate = 1 + pitch%)
  → deckGain → EQ low/mid/high (biquads) → filter (low/high-pass biquad)
  → channelFader → deckAnalyser → crossfaderGain → masterGain
                                                  → limiter (DynamicsCompressor)
                                                  → masterAnalyser → destination
                                                                   → MediaStreamDestination (record tap)
```

- Playhead is computed as `offset + (ctx.currentTime − startedAt) × rate` — sample-clock derived,
  no drift-prone timers.
- Loops re-trigger `source.start(when, offset)` at exact sample offsets derived from BPM.
- The engine never guesses: loading requires a decoded `AudioBuffer` from the library.

## Analysis (pure, testable)

`computePeaks` (min/max buckets for waveform), `computeLoudness` (RMS/peak/energy),
`estimateBpm` (20 ms onset-flux envelope → autocorrelation over 60–180 BPM lag range),
`estimateKey` (Goertzel chroma → Krumhansl-Schmuckler profiles), `keyToCamelot` (correct
relative-minor Camelot mapping). All return estimates with confidence; UI labels them as estimates.

## Router

`registry.ts` defines 366 routes (`path/name/title/group/status/view/description/features`).
`index.ts` lazily maps implemented routes to the 19 specific views; every other route resolves to
`GenericModuleView`, which renders the route's honest capability status. There are no dead links.

## Persistence

IndexedDB `nexdj-library` stores: `tracks` (metadata + `buffer` + `peaks`), `playlists`, `cues`,
`history`, `settings` (app + onboarding flag). Backup JSON excludes audio buffers (size) and is
documented as metadata-only.

## Extension boundaries

- New engine capability → method on `AudioEngine` + thin store action + typed `DeckState` field.
- New screen → registry entry (status + description) + specific view or capability status.
- Native swap-in → implement the same store contracts over Tauri IPC; views stay unchanged.
