# Trends dashboard (`/dashboard`)

Internal page that shows what the **collection engine** (`ai_whytrends_api`) has gathered from Google Trends "Trending Now" RSS, GDELT and any extra RSS feeds. Not part of the public site: `noindex`, disallowed in `robots.txt`, not in the sitemap.

## Files
| Concern | File |
|---|---|
| Page shell (h1, metadata, access gate) | `src/app/dashboard/page.tsx` |
| Interactive UI (client) | `src/components/trendline/TrendsDashboard.tsx` |
| Chart (pure SVG, no deps) | `src/components/trendline/HistoryChart.tsx` |
| Copy, labels, honesty notes | `src/content/dashboard.ts` |
| API response types | `src/lib/dashboard-types.ts` |
| Server proxy to the backend | `src/app/api/dashboard/[...path]/route.ts` |
| Access gate | `src/lib/dashboard-access.ts` |
| Styles (`tl-dash-*`) | end of `src/styles/components.css` |

## Data flow
```
browser ──► /api/dashboard/trends/…  (Next route handler, adds x-api-key)  ──► ai_whytrends_api /api/v1/trends/…
```
The backend API key lives only in server env. The proxy is an **allow-list**, not a pass-through: exact GET paths (`trends`, `worldwide/top10`, `countries`, `statistics`, `collect/status`, `history/{id}`, `{id}`), exact query keys, and `POST trends/collect` (same-origin only, body ≤ 2 KB). Anything else is 404.

## Related screens
News discovery and research reports: [research.md](./research.md).

## Features
Top 10 across tracked countries · stats tiles · per-country list with **country / category filters, search, sort, pagination (20/page)** · first seen / last seen · related-news count · approximate searches · **history chart** + growth in a side panel · **Collect now** button · collection status (per-source health, errors) polled every 5 s. When a run finishes, every list refetches.

## Honesty rules (do not remove the notes in `src/content/dashboard.ts`)
- "Approximate searches" are **lower-bound buckets** from the source ("2,000+"), not exact search volume. Always per country.
- The country is where something trends, **not where the event happened**.
- The Top 10 is an **unofficial cross-country view** (ranked by number of tracked countries). It is not an official global Google ranking, and **no worldwide volume is shown or summed**.
- GDELT topics are derived headline phrases with an article count, not search traffic.
- Categories are keyword guesses (`inferred`) unless the feed gives one.
- Growth shows only with enough observations (backend `MIN_OBSERVATIONS_FOR_GROWTH`, default 3); otherwise "Not enough history".

## Environment (`.env.local`, see `.env.example`)
| Var | Purpose |
|---|---|
| `TRENDS_BACKEND_URL` | collector API base, default `http://localhost:8000` |
| `TRENDS_BACKEND_API_KEY` | key with scopes `trends:read` and `trends:collect` (`python -m scripts.create_key dashboard trends:read trends:collect`) |
| `ENABLE_DASHBOARD` | production only. Must be set **at build time and at runtime** (the page is prerendered, the proxy reads it per request) |

## Security
- Everything under `/dashboard` and `/api/dashboard` requires admin sign-in ([admin-auth.md](./admin-auth.md)).
- Production: 404 unless `ENABLE_DASHBOARD` is set, and closed until sign-in is configured. Development: open while sign-in is not configured.

## How to update
1. New backend field → add it to `dashboard-types.ts`, then the UI.
2. New text → `src/content/dashboard.ts`, never inline in JSX.
3. New proxied endpoint → add the exact path regex in the route file (and any new query key to `QUERY_KEYS`).
4. `npm run lint && npm run build`.
