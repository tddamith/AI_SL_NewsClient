# Search page (`/search`)

P7 "Search". Server-rendered, never indexed (canonical `/search`). Everything is URL-driven: `?q=&type=all|news|trends|countries&country=us&date=24h|week|month&page=`.

## Data (`src/lib/search.ts`, `runSearch()`)
| Block | Source |
|---|---|
| Stories | Public articles API `articles?q=&country=` (`searchArticles`), paginated 12 per page |
| Trend headlines | Today's Google Trends stories (`getCountryTrends`) whose term or headline contains every query word; page 1 only. Open `/news/{slug}`, never the publisher |
| "Trending search" callout, Trending searches tab | Trend terms matching the query; links to `/trending/{cc}` |
| Countries tab | `COUNTRIES` whose name matches; links to `/country/{cc}` |
| Related searches | Other live trend terms sharing a word with the query |

Country filter lists the tracked countries (`src/content/countries.ts`). Date filter applies to published time of stories and trend headlines. Query words are highlighted with `<mark>` (`Highlight.tsx`, text only, no HTML injection). Copy: `publicCopy.search`.

## Autocomplete, top keywords, trending by category
- `SearchBox` (`src/components/public/SearchBox.tsx`, client): WAI-ARIA combobox, 180 ms debounce, arrow keys / Enter / Esc, falls back to the plain GET form without JS. Calls `GET /api/search/suggest?q=` (min 2 chars): matching trending keywords, countries and story headlines (max 8; cached 1 min).
- `getTrendingGroups()` (`src/lib/trending-groups.ts`): top 14 keywords by search volume across countries, and today's top stories grouped by category (published articles first, then the top headline of each trend, 4 per group). Categories come from `src/lib/categorize.ts` (keyword rules, default "world"; slugs match `/category/{slug}`).
- Shown on `/search` with no query and on a query with no results.

## Notes
- The design's "Approved stories only" line is not shown: trend headlines are not editor-approved.
- Result count = stories (+ matching countries); trend terms are counted only on the Trending searches tab.

_Changelog: 2026-12-02 autocomplete, top keywords and trending-by-category.
