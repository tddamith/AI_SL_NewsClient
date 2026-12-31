# Sport page (`/sport`)

P7 "Sport · Live scores & timetable". Server-rendered; filters are URL-driven (`?sport=football&day=tomorrow`), so every tab is a link and every view works without JS. All filter variants share the canonical `/sport`.

## Data
| Block | Source |
|---|---|
| Live scores, timetable (today / tomorrow / weekend), NFL standings | ESPN public scoreboard JSON (`site.api.espn.com`, no key, unofficial). `src/lib/sports.ts`: one cached request per league per day (1 min), merged by `getSportBoard()`. Times use `site.timeZone`. |
| "Trending in sport" | Public articles API, category `sports` (`getArticles`), links open `/news/{slug}` |
| "Sport news" and "Top trending players" | Google Trends RSS via `getCountryTrends()`, filtered to sport by `src/lib/sport-trends.ts` (keyword match on the term, its headlines and sources). Players = sport terms that look like a 2-3 word name. Each headline opens its own `/news/{slug}` page. Heuristic: expect the odd miss or false hit. |
| Sidebar "Trending in sport" | Public trending API items whose `category` looks like sport; hidden when none |

Fails soft: if ESPN is down the board is empty and the page shows a notice; nothing throws.

## Config (`src/content/sport.ts`)
- `SPORTS`: tab definitions (label, badge, tone). A tab appears only when that sport has games in the window.
- `LEAGUES`: ESPN leagues fetched. Add a row to cover a league (soccer `eng.1`, `esp.1`, `ger.1`, `ita.1`, `uefa.champions`; `nba`; `nfl`; cricket `8044`; rugby `270557`).
- Copy lives in `sportCopy`.

## Known limits
- Tennis and chess from the design are not covered (no keyless feed). Cricket and rugby leagues are configured but ESPN rarely returns games for them, so those tabs usually do not show.
- ESPN's feed is unofficial: swap `leagueDay()` in `src/lib/sports.ts` for a licensed provider if needed; keep the `Game` shape.
- "Match day alerts" from the design is replaced by the newsletter promo (there is no alerts feature).
- Nav "Sport" now points to `/sport`; `/category/sport` still lists sport articles.

_Changelog: 2026-12-02 added "Sport news" and "Top trending players" sections.
