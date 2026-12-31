# Home Page (`/`)

Header = top bar + `Masthead` + `NavBar` (kept from the first build, shared by every page). Body = the **"the site · Home portal"** board of the design canvas. File: `src/app/page.tsx`. Data: `getHomeContent()` (`src/lib/home.ts`) → `HomeContent` (`src/content/home.ts`).

## Section order (top → bottom)
1. **Header**: top bar (edition date), `Masthead`, `NavBar` (`site.nav`, active "Home")
2. **Ticker** "Trending now" (the big visible statement heading and date line were removed; the page `h1` is visually hidden for SEO)
3. **Three-column portal** (`.tl-rails`):
   - **Left rail**: `SideNav` Trending searches · Sports (badges) · Topics
   - **Feed** (`main.tl-feed`, each an `article.tl-feed-block` starting with `FeedHead`): Top why (`HeroCard` + `HeadlineLinks`) → Live scores (`ScoreCard` grid) → NFL · Thanksgiving (`ArticleCard side` + `Fixtures`) → Money (`HeroCard` + links) → Sport talk (2 × `ArticleCard stack`) → Weather (`ArticleCard side`)
   - **Right rail**: `TrendingList` (top whys) · `StatCard` · `SubscribeForm` (`#subscribe`)
4. **SiteFooter**

## Rules
- The single `h1` is visually hidden (`sr-only`); feed block titles are `h2` (inside `FeedHead`).
- Every feed block = `FeedHead` (badge + title + sub + optional "All …" link) + content. Header data is a `FeedHeadData` object in the content file.
- Layout comes from classes (`tl-rails`, `tl-feed`, `tl-feed-block`, `tl-score-grid`, `tl-grid-2`); the rails stack on tablet/phone.
- Seasonal blocks (e.g. "NFL · Thanksgiving") are data: change the content key/head text, keep the layout.
- The older **Editorial** layout (3-column lead story, 5-up grids) is not in the code; the canvas still has it if you want to bring it back.

## How to update
- **Change copy / stories / numbers** → `docs/content-updates.md` (don’t edit JSX).
- **Add a feed block** → add a typed key to `HomeContent` (`head: FeedHeadData` + content), seed it, render an `<article className="tl-feed-block">` with `FeedHead`, add it to this list.
- **Reorder** → move the `<article>` blocks; keep headings in order (h1 → h2).
- The CSS handles tablet/phone responsively (canvas "Home · phone" board is the reference).

- **Top why** is live: `getTopTrending()` (`src/lib/top-trending.ts`) takes the most-searched trend across all countries (with news) as the lead, its other stories plus the next trends' top stories as headline links (max 5). Falls back to `topWhy` in `src/content/home.ts` when the feed is empty. Cached 10 min, tags `country-trends` and `top-trending`.

## Country trends (2026-12-02)
Between "Top why" and "Live scores" the feed renders one `CountryTrends` block per country in `src/content/countries.ts` (Sri Lanka, India, United States, United Kingdom, Australia, Canada). Data: `getCountryTrends()` (`src/lib/country-trends.ts`) reads `https://trends.google.com/trending/rss?geo=XX`, cached 10 min, tag `country-trends` (also cleared by `/api/revalidate`). A failed country shows an empty state. To add a country, add a line to `countries.ts`.

## Phase 7 home (API-driven)
`/` follows the "Phase 7 · Homepage" artboard: top stories (lead + 2 stacked + 4 compact), Trending on social (platform tabs + most-shared cards, hidden when no feed answers), Latest news + Most read + subscribe, News by country, Popular categories, Related trending searches.
- Data: `src/lib/home-feed.ts` (`getHomeFeed`, cached 5 min, tags `home-feed` and `country-trends`). Client: `src/lib/backend.ts` (server only, `x-api-key`).
- Collector API (`TRENDS_BACKEND_URL`, `TRENDS_BACKEND_API_KEY` with `trends:read news:read`): `trends/worldwide/top10` → ticker and meta description (the "Trending worldwide" section was removed 2026-12-09; the ranking lives at `/trending/worldwide`); `news` → Latest news; `trends/statistics` + `trends?category=` → Popular categories; active topic count → masthead.
- Fallback (no key or API down): the public Google Trends feed fills every block except Popular categories, which is hidden. Each block falls back on its own.
- The artboard's "Breaking" strip is not built: no source provides breaking news yet. Previous home is saved outside the repo only.
- 2026-12-02: home rebuilt to the Phase 7 homepage artboard, API-driven (home-feed.ts, backend.ts).

