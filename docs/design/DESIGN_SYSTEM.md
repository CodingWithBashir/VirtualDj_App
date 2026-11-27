# NEXDJ Design System

Tokens live in `src/styles/tokens.css` and `tailwind.config.js`. Dark-first.

## Palette

| Token | Value | Use |
|---|---|---|
| `--bg` | `#101216` | App background |
| `--surface-1/2/3` | `#171B22` / `#1D232C` / `#252D38` | Sidebar / panels / raised |
| `--accent` | `#8B5CF6` (violet) | Brand, Deck A, primary actions |
| `--accent-2` | `#22C7E8` (cyan) | Deck B, secondary highlights |
| `--success / --warning / --danger` | `#36B37E` / `#E5A93D` / `#E45B65` | Status |
| Deck C / D | `#F59E0B` / `#36B37E` | Extra decks |

## Type & space

System font stack; base 16px scaled by `--font-scale` (0.8–1.4). `mono` for all numeric readouts
(time, BPM, dB). Density token switches compact/comfortable paddings.

## Components

`.panel` (raised surface, radius, border), `.btn` / `.btn-primary` / `.btn-danger`,
`.input`, `.badge` + status variants (`badge-implemented`, `badge-progress`, `badge-planned`,
`badge-deferred`), `.toast`, deck color coding on borders/playheads.

## Accessibility

- Visible focus rings on all interactive elements.
- `reduced-motion` body class disables animations; `high-contrast` boosts borders/text contrast.
- Every control has an aria-label; command palette and toasts are keyboard/AT friendly.
- Color never carries status alone — badges always include text.

## Honesty in UI

Capability badges (IMPLEMENTED/PARTIAL/DESIGNED/DEFERRED) appear on screens themselves. Planned
features are labeled "planned/designed", never rendered as working controls.
