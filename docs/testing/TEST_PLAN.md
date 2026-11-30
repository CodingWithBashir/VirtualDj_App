# NEXDJ Test Plan

## Automated (vitest, `npm test`)

| Suite | Covers |
|---|---|
| `tests/format.test.ts` | `formatTime` / `formatBpm` / `DECK_IDS` contract |
| `tests/analysis.test.ts` | peaks, loudness, BPM detection on synthetic click tracks (120/140 BPM tolerance), key/Camelot mapping incl. relative minors |
| `tests/registry.test.ts` | 366 routes: unique paths/names, valid statuses, implemented routes resolve to existing view files on disk, no dead `specific` imports |
| `tests/settings.test.ts` | settings store with mocked `idb`: defaults, update+persist, reset, onboarding flag, DOM side-effects (accent var, classes) |
| `tests-desktop/test_server.py` | desktop launcher server layer: index serving, SPA fallback for history routes, MIME types, 404 for missing assets, 127.0.0.1-only binding, dist-root resolution |

Run: `npm test` (CI-friendly single run) or `npm run test:watch`; desktop layer via `npm run test:desktop` (stdlib unittest, no deps).

## Manual checklist (web build)

1. **Audio audition** — import a file; load Deck A; verify sound, meters move, waveform scrolls.
2. **Mix** — load A+B; sync B to A; crossfade; EQ kill check; loop 4 beats; hot-cue jump.
3. **Analysis sanity** — known 120/140 BPM tracks estimate within ±2%; key plausible.
4. **Record** — record 10 s while mixing; stop; download; file plays in an external player.
5. **Persistence** — reload; library, playlists, settings survive (IndexedDB).
6. **Backup/restore** — export JSON, wipe, restore; metadata intact.
7. **Keyboard** — Space/A/B toggles, Shift+letter cue, M mute, Ctrl/Cmd+K palette.
8. **Accessibility** — tab focus visible, reduced-motion and high-contrast toggles apply.
9. **Routes** — visit a sample of non-implemented routes; capability page shows honest status.
10. **Diagnostics** — self-test passes on a normal browser; fails gracefully with audio blocked.

## Desktop E2E (remaining, needs Tauri shell)

Playwright + tauri-driver scenarios: launch, device enumeration, real output latency measurement,
MIDI learn with physical controllers, install/upgrade/uninstall. Not runnable in this environment.

## Linux desktop validation (current shell)

Headless-sandbox verification performed this build:
- `npm run test:desktop` — 6 tests over the launcher's server layer (index, SPA fallback,
  MIME, 404, localhost-only binding, dist resolution) — all green.
- Package integrity: `dpkg-deb -I` metadata (deps: python3-gi, WebKitGTK 4.1|4.0), content
  layout (/opt/nexdj/dist, /usr/bin/nexdj, .desktop entry, hicolor icon), tarball listing.
- Live smoke: launcher module served the real `dist/`; `/`, `/performance/two-deck`,
  JS asset all returned 200 with correct content types.

On-hardware validation the user should run (cannot be done headless):
1. `sudo apt install ./nexdj_0.1.0_all.deb && nexdj` — window opens with the NEXDJ icon/title.
2. Import a track, play it — audio audible, meters move (WebKitGTK Web Audio).
3. Window resize/fullscreen; second instance behavior; menu entry launches.
4. Portability: run the tarball launcher on a non-Debian distro (webview present).

## Acceptance criteria snapshot

- `npm run build` type-checks and bundles with zero errors.
- `npm test` green.
- Every route resolves (no dead links) — enforced by `tests/registry.test.ts`.
- No implemented-status claim without real behavior behind it — enforced in review against
  docs/FEATURE_STATUS.md.
