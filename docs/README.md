# Design System: Index & AI Operating Rules

> Carried over from BuzzWhy. The data flow, components and rules still apply; colours, fonts and the logo described here are the old ones. The current look is in `src/styles/theme.css` and `tokens/`.

**Read this first.** Each section below is a separate file. Open only the one(s) your task touches, then follow its "How to update" block.

| Section | File | Read when you… |
|---|---|---|
| Design tokens | [design-tokens.md](./design-tokens.md) | touch color, type, spacing, radius, dark mode |
| Components | [components.md](./components.md) | add/edit anything under `src/components/trendline` |
| Home page | [home-page.md](./home-page.md) | change `src/app/page.tsx` or its layout/sections |
| Article page | [news-page.md](./news-page.md) | change `/news/[slug]`, article content, news/related-keywords APIs |
| Sport page | [sport-page.md](./sport-page.md) | touch `/sport`, `src/lib/sports.ts`, live scores |
| Money page | [money-page.md](./money-page.md) | touch `/money`, `src/lib/markets.ts`, the converter |
| Search page | [search-page.md](./search-page.md) | touch `/search`, `src/lib/search.ts` |
| SEO | [seo.md](./seo.md) | add a route, edit metadata, JSON-LD, sitemap |
| Content updates | [content-updates.md](./content-updates.md) | change what the page says or how often it refreshes |
| Trends dashboard | [dashboard.md](./dashboard.md) | touch `/dashboard`, its proxy route, or the collector API types |
| News & research | [research.md](./research.md) | touch `/dashboard/news`, `/dashboard/research`, article/report components |
| Keyword research | [keywords.md](./keywords.md) | touch `/dashboard/keywords` or the keyword API types |
| SEO editor | [seo-editor.md](./seo-editor.md) | touch `/dashboard/seo`, the rich text editor or its proxy routes |
| Social distribution | [distribution.md](./distribution.md) | touch `/dashboard/distribution/*` (queue UI on sample data, APIs wired step by step) |
| Social posts (Claude) | [social-posts.md](./social-posts.md) | touch the Social post panel, the news card (`/api/og-card`), `og:image` |
| Marketing | [marketing.md](./marketing.md) | touch `/dashboard/marketing` or the admin shell |
| Admin sign-in | [admin-auth.md](./admin-auth.md) | touch `/admin/login`, `src/proxy.ts` or anything about dashboard access |
| Public site | [public-site.md](./public-site.md) | touch `/news`, `/category`, `/country`, `/trending`, `/search`, feeds or sitemaps |

## Source of truth (never duplicate these values)

| Concern | Lives in |
|---|---|
| Site name, URL, tagline, nav, time zone | `src/config/site.ts` |
| Color / type / spacing values | `src/styles/tokens.css` (CSS variables) |
| Component styling | `src/styles/components.css` (`tl-*` classes) |
| Component code | `src/components/trendline/*.tsx`, exported from `index.ts` |
| Page copy & data | `src/content/*.ts` or the live feed → `src/lib/*.ts` |

## Hard rules for AI agents

1. **Never hardcode** a hex, font, px spacing or site name in a component. Use a token (`var(--brand)`), a `tl-*` class, or `site.*`.
2. **Never write page copy inside JSX.** Copy is data in `src/content/`. JSX only lays it out.
3. **Reuse before creating.** Check `components.md`; extend a component with a prop rather than copy it.
4. **Server Components by default.** Add `"use client"` only for state/effects/event handlers (today: `SubscribeForm`, `ThemeToggle`, `TrendsDashboard`, `WorldRanking`, `SocialTrending`, `NewsDiscovery`, `ArticleDetail`, `ResearchReport`, `KeywordDashboard`, `SeoEditor`, `SeoDashboard`, `RichText`, `SetupGuide`, `StickyBar`, `PublishingQueue`, `ConnectedAccounts`).
5. **Every page** needs `generateMetadata`/`metadata`, exactly one `<h1>`, and an entry in `src/app/sitemap.ts`. See `seo.md`.
6. **Cache Components is ON** (`next.config.ts`). No bare `new Date()`/`Math.random()` in a render; compute inside a `"use cache"` function. Route-segment `revalidate`/`dynamic` exports are not allowed. See `content-updates.md`.
7. **This is not the Next.js you know.** Read `node_modules/next/dist/docs/` before using a Next API. Details in root `AGENTS.md`.
8. **Run `npm run lint && npm run build`** before declaring done. Fix, don't suppress.
9. **Update the docs in the same change** as the code: the section file, plus the changelog line at its bottom.
10. **Server data fetches use `fetchWithin(url, ms, init)`** (`src/lib/fetch-within.ts`), never `signal: AbortSignal.timeout(...)`: during `next build` the abort can be ignored, and a slow API then fails the build. A slow API at build time means pages are built empty and fill in on revalidation.

## Definition of done for any change

- [ ] Uses tokens/classes only; no stray values
- [ ] Copy lives in `src/content`
- [ ] Metadata + sitemap + JSON-LD considered
- [ ] Accessible: real `<button>`/`<a>`, labels, alt text, focus visible, contrast from tokens
- [ ] `npm run lint` and `npm run build` pass
- [ ] Relevant `docs/*.md` updated
