# Components

Code: `src/components/trendline/*.tsx` (barrel `index.ts`). Styles: `src/styles/components.css`, namespaced `tl-*`. All are Server Components except `SubscribeForm`.

| Component | Props (key ones) | Use |
|---|---|---|
| `Logo` | `name`, `size`, `markOnly`, `layout: horizontal\|stacked`, `variant: primary\|reversed\|navy\|white`, `href` (`false` = no link) | wordmark + mark; header, footer |
| `Button` | `variant: solid\|outline\|light\|link`, `href`, `full`, `type`, `onClick`, `disabled` | `href` renders a `Link`, else `<button>`. `link` adds arrow |
| `Kicker` | `tone` | uppercase category label (`trend`, `sport`, `live`…) |
| `Media` | `src`, `alt`, `ratio`, `label`, `color` | image well; placeholder if no `src`; uses `next/image` |
| `Masthead` | `name`, `date`, `edition`, `updated`, `places`, `stat`, `aside`, `href` | logo block + edition/stat; phone icon buttons |
| `NavBar` | `items`, `active` | section nav (`aria-current` on active) |
| `Ticker` | `items: TickerItem[]`, `tone: trend\|sport`, `animate` | "Trending now" / live score band |
| `HeroCard` | story props, `author`, `layout: stack\|split\|center` | lead story |
| `ArticleCard` | story props, `variant: side\|stack\|row\|compact` | all story cards |
| `TrendingList` | `items`, `highlight`, `title`, `ranked` | ranked 01–05 list, or image rows when not ranked |
| `Fixtures` | `events: FixtureEvent[]`, `zone`, `cta` | schedule / scores grid |
| `ScoreCard` | `league`, `status`, `minute`, `kickoff`, `home`, `away`, `leader`, `note` | live/final/upcoming score card (leader highlighted) |
| `FeedHead` | `title`, `sub`, `short`, `tone`, `cta`, `href` | feed block header: badge, title, sub, "All …" link |
| `HeadlineLinks` | `items: ListItem[]` | headline + meta list under a hero |
| `SideNav` | `title`, `items`, `active`, `badges` | sidebar link list with optional round badges |
| `StatCard` | `kicker`, `value`, `suffix`, `label`, `source` | big-number card; always cite source |
| `SubscribeForm` | `id`, `title`, `text`, `cta` | **client**; email capture (currently UI-only) |
| `SiteFooter` | `name`, `links`, `note` | footer links + note |
| `PromoPanel` | `tone: brand\|inverse\|sport\|trend\|fresh`, `kicker`, `title`, `text`, `cta` | promo tile; `fresh` once per screen |
| `AdSlot` | `size`, `id`, `children` | reserves the named ad size; hidden under 900px except mobile sizes |
| `PullQuote` | `quote`/children, `cite` | serif pull quote |
| `ArticleHeader` | `kicker`, `trend`, `title`, `dek`, `author`, `date`, `updated`, `readTime`, `image`, `caption` | renders the page `h1` |
| `ArticleBody` | children | prose at 680px measure |
| `WhyBox` | `label`, `volume`, `summary`, `reasons`, `meta` | "why it's trending" box |
| `KeyFacts` | `title`, `items` | number/label grid |
| `ShareBar` | `label`, `items` | share buttons |
| `AuthorBox` | `name`, `role`, `bio`, `image`, `links` | author card |
| `SourceList` | `title`, `items`, `note` | sources + AI disclosure note; end of every drafted story |
| `Badge`, `Icon` | | internal helpers (`Icon`: menu, search, share, arrow) |

Props are **flat and match the design system exactly** (`types.ts` is copied from `index.d.ts`; never hand-edit, use `/design-sync`). Story-like props (`title`, `emphasis`, `after`, `kicker`, `tone`, `date`, `excerpt`, `cta`, `href`, `image`, `imageAlt`) render as `title <em>emphasis</em> after`. Pages spread content objects: `<HeroCard {...story} />`.

