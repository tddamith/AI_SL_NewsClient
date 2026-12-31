# Public news site (Phase 7)

Routes: `/` · `/trending` · `/trending/worldwide` · `/trending/[country]` · `/news` · `/news/[slug]` · `/category/[slug]` · `/country/[country]` · `/search` · `/feed.xml` · `/news-sitemap.xml` · `/sitemap.xml` · `/robots.txt`.

## Data flow
```
FastAPI  seo_articles (working copy, never public)  ──publish──►  live snapshot  ──►  /api/public/v1/*   (no key, read-only, per-IP rate limit)
                                                                                      │            └─ /editorial/*  (StoryContent shape, used by /news/[slug])
Next.js server  src/lib/public-api.ts ("use cache", tag public-api)  ──►  pages, sitemap, feeds       ▲
FastAPI publish / update / unpublish ──► POST /api/revalidate {slugs}  (REVALIDATE_SECRET) ───────────┘   + 1–5 min time-based revalidation as a fallback
```
**Only the published snapshot is ever served.** Drafts, pending, rejected, unpublished and *scheduled* articles, and unpublished edits of a live article, cannot appear anywhere: pages, lists, search, sitemaps, RSS, JSON-LD.

## Environment
| Var | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | **set to the real domain**: canonicals, Open Graph, sitemaps, RSS and JSON-LD all derive from it |
| `PUBLIC_API_URL` | FastAPI base for `/api/public/v1` (falls back to `TRENDS_BACKEND_URL`) |
| `NEWS_API_URL` | `<api>/api/public/v1/editorial`: published articles in the `StoryContent` shape for `/news/[slug]` |
| `REVALIDATE_SECRET` | same value as `WEB_REVALIDATE_SECRET` in the API |
| `IMAGE_HOSTS` | https hosts allowed for featured images (same list as `FEATURED_IMAGE_HOSTS` in the API) |

## Pages
| Route | Notes |
|---|---|
| `/news` | all stories, 12 per page, `?page=`; page 1 canonical has no query; beyond the last page → 404 |
| `/category/[slug]`, `/country/[country]` | fixed lists (`content/public.ts`) so they prerender even if the API is down at build; empty category/country pages are `noindex` |
| `/trending`, `/trending/[country]` | from the collector's trends. Figures stay **per country**; the cross-country list says it is not a global ranking; traffic is the source's lower-bound bucket |
| `/trending/worldwide` | one list across the tracked countries (`lib/worldwide-trends.ts`: live feed + archived headlines, ranked by the largest single-country volume; never summed). Category/time filters and pages are client state (`components/public/WorldRanking.tsx`). The artboard's rise % and sparklines are left out: the feed has no history to draw them from. "Past 7 days" only reaches as far back as the headline archive |
| `/trending/worldwide/[topic]` | one trending search: where it is trending and its stories (`lib/world-topic.ts`: web feed, headline archive and the collector), above the worldwide ranking. Every trending-search term, ticker item and related chip links here (`lib/topic-link.ts`), never to Google. `noindex`; an unknown term says there are no stories yet and offers a search |
| `/search?q=` | dynamic, **noindex**, canonical `/search`, disallowed in robots.txt |
| `/news/[slug]` | existing article view ([news-page.md](./news-page.md)); a renamed slug 308-redirects to the new URL |

## SEO implemented
`generateMetadata` on every route · self-referencing canonicals · Open Graph + Twitter/X · `rel=prev/next` via `metadata.pagination` and "(page N)" titles · `NewsArticle` JSON-LD (author, publisher, dates, image, `citation` = source URLs) · `BreadcrumbList` · `FAQPage` (only when the article has FAQs) · `CollectionPage`/`ItemList` on lists · `sitemap.xml` (home, lists with content, every published article with real `lastModified`) · **Google News sitemap** `/news-sitemap.xml` (articles published in the last 48 h only) · RSS 2.0 `/feed.xml` (+ `<link rel="alternate">` in the layout) · `robots.txt` lists both sitemaps.

## Performance
Static / Partial Prerender where possible; list data is cached (`"use cache"`, 1–5 min, tag `public-api`) and refreshed immediately by the publish webhook; images go through `next/image` (lazy below the fold) from allow-listed hosts; reading `?page=` / `?q=` sits behind `<Suspense>`.

## Home (`/`)
Our published stories take the top-story and Latest-news slots; a **Breaking news** band appears for stories flagged breaking in the last 12 h; Popular categories link to `/category/…`. Everything else (worldwide trending, country news, related searches) is as in [home-page.md](./home-page.md) and falls back on its own.

## Not done / limits
- Unknown or unpublished article slugs render the 404 UI with HTTP 200 (Partial Prerender), `noindex`; a true 404/410 status is not possible with `notFound()` here.
- Featured images: the API stores an https URL from an allow-listed host; there is no image generation or upload yet (the image brief is for a person/tool to fulfil).
- Pages that need `?page=` / `?q=` are rendered per request (data is cached); they are not statically prerendered.
- The public API rate limit is per client IP as seen by FastAPI; behind a proxy configure it to forward the real IP.

## Renamed slugs and removed articles (known limits)
- Renaming a **published** article's slug keeps a redirect (`slug_history` in the API → `getRedirect` → `permanentRedirect`). Browsers always land on the new URL. What a crawler receives (a real 308, or a 200 carrying the redirect) depends on how Next streams the response, so it is **not guaranteed**; avoid renaming live articles (the editor warns). A proxy-level lookup would make it deterministic if this matters.
- Unknown / draft / unpublished slugs: browsers get HTTP **404**; crawlers get 200 with `noindex` and no content (Partial Prerender). Publish and unpublish refresh the cache with `{ expire: 0 }`: measured in a local run, a new story appeared on the home page, `/news`, the category page and the country page within ~3 s, and an unpublished story vanished from all of them in under 1 s.
- Do not run `next build` into the same `.next` as a running dev/prod server: it rewrites the artifacts the server reads.
