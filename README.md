# Sinhala trends and news site

BuzzWhy's page layout and features in the Figma theme "hopeofanewera.org", with all public text in Sinhala. Next.js 16, React 19.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
```

With no settings the site runs on sample stories, search counts, scores and prices (`src/lib/sample.ts`), shows a yellow notice, and tells search engines to stay out. That stops as soon as an API address is set.

## Show real trending articles (no API needed)

Put `LIVE_TRENDS=1` in `.env.local` and restart. The sample stories are replaced by the live Google Trends searches for each country, Sri Lanka first, as on BuzzWhy: `/`, `/trending/lk`, `/country/lk` (Sri Lanka only, most searched first), and an article page for every headline. The list refreshes about every 10 minutes. Headlines stay in the publisher's own language, and each page links to the original report.

Optional: `ANTHROPIC_API_KEY` in the same file adds a "why it is trending" text in Sinhala to each article page (paid per use, `src/lib/why-trending.ts`). Without it the page shows a short standard text. Countries and their order: `src/content/countries.ts`.

## Connect real data

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SITE_URL` (the real domain), `TRENDS_BACKEND_URL` and `TRENDS_BACKEND_API_KEY`. The API is the same kind as BuzzWhy's (`/api/v1/*` and `/api/public/v1/*`), running for Sinhala stories.
3. Weather, scores and prices come straight from public services and need no key.

## Admin

`/dashboard` (sign-in at `/admin/login`) is BuzzWhy's admin in the Figma look, in English: trends, news and research, keywords, articles, search performance, marketing and social distribution.

- **Without an API** it runs on invented sample data (`src/lib/sample-admin.ts`) with a yellow notice. `npm run dev`, then open http://localhost:3000/dashboard; no sign-in is needed. Buttons work in memory only, and restarting clears them. Nothing is posted anywhere.
- **With the API** (`TRENDS_BACKEND_URL` and `TRENDS_BACKEND_API_KEY`) the sample data stops and the real data and sign-in take over. Read `docs/admin-auth.md` first.
- **On a production build** the admin is closed unless `ENABLE_DASHBOARD=1`. To show the sample admin as a public demo, also set `ADMIN_SAMPLE=1`; it does nothing once an API is set.
- These social screens show sample data even with the API, as in BuzzWhy: see `docs/distribution.md`.

## Where things are

| To change | Open |
| --- | --- |
| Site name, tagline, menu, footer | `src/config/site.ts` |
| Page wording | `src/content/` |
| Colours, fonts, spacing | `tokens/`, then `npm run tokens` |
| The Figma look (header, title tabs, footer) | `src/styles/theme.css` |
| The admin's look | `src/styles/admin.css` |
| Admin wording | `src/content/admin.ts`, `src/content/distribution.ts`, and the other files in `src/content/` |
| Share cards | `src/lib/card.tsx` |
| Sample stories and pictures | `src/lib/sample.ts`, `scripts/make-sample-images.mjs` |

`docs/` was carried over from BuzzWhy: the data flow and components are the same, but the look it describes is the old one.

Checks: `npm run lint`, `npm test`, `npm run build`, `npm run check:env`.