## Gallery (`/dev/components`)
Every component with sample data from `src/lib/mock/gallery.ts`, forced light and dark side by side (`.light` / `.dark` classes work on any element). Wide components stack their two panes so each keeps a desktop layout. Not indexed, disallowed in `robots.txt`, and a 404 in production unless `ENABLE_DEV_GALLERY` is set. **When you add or change a component, add or update its section here** (use `Pair`/`Section` from `src/app/dev/components/Gallery.tsx`; use a function child when ids must differ per pane).

## Local extensions (not in the design system)
- **Logo** `layout` and `variant` props and the `.tl-logo-*` CSS ("the site logo guidelines v1"; wordmark = 85% of mark, gap = 25%). `/design-sync` is told to preserve them. They still use two raw hexes (`#fff`, `#1a1b31`); prefer tokens if touched again.

- **Flag** (`Flag.tsx`, `.tl-flag` in `globals.css`): round SVG country flag from `country-flag-icons` (no emoji, per the brand book). Used in each `CountryTrends` header instead of a two-letter badge. Add a country by adding its ISO code to `src/content/countries.ts`; unknown codes fall back to the code text.

## Rules
- Props are plain data (strings/objects), so content stays in `src/content`. Images: `src` must be a `/public` path or a host listed in `next.config.ts` `images.remotePatterns`.
- Headings: components render `h2/h3` only. The page owns the single `h1`.
- Interactive = real `<a>`/`<button>`; icon-only buttons need `aria-label`; decorative SVG `aria-hidden`.
- Don’t restyle in JSX with inline hexes. Add a `tl-*` rule using tokens.
- All 29 design-system components are built (plus internal `Badge`, `Icon`). `Icon` names: menu, search, share, arrow.

## How to add a component
1. Check the table: all design-system components exist. New ones come from the design system via `/design-sync`.
2. Create `src/components/trendline/Name.tsx` (server by default), typed props, tokens/classes only.
3. Export from `index.ts`; add a table row here and a changelog line.
4. Use it in a page with data from `src/content`.
5. `npm run lint && npm run build`.

## Local extension: `CountryTrends`
Not in the design-system bundle (re-apply on sync). Props: `data: CountryTrendsData`. One country's live Google Trends block: `FeedHead`, a bordered #1 trend with its news list (`.tl-trend-lead`), four more rows with photo + headline + extra stories (`.tl-trend-row`), a source/“All N trends” footer, and an empty state. Styles: `.tl-trend-*` at the end of `components.css`. Images come from `*.gstatic.com` (allowed in `next.config.ts`).

## Local extension: `ThemeToggle` (light / dark)
Client component rendered inside `NavBar` (so it shows on every page, including phones). Click toggles `<html class="dark|light">` (tokens already define both), saves to `localStorage["wt-theme"]`, and starts from the OS setting when nothing is saved. An inline script in `layout.tsx` applies the saved theme before first paint (no flash). The switch uses the View Transitions API: the new theme is revealed by a circle expanding from the button (`clip-path`, 900 ms) with two lime rings riding the edge, so it reads as a wave. Falls back to an instant swap without View Transitions or under `prefers-reduced-motion`. `Icon` gained `sun` and `moon`. Re-apply after `/design-sync`.

## Local extension: `TrendsDashboard` + `HistoryChart`
Not in the design-system bundle (re-apply on sync). `TrendsDashboard` is a **client** component (filters, pagination, polling, collect button) used only by `/dashboard`; it takes no props and talks to `/api/dashboard/*`. `HistoryChart` (`points`, `label`, `empty`) is a pure SVG line chart with a visually-hidden data table for screen readers. Styles: `.tl-dash-*` at the end of `components.css`, tokens only. Full details: [dashboard.md](./dashboard.md).

## Local extension: `NewsDiscovery`, `ArticleDetail`, `ResearchReport` (+ `research-ui`)
Client components for the internal news/research screens. No props (they read `?id=` / `?trend=`). `research-ui.tsx` holds `StatusPill` (`kind: fetch | report`), `Tier`, `SourceRefs` (quote + publisher + date + links), `fmtDate`, `safeHref`. Styles `.tl-rs-*`. See [research.md](./research.md).

## Local extension: `KeywordDashboard`
Client component for `/dashboard/keywords` (no props; reads `?research=`). Uses `HistoryChart` with `monthly` + `valueLabel`. Styles `.tl-kw-*`. See [keywords.md](./keywords.md).
