# Marketing (`/dashboard/marketing`)

From the design board "Admin · Marketing". Same access rules as the other dashboard screens ([dashboard.md](./dashboard.md)): `noindex`, 404 in production unless `ENABLE_DASHBOARD`, **admin sign-in required** ([admin-auth.md](./admin-auth.md)).

| Screen | Works today | Not built (no data source) |
|---|---|---|
| Overview | Articles published in 7 days, latest articles to share | Campaigns, newsletter, followers, traffic sources, audience, calendar, top shared |
| Share articles (`/share`) | Pick a published article, edit the post, UTM links, open X / Facebook / LinkedIn share windows, copy for Instagram | Direct posting, scheduling, share history, click counts, AI rewrite |
| Social search (`/social`) | Opens keyword and link searches on seven platforms | In-page results, mentions, reach, sentiment, hashtags |

**Do not fill the gaps with the board's sample figures.** Wire a real source first, then replace its row in `marketing.overview.sources`.

Files: `src/content/marketing.ts` (copy) · `src/lib/share.ts` (links) · `ShareComposer.tsx`, `SocialSearch.tsx`, `MarketingHeader.tsx` · admin sidebar `AdminShell.tsx` + `src/content/admin.ts` (also used by Keyword research) · styles `.tl-mk-*`.
