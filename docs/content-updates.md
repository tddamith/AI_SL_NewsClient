# Content & Dynamic Updates

Goal: the page stays fresh **without redeploys** and without editing JSX.

## Data flow
```
HOME_FEED_URL (JSON)  ──┐
                        ├─► getHomeContent()  ("use cache", 5-min refresh, tag "home")
src/content/home.ts  ───┘     (seed fallback)         │
                                                      ▼
                                     src/app/page.tsx → components
```
`getHomeContent()` (`src/lib/home.ts`) returns `HomeContent` plus `editionDate` and `updatedLabel` (formatted from `updatedAt`) (computed inside the cache, because Cache Components forbids bare `new Date()` in a render).

## Refresh timing
`cacheLife({ stale: 60, revalidate: 300, expire: 3600 })`: pages are served instantly from cache and rebuilt in the background at most every 5 minutes; hard-expire after 1 hour. Change those numbers in `src/lib/home.ts` to tune. Build output shows `/ → Revalidate 5m`.

## Three ways to update content
1. **Edit the seed** (`src/content/home.ts`): best for local dev/first launch. Bump `updatedAt`.
2. **Point at a live feed:** set `HOME_FEED_URL` to an endpoint returning JSON that matches `HomeContent`. The page picks it up within 5 minutes. If the feed fails the seed is used, so the page never breaks.
3. **Push immediately:** `curl -X POST https://your-domain.example/api/revalidate -H "x-revalidate-secret: $REVALIDATE_SECRET"` (call from your CMS webhook/cron). Requires env `REVALIDATE_SECRET`.

## Environment variables
| Var | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | canonical/sitemap/OG base |
| `HOME_FEED_URL` | optional live JSON feed |
| `NEWS_API_URL` / `NEWS_API_KEY` | optional editorial article API, see news-page.md |
| `TRENDS_API_URL` / `TRENDS_API_KEY` | related trending keywords (`{q}` = topic), see news-page.md |
| `REVALIDATE_SECRET` | enables `/api/revalidate` (401 if unset/wrong) |
| `TRENDS_BACKEND_URL` / `TRENDS_BACKEND_API_KEY` / `ENABLE_DASHBOARD` | internal `/dashboard`, see dashboard.md |

## Content rules (for humans and AI)
- Shape = `HomeContent` in `src/content/home.ts`. Add fields to the type first, then the seed, then the UI.
- Keep text SEO-friendly: topic in the headline, `searches` volume in `date`, one factual sentence in `excerpt`.
- Numbers are labelled with their source; mark placeholders "(sample figure)".
- Relative phrases ("4 minutes ago") must be computed, not stored. Store absolute dates/ISO timestamps.
- Never put secrets in `NEXT_PUBLIC_*`.
- Validate feed data before trusting it when you move to a real CMS (add a zod schema in `src/lib/home.ts`).

## Adding another dynamic page
Copy the pattern: typed content → `async function getX()` with `"use cache"` + `cacheLife` + `cacheTag("x")` → add its tag to `/api/revalidate` → add URL to the sitemap. Any part that must be per-request (cookies, search params) goes in a `<Suspense>` boundary.

## Known TODOs
- `SubscribeForm` is UI-only: add a Server Action posting to your email provider.
- Story pages exist (`news-page.md`); section index routes (`/science`, `/sport`…) are not built yet.
