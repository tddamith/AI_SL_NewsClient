# Keyword research dashboard (`/dashboard/keywords`)

Internal screen over the **Phase 4** backend (`ai_whytrends_api`: `/api/v1/keywords/*`). Same access rules as the other dashboard screens ([dashboard.md](./dashboard.md)): `noindex`, 404 in production unless `ENABLE_DASHBOARD`, **admin sign-in required** ([admin-auth.md](./admin-auth.md)).

## Layout
Admin shell from the design board "Admin · Keyword research dashboard": navy sidebar (section links, provider status from the last run), run form with seed chips, four stat cards, filter tabs, keyword table with 12-month sparklines, history bars and a selection panel. Only this screen uses the shell so far; the other dashboard screens keep the top nav.

## Layout
Admin shell from the design board "Admin · Keyword research dashboard": navy sidebar (section links, provider status from the last run), run form with seed chips, four stat cards, filter tabs, keyword table with 12-month sparklines, history bars and a selection panel. Only this screen uses the shell so far; the other dashboard screens keep the top nav.

## Flow
1. The newest **completed** research report is preselected (`?research=<id>` overrides).
2. Pick country (defaults to the **event** country) and language, optionally **Add seed** (max 10, sent as `extra_seeds`), then **Run keyword research**.
3. Choose **primary** (radio) and **secondary** (checkbox) keywords; each choice saves immediately. **Generate article** and **Export CSV** are in the selection panel.

## What is real and what is not (the screen must keep this visible)
| Badge | Meaning |
|---|---|
| **Google** | Volume / competition returned by Google Ads Keyword Planner, shown exactly as returned |
| **Suggestion** | produced from the verified story by rules (combos, question templates); no data until Google returns some |
| **Trends RSS** | related Trending Now topic (fallback); only the feed's lower-bound traffic bucket, not monthly searches |

- Missing data is shown as "no data", never `0` or an estimate. Opportunity is `no data` without Google metrics.
- **Ad competition is Google Ads advertiser competition**, not organic/content difficulty (we have no such data).
- Intent / type are rule-based guesses; relevance and opportunity are listed heuristics ("Why this score").
- If Google is not configured or fails, a red notice says so and the provider list shows why. The Google Trends API provider is always "not configured" (no official access/contract assumed).
- A person's **selection** is stored separately from the **recommendation** (★) and survives re-runs.

## Files
`src/content/keywords.ts` (copy) · `src/lib/keyword-types.ts` · `src/components/trendline/KeywordDashboard.tsx` · `src/app/dashboard/keywords/page.tsx` · styles `.tl-kw-*` · admin shell styles `.tl-adm-*`. The 12-month column needs `monthly_search_volumes` on list items (added to `ai_whytrends_api` 2026-12-07).

## Proxy allow-list
GET `keywords`, `keywords/opportunities`, `keywords/export`, `keywords/{id}`, `keywords/history/{id}` · POST `keywords/research`, `keywords/{id}/selection`. Dashboard key scopes add `keywords:read keywords:research keywords:select`.

## CSV export
Backend-generated (`/api/v1/keywords/export`), filtered like the table. Cells starting with `= + - @` are prefixed with `'` because keywords originate from untrusted article text (spreadsheet formula injection).

## How to update
New backend field -> `keyword-types.ts` -> UI. New text -> `content/keywords.ts`. `npm run lint && npm run build`.

_Changelog: 2026-12-02 created (Phase 4)._ 2026-12-07 redesigned to the admin board. 2026-12-07 redesigned to the admin board.
