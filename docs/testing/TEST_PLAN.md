# NEXDJ Test Plan

## Automated (vitest, `npm test`)

| Suite | Covers |
|---|---|
| `tests/format.test.ts` | `formatTime` / `formatBpm` / `DECK_IDS` contract |
| `tests/analysis.test.ts` | peaks, loudness, BPM detection on synthetic click tracks (120/140 BPM tolerance), key/Camelot mapping incl. relative minors |
| `tests/registry.test.ts` | 366 routes: unique paths/names, valid statuses, implemented routes resolve to existing view files on disk, no dead `specific` imports |
| `tests/settings.test.ts` | settings store with mocked `idb`: defaults, update+persist, reset, onboarding flag, DOM side-effects (accent var, classes) |

Run: `npm test` (CI-friendly single run) or `npm run test:watch`.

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

## Acceptance criteria snapshot

- `npm run build` type-checks and bundles with zero errors.
- `npm test` green.
- Every route resolves (no dead links) — enforced by `tests/registry.test.ts`.
- No implemented-status claim without real behavior behind it — enforced in review against
  docs/FEATURE_STATUS.md.
