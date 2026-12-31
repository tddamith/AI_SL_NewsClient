# News discovery & research (`/dashboard/news`, `/dashboard/research`)

Internal screens over the **Phase 3** backend (`ai_whytrends_api`: `/api/v1/news/*`, `/api/v1/research/*`). Same access rules as the trends dashboard (see [dashboard.md](./dashboard.md)): `noindex`, 404 in production unless `ENABLE_DASHBOARD`, **admin sign-in required** ([admin-auth.md](./admin-auth.md)).

## Screens
| Route | Component | What it does |
|---|---|---|
| `/dashboard/news` | `NewsDiscovery` | choose a collected trend -> **Discover articles** (fetch, extract, GDELT, group, dedupe) -> **Research this trend**; previous reports; **extraction preview** for any URL (nothing stored) |
| `/dashboard/news/article?id=` | `ArticleDetail` | one source: metadata, retrieval status, flags, short excerpt, reliability signals |
| `/dashboard/research?id=` | `ResearchReport` | event, **event location** (grounded evidence), AI summary, **verified facts**, single-source facts, **conflicting information**, entities, **related articles** (with why each was used or excluded), process steps; polls while running; Retry |

Pages are static shells; the client components read `?id=` / `?trend=` with `useSearchParams` inside `<Suspense>` (dynamic `[id]` segments would need `generateStaticParams` under Cache Components, and the data is runtime-only).

## Files
`src/content/research.ts` (all copy) · `src/lib/research-types.ts` · `src/lib/use-api.ts` (shared `useApi`/`useTick`/`qs`) · `src/components/trendline/{NewsDiscovery,ArticleDetail,ResearchReport,research-ui}.tsx` · styles `.tl-rs-*` at the end of `components.css`.

## Proxy allow-list (`src/app/api/dashboard/[...path]/route.ts`)
GET `news`, `news/{id}`, `research`, `research/{id}` · POST `news/discover`, `news/extract`, `research/{trend_id}`, `research/{id}/retry`.
**`research/{id}/review` is deliberately not proxied.** Approving sensitive reports is a human decision made with a separate API key (`research:review`); the dashboard key must not have that scope.
Dashboard key scopes: `trends:read trends:collect news:read news:discover news:extract research:read research:run`.

## Rules the UI must keep showing
- **Sensitive / high-impact** reports are `needs_review`: red banner with the reasons, "do not publish until an editor has approved".
- **AI-generated** text is labelled with the model and a disclaimer; verified facts show the verbatim quote, publisher, date and a link, plus an internal link to the source page.
- Facts without a supporting quote are **removed** (count shown), not softened.
- **Trend country is not the event location.** Both are shown, with the explanation.
- Paywalled, robots-blocked and AI-restricted articles are listed with the reason and **never** shown as text. Only metadata + a short excerpt are stored (copyright).
- Reliability is a transparency heuristic, not a fact-check; the signals are listed.
- Status pills: article retrieval statuses and report statuses share keys (`failed`), so `StatusPill` needs `kind="report"` for reports.

## How to update
New backend field -> `research-types.ts` -> UI. New text -> `content/research.ts`. New proxied path -> allow-list regex. `npm run lint && npm run build`.
