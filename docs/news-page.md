# Article page (`/news/[slug]`)

Ported from the "/news/[slug] · Article" artboard (Phase 7). **Every article click on the site goes here.** Layout: breadcrumbs (Home › News › category › title), `ArticleHeader`, share bar, prose, sources, author box; sidebar with ranked list, "At a glance" and the daily-why signup; "Related stories" grid.

One route, two kinds of slug (`src/app/news/[slug]/page.tsx` picks the view):
| Slug | Source | View |
|---|---|---|
| `northern-lights`, `los-angeles-storms-flash-floods` … | Editorial stories: `src/content/stories.ts` or the news API `NEWS_API_URL` | `StoryView.tsx` (full body, facts, why-it-is-trending, related-searches ticker) |
| `{kebab-title}-{24-hex id}` | Collector API `GET /api/v1/news/{id}` (`TRENDS_BACKEND_URL` + `TRENDS_BACKEND_API_KEY`) | `ApiArticleView.tsx` (headline, description, short excerpt, "Read the full story at {publisher}", source + copyright note) |

Helpers in `src/lib/news-link.ts` (`articleHref`, `articleIdFromSlug`) build and parse API slugs. Home "Latest news" cards already use them. Old section URLs (`/science/x`) 301 to `/news/x` (`next.config.ts`).

## Editorial API contract (optional)
`GET {NEWS_API_URL}/articles/{slug}` → `StoryContent` (404/410 when unpublished or draft: the page 404s and never falls back to the seed); `GET {NEWS_API_URL}/articles?limit=100` → `StoryContent[]` for static params, sitemap, "most read" and related. Optional `NEWS_API_KEY` bearer. Unset → seed. Publishing a change: `POST /api/revalidate` refreshes tags `home`, `stories`, `news-api`, `trends`.

## SEO (all dynamic)
- Editorial: `<title>` = `seoTitle` (≤ 52 chars + site name), description from summary + dek, canonical `/news/{slug}`, `og:type=article` with published/modified times, section, tags; JSON-LD `NewsArticle` (editor `Person`, author `Organization` → `/about`, publisher logo, citations) + `BreadcrumbList`; keywords include live related searches (`TRENDS_API_URL`, see below).
- API articles: title/description from the stored metadata; JSON-LD `NewsArticle` with `isBasedOn` = the original URL. **Indexed only when `fetch_status = ok` and there is a description/excerpt**; thin or failed articles are `noindex, follow`.
- Editorial slugs are in `/sitemap.xml`; API articles are not (they are third-party reports).

## Related trending keywords (editorial stories)
`getRelatedKeywords()` (`src/lib/trends.ts`) calls `TRENDS_API_URL` (`{q}` = topic, optional `TRENDS_API_KEY`), accepts `string[]`, `{keywords|queries|related|items}` or SerpApi `related_queries`, cached 15 min, falls back to the story's seed. Also served at `GET /api/trends/related?slug=` (editorial slugs).

## Trend headlines also open here (2026-12-02)
Every headline from the live Google Trends feed (country sections, lead, left/right columns, "most read", news by country) links to `/news/{title}-{sha1(url)[:24]}` (`trendNewsId()` in `lib/country-trends.ts`), never to the publisher. `TrendArticleView.tsx` renders it from the cached feed: headline, trend context, other coverage of the same trend (internal links), and one clearly labelled "Read the full story at {publisher}" button plus the source credit. These pages are `noindex` (headline only). Slug resolution order: editorial story → redirect → collector article → trend headline.

## Known limits
- Trend headlines stay open after they leave the live feed: `lib/trend-archive.ts` sends every linked headline to the API (`POST /api/v1/headlines`, MongoDB `headline_articles`, kept forever, key scope `news:discover`), so `/news/…-{id}` opens at any later date. It also keeps them for 30 days (max 15,000) in `.data/trend-archive.json` (`TREND_ARCHIVE_FILE` overrides). Such pages say "Trended" instead of "Trending". The file is local to one server; the database copy is shared, but trend listings (world ranking, year in search) read only the file. `deploy.sh` uploads the build machine's archive as `trend-archive.build.json`, because prerendered pages link to headlines only that machine has seen. Ids in neither the file nor the database show `app/not-found.tsx` (search + latest headlines).
- Breadcrumb targets `/news` and `/category/{slug}` are not built yet.
- Unknown slugs show the 404 UI with HTTP 200 (Partial Prerender); they are `noindex`. The spec's `410 Gone` for unpublished articles is not possible with `notFound()`.
- Images are placeholders; API articles carry no image yet.

