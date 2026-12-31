# Design Tokens

**Generated, never hand-edited.** `tokens/tokens.json` (a copy of the design system's `project/tokens.json`) → `npm run tokens` (`scripts/build-tokens.ts`) → `src/styles/tokens.css`.

- Canonical variables are prefixed: `--tl-paper`, `--tl-brand`, `--tl-space-5`, `--tl-text-headline-size` (also `-line`, `-weight`, `-tracking`, `-font`), `--tl-font-display`.
- Unprefixed aliases (`--paper`, `--space-5`…) exist only so the ported component CSS (`components.css`) keeps working. New code uses `--tl-*`.
- Light is `:root`. Dark follows the OS (`prefers-color-scheme`) and can be forced with `<html class="dark">`; `<html class="light">` forces light. `.light` / `.dark` also work on any element (used by the gallery).
- Components never contain raw values.

## Color
| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | #ffffff | #12131f | page background |
| `--paper-raised` | #dceff6 | #22243b | sidebar widgets, newsletter (never behind stories) |
| `--surface` | #ffffff | #1b1c2e | cards on raised paper |
| `--ink` | #1a1b31 | #f7f8f3 | headlines & body (never #000) |
| `--ink-muted` | #4a4d66 | #b3b6c8 | excerpts, dates, meta |
| `--rule` / `--rule-soft` | ink / #e2e5e3 | ink / #2e3049 | pill outlines / hairlines |
| `--brand` | #006e5b | #006e5b | logo, primary buttons, stat card |
| `--brand-ink` | #006e5b | #c8f169 | brand text/links on paper |
| `--on-brand` | #fff | #fff | text on brand |
| `--trend` | #c8f169 | #2c3d12 | trending ticker, highlights |
| `--sport` / `--sport-ink` | #7aff7e / #006e5b | #0f3a2c / #7aff7e | sport bands, labels |
| `--fresh` | #829eff | #272d5c | evergreen promos; text on it = ink only; once per screen |
| `--live` | #b02a38 | #ff6b78 | live dot and "LIVE" text only |
| `--inverse` / `--on-inverse` | #1a1b31 / #f7f8f3 | #262845 / #f7f8f3 | dark cards, active nav pill |
| `--focus` | #006e5b | #c8f169 | 2px focus ring, 3px offset |
| `--media` / `--media-dot` | #d5dedb / #b4c6c1 | #2c2e48 / #3a3c58 | image placeholder |

Contrast: `ink-muted` ≥ 6:1 on paper/trend/sport. On `fresh` use `ink` only. Pair `brand` with `on-brand`.

## Typography
Fonts load via `next/font` in `src/app/layout.tsx` (Geist, Newsreader) and map to `--font-sans`, `--font-display`, `--font-serif`.

| Style | Size/line | Weight | Font | Use |
|---|---|---|---|---|
| display-xl | 64/66 | 600 | display | masthead tagline, big stats (40px <640px) |
| display-lg | 44/48 | 600 | display | article headline |
| headline | 34/38 | 600 | display | lead story |
| display-md | 22/27 | 600 | display | card headlines |
| display-sm | 17/22 | 600 | display | compact cards, 5-up grids |
| body-lg | 19/29 | 400 | sans | hero excerpt, dek |
| body / body-sm | 18/30, 16/24 | 400 | sans | prose, card excerpts |
| label | 12/14, +0.1em | 600 | sans | kickers, buttons (uppercase) |
| meta | 13/18 | 400 | sans | dates, captions |
| serif emphasis | `.tl-em` | 400 | serif | the human words inside a headline |

## Spacing, radius, stroke, breakpoints
- Space: `--space-1…8` = 4, 8, 12, 16, 24, 32, 48, 80px. Container `--container-max` 1280px; prose `--measure` 680px.
- Radius: **square by default** (`0`). `--radius-sm` 2px for buttons/inputs/chips. `--radius-pill` only for badges, rank discs, live dot, avatars.
- Stroke: hairline 1px (outlines, dividers), rule 2px (focus ring).
- Breakpoints: 640px (phone, 1 col), 900px (tablet, 2 col), 1200px (full 3-col front page).

## How to update
1. Replace `tokens/tokens.json` with the new design-system file, run `npm run tokens`, commit both.
2. If you add a token, add its row above with a one-line usage and the contrast pairing.
3. Check both themes and ≥4.5:1 text contrast (3:1 for ≥24px).
4. Never add a raw hex to a component or `components.css`; reference a variable.
5. Global rules live in `src/app/globals.css`: no shadows, 2px focus ring (3px offset), 44px touch targets on controls, motion off under `prefers-reduced-motion`.
