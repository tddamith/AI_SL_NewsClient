# SEO

## What is already in place
| Item | Where |
|---|---|
| Global defaults: `metadataBase`, title template `%s | the site`, description, Open Graph, Twitter, robots | `src/app/layout.tsx` |
| Per-page title/description/canonical (built from live content) | `generateMetadata` in `src/app/page.tsx` |
| JSON-LD `WebSite` + `Organization` + `CollectionPage` with `ItemList` of top whys, `dateModified` | `page.tsx` via `components/seo/JsonLd.tsx` |
| `/sitemap.xml` (`lastModified` = editorial `updatedAt`) | `src/app/sitemap.ts` |
| `/robots.txt` (blocks `/api/`, `/dev/`, `/dashboard`, `/search`; explicitly allows AI crawlers, search and training, 2026-12-07) | `src/app/robots.ts` |
| Google Tag Manager (`site.gtmId`), production only and never on `/admin` or `/dashboard`; keep the Privacy page in `src/content/trust.ts` true to the tags it loads | `src/app/layout.tsx` |
| `/llms.txt` site guide for AI assistants: section links plus the latest 50 published articles (title, link, summary, updated date; add new public sections to its list) | `src/app/llms.txt/route.ts` |
| Semantic landmarks: one `h1`, `main`, `nav`, `aside`, `section[aria-labelledby]`, `footer` | page + components |
| Static HTML, no client JS needed for content; fonts via `next/font` (no layout shift) | architecture |

## Rules for every new page
- Main content must be in the server HTML and visible without JavaScript. Don't read `searchParams` in a default page (it streams the content into a hidden block): add a path route plus a rewrite in `next.config.ts`, as news, category, country and sport do. `/search` is the exception (query-only, noindex).
- New pages must help a reader with something the site really does, in original words, with facts checked against the code. No filler or keyword variants.
- Titles and headings live in `src/content/` (`publicCopy.hubs` for section pages, `metaTitle` for trust pages). Title ≤ 50 characters before ` | the site`.
- Build list and static page metadata with `listMetadata` (`src/lib/seo.ts`) so the social title and URL match the page; append live topics only with `withTrending`.
1. Export `generateMetadata` (dynamic) or `metadata` (static): **unique** `title` (≤ 60 chars), `description` (≈ 140–160 chars, factual, includes the topic), `alternates.canonical`.
2. Exactly one `<h1>` containing the primary topic; keep heading order (h1 → h2 → h3).
3. Add JSON-LD with `<JsonLd data={…} />`: story pages use `NewsArticle` (`headline`, `datePublished`, `dateModified`, `author`, `image`, `publisher`, `mainEntityOfPage`); lists use `ItemList`.
4. Add the URL to `src/app/sitemap.ts` (generate from the content source for story pages; set `lastModified` from the content’s `updatedAt`).
5. Images: `Media` with real `alt`; give the above-the-fold image `priority`; always set `sizes`.
6. Internal links are real `<a>` via `next/link` with descriptive text (no "click here").
7. Headlines follow `Why is …?` and the description restates the answer in one sentence.
8. Don’t index thin/placeholder pages: add `robots: { index: false }` until real content exists.

## Setup values to set before launch
- `NEXT_PUBLIC_SITE_URL=https://your-domain.example` (used for canonical, sitemap, OG).
- Add `src/app/opengraph-image.tsx` (1200×630) and `icon`/`apple-icon` files in `src/app/`.
- Verify in Google Search Console; submit `/sitemap.xml`; validate JSON-LD with the Rich Results Test.

## Freshness
Search engines see updated content because the page regenerates (see `content-updates.md`) and `dateModified`/`lastModified` track `HomeContent.updatedAt`. **Always bump `updatedAt` when content changes.**

## How to update
Edit this file when adding schema types, routes, or launch settings. Log below.

## Trust pages, freshness and sitemap (2026-12-02)
- Trust pages `/about`, `/editorial-policy`, `/corrections`, `/privacy`, `/terms`, `/data-deletion`, `/contact`: copy in `src/content/trust.ts`, layout in `components/public/TrustPage.tsx`. Footer links resolve to them (`RSS feed` → `/feed.xml`, `Sitemap` → `/sitemap.xml`). Set `NEXT_PUBLIC_CONTACT_EMAIL` so Contact, Corrections and Data deletion show an address. `/data-deletion` is the user data deletion instructions page to give Meta (Facebook / Instagram app settings → Data deletion instructions URL) and other platforms; every footer links to it.
- Hub pages (`/`, `/tech`, `/entertainment`, `/weather`, `/science`) emit `dateModified` in their JSON-LD from the feed's build time; they and the trust pages are in `sitemap.xml`. `news-sitemap.xml` and `feed.xml` already existed.

## Audit rules (2026-12-09)
- Never set `alternates.canonical` in the root layout: pages without their own (404s) inherit it and point at the homepage.
- A page that sets `openGraph` must name `images` (`OG_IMAGE` in `lib/seo.ts`), or shares have no picture.
- Sample stories (`sample: true`, all of `storySeed`) are `noindex`, carry no JSON-LD and are not in the sitemap.
- `/tech` and `/entertainment` are `noindex` and leave the sitemap while they have no content.
- Unknown `/category/*`, `/country/*`, `/trending/*` return HTTP 404 from `src/proxy.ts`; add new values to `content/public.ts`.
- Outside the code: force HTTPS and add the `www` record (redirect to the bare domain) at Cloudflare.

## Automatic upkeep (every 30 minutes)
The API worker (see `ai_whytrends_api/README.md`, "Headlines in the database") rebuilds the trend keyword list every 30 minutes and then POSTs `/api/revalidate`, which refreshes `public-api`, `home`, `country-trends`, `seo-keywords` and `/sitemap.xml`. Both sides need the same secret (`REVALIDATE_SECRET` here, `WEB_REVALIDATE_SECRET` in the API) and the API needs `WEB_REVALIDATE_URL=https://your-domain.example/api/revalidate`. The home page `keywords` meta comes from `getSeoKeywords` (`GET /api/public/v1/seo/keywords`). Without the worker, nothing refreshes: pages still update on their own cache timers (10 min for trends).

## Images for sharing and Google Images (2026-12-09)
- Every article page puts a 1200×630 share image in `og:image` / `og:image:secure_url` / `twitter:image`, with width, height and alt (`socialImages()` in `src/lib/seo.ts`): published article: its news card, else `/og/story/{slug}` (featured picture cropped, or a text card); trend story: the social post's card, else `/og/news/{slug}`; API article: the site image. Never a raw picture of unknown size: Facebook drops link-preview images under 200px. The picture is also an `ImageObject` in the page's JSON-LD and the on-page `<img>` alt is the headline (published articles use the editor's alt text).
- `sitemap.xml` lists each published article's image (`<image:image>`), taken from `featured_image` through `GET /api/public/v1/sitemap` (`image` field).
- Trend-story photos are small Google News thumbnails hosted by Google and those pages are `noindex` until they have real content, so they appear in share previews but not in Google Images. For Google Images, publish articles with a `featured_image` (HTTPS, at least 1200px wide, descriptive alt text, a host listed in `IMAGE_HOSTS`).