## Phase 7 additions (2026-12-02)
- `StoryContent` gained optional fields: `categoryName`, `categorySlug`, `country`, `language`, `breaking`, `tags`, `faqs`, `image`, `reportingNotes`; `Block` gained `{ type: "html" }` (sanitised again at render by `lib/sanitize.ts`); `Section` gained politics/technology/entertainment/health/crime/disaster/other.
- With `NEWS_API_URL=<api>/api/public/v1/editorial` the page renders published, reviewed articles from the publishing API. An empty `why.summary` skips the "Why it is trending" block. FAQs render as a section and as `FAQPage` JSON-LD; `reportingNotes` render under the article; breadcrumbs use the real category. See [public-site.md](./public-site.md).
- A slug that was renamed after publishing 308-redirects to the new URL (`getRedirect`). `/news` and `/category/{slug}` now exist.

## `/news` index (2026-12-02)
Follows the P7 "/news" artboard: topbar, masthead, trending ticker, breadcrumb, "Latest news" statement, category chips (`.tl-chips` → `/category/{slug}`), row cards with excerpt, "Page N of M · T stories" + pager (`?page=n`, self-canonical per page), sidebar with "Most read" and the daily signup. Data: `getNewsList()` (`src/lib/news-list.ts`): published stories from the public API first; while there are none it lists the live trend headlines (each opens its own `/news/{slug}` page) and the page is `noindex`.

## `/trending` (2026-12-02)
Follows the P7 "/trending" artboard: `PageChrome` (top bar, masthead, **main nav with "Trending" highlighted**, ticker, footer), "Trending worldwide" statement, one card per tracked country (flag, updated time, top 3 searches with volume and the lead headline → its own `/news/{slug}` page, "All trends in {country}" → `/trending/{code}`), and "Related trending searches" chips (→ `/search?q=`). Data: live Google Trends via `getCountryTrends()`. The nav item links to `/trending` from every page (`NavBar` turns each label into `/{label}`). `PageChrome` (`src/components/public/PageChrome.tsx`) is the reusable full chrome for other P7 pages.

## Why-it-is-trending copy (trend articles)

`TrendArticleView` calls `getWhyTrending` (`src/lib/why-trending.ts`), which sends the trend and headline data to Claude with the site news-desk prompt and renders the JSON reply (summary, why, key points, people, coverage angles, what to watch, FAQ). It needs `ANTHROPIC_API_KEY` (server only; `WHY_TRENDING_MODEL` optional). With no key, or on any failure, the page falls back to the template sentence in `content/public.ts`. Results are cached per story (tag `why-{id}`). Only the headline, source, region, volume and duration are sent; no publisher snippets or related searches are available yet, so the model is told to write less when data is thin.

## Year in Search (/year-in-search)

`src/app/year-in-search/page.tsx` + `src/lib/year-in-search.ts`: the biggest 2026 search spikes (worldwide top 20, top 5 per country) from the live country feed plus the trend archive, each term counted once per country at its highest volume. The archive keeps ~30 days (`KEEP_MS` in `lib/trend-archive.ts`), so the page states the real start date instead of claiming a full year; raise `KEEP_MS` (and `MAX_ITEMS`) to widen it. Not in the main nav yet. Change `YEAR` in the lib for next year.

## Article view counts

`components/public/ViewCount.tsx` (client) sits above the share bar on every article view (editorial story, API article, trend article). The first visit per browser session POSTs the site's `/api/views/{id}`, later visits GET it; crawlers are not counted. The route calls the collector API (`ai_whytrends_api`, module `app/modules/views`): `GET/POST /api/v1/views/{key}` and `GET /api/v1/views?keys=a,b` (up to 50), stored in the `article_views` Mongo collection (`_id` = key, `views`, `first_view_at`, `last_view_at`; atomic `$inc`). Key: story slug, or the article id for API/trend articles. Needs `TRENDS_BACKEND_API_KEY` with the `news:read` scope (the API does not rate-limit it per key, since every visit goes through the site's one key); without the API a count reads 0 and nothing is recorded. Client code: `lib/view-counts.ts`.