## Updated P7 home (2026-12-02)
- **Breaking banner** under the ticker: `HomeContent.breaking` (`{title, href, updatedAt}`), editor-set via the seed or `HOME_FEED_URL`; "Updated X ago" is computed in `getHomeContent()`; hidden once it is older than 24 hours. Style: `.tl-breaking`.
- **Country trend blocks** (`CountryTrends`, live Google Trends) now sit in the left column above "Latest news", only for countries with data.
- Section links added per the artboard: "All trends" `/trending`, "All news" and "More latest news" `/news`, "All countries" `/country`, "More from {country}" `/country/{code}`, category tiles `/category/{slug}`. **These routes are not built yet** (404 until they are).

## /tech (Phase 7 · Tech, explained)
`src/app/tech/page.tsx`, data from `src/lib/category-feed.ts` (`getCategoryFeed("technology")`, cached 5 min): the backend's `technology` trends (`trends?category=`), then each top trend's news (`trends/{id}`). Reusable for other sections by passing the backend category (`sports`, `business`...).
Not built (no API data yet, sample content in the artboard): topic filter tabs, "Coming up", "How to", "Is it down?", Tech topics list. The category is inferred by the backend and can be noisy (e.g. sports names tagged technology).

## /entertainment (Phase 7)
`src/app/entertainment/page.tsx`, data from `getCategoryFeed("entertainment")` (`featured` = the two biggest trends with their stories, plus latest news and most read). Not built (editorial or sample content in the artboard, no API): "Remembering…" tribute band, "What to watch" tabs, "Top songs this week", topic list. Nav "Entertainment" now links to `/entertainment`.

Images: the collector now saves each trend's picture (`image` on `GET /api/v1/trends` and `/trends/{id}`; Google's `ht:picture`, https only). `getCategoryFeed` uses it first and falls back to matching Google's live feed. Older topics get an image the next time Google lists them.

## /weather (Phase 7)
`src/app/weather/page.tsx`. Forecast, hourly, 7-day and air quality: Open-Meteo (free, no key), `src/lib/weather.ts`, cached 15 min, six Sri Lankan cities as in the design. City picker + panels: `Weather.tsx` (client, shared context). Trending in weather and Latest weather news: `getCategoryFeed("", words)` – the backend has no weather category, so it searches trends for rain, storm, weather, flood, cyclone, heatwave, snow, forecast.
Not built: the amber "Advisory" banner (no alert source; official alerts need a provider) and the editorial explainers. Nav "Weather" links to `/weather`.

## /science (Phase 7)
`src/app/science/page.tsx`, data from `getCategoryFeed("science")` (lead + 4 compact, Trending in science, Latest science news, Most read). "Quick answers" are evergreen copy in `src/content/science.ts` (native `<details>`, also emitted as FAQPage JSON-LD). Not built: "Sky tonight" (needs an astronomy source) and "Explainers worth saving" (editorial). Nav "Science" links to `/science`. The backend's category is inferred and noisy (weather and gaming terms appear).

## /category/[slug] · Common template (Phase 7)
`src/app/category/[slug]/page.tsx`, inside `PageChrome`. One layout for every category in `content/public.ts`: header, "Why is X trending?" hero + Trending in {category} (collector, `getCategoryFeed`), Top stories and Latest (published articles from the public API, paginated; collector news when there are none yet), Most read, Popular tags (from article tags), More categories, subscribe. Weather uses search words (no collector category). Listing, metadata and `noindex`-when-empty logic from the earlier version are kept; the earlier page is saved only outside the repo. Not built: topic sub-tabs, Follow, RSS, Sort (no data or route behind them).

## Site banners (every public page)

`components/public/SiteBanners.tsx` renders the site Rewind banner (links to /year-in-search; hidden until there is year data) and the Breaking strip (newest editor-flagged story from the last 12 h, else the home feed banner, hidden after 24 h) right under the nav. Every page that renders `<NavBar>` also renders `<SiteBanners />` (home puts it under the ticker). Styles: `.tl-rewind*`, `.tl-breaking` in `styles/components.css`.

## /2026 Rewind page

`src/app/2026/page.tsx` (design: P7Year2026) reads `lib/year-rewind.ts`: collector API `GET /api/v1/trends?active_only=false&sort=approx_traffic` (overall + one call per category, filtered to topics first seen in the year, one row per keyword). Shows the #1 tile per category and a top 10 per category (anchor links, no client JS). Empty/noindex when the API is down. The design's hand-written "four stories", "internet being weird" and per-country blocks need editorial copy and are not built. `/year-in-search` redirects here; the `SiteBanners` Rewind banner links here.
