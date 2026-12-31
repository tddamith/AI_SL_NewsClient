# Social distribution (`/dashboard/distribution/*`)

From the design board "Social distribution · …" (canvas "TrendPulse AI Admin"). Same access rules as the other dashboard screens ([dashboard.md](./dashboard.md)): `noindex`, 404 in production unless `ENABLE_DASHBOARD`, admin sign-in required ([admin-auth.md](./admin-auth.md)).

**Rollout: UI first, APIs one block at a time.** Every screen starts on sample data (marked "Sample data" on the page). Never present those figures as real; replace a block only when its API exists.

## Overview (`/dashboard/distribution`)
**Live.** The page loads `GET /api/v1/distribution/overview` on the server (`getDistributionOverview()` in `src/lib/distribution.ts`) with `TRENDS_BACKEND_API_KEY` (needs **`distribution:queue`**) and the admin's session cookie sent as `X-Admin-Session`. It renders per request inside `<Suspense>`, re-checks the session itself, and never caches. If the API is down or refuses, the page shows "Distribution data is unavailable" plus quick actions; no sample figures.

| Block | Source (API field) |
|---|---|
| Setup guide (5 steps) | `setup`: accounts connected · countries saved and on · accounts tied to a country (workspace) · pace rules saved (`per_hour`, `gap_minutes`) · autopilot not paused. Hide guide is local state. |
| Action needed banner | `accounts.attention` (expiring / reconnect needed) + `accounts.queued_affected`; hidden when every account is healthy |
| Autopilot paused notice | `autopilot.paused` (once an account is connected) |
| KPIs | `accounts.summary`, `kpis` (articles with a published send in 7d vs the 7d before, scheduled sends + next time, published / failed / missed sends in 7d, success rate) |
| Upcoming queue · next 5 | `upcoming` (slots not started yet: article, keyword, country, platforms, state) |
| Recent publishing activity | `activity` (last 8 published / failed / missed sends; links to the live post when the platform returned one) |
| Platform activity · 7 days | `platforms` (healthy accounts, published, failed per platform) |

Not available yet: reach, engagement, clicks and website sessions per platform (the API doesn't collect platform insights or match tracking-link sessions). Edit and Reschedule go to the composer and queue screens, which are still sample-data UIs. Times are shown in the site time zone (`site.timeZone`).

## Connected accounts (`/dashboard/distribution/accounts`)
**Live.** The page loads `GET /api/v1/distribution/accounts` on the server (`getAccounts()` in `src/lib/distribution.ts`; key scope **`distribution:accounts`** + the admin session as `X-Admin-Session`), per request inside `<Suspense>`, re-checking the session. `ConnectedAccounts.tsx` (client) keeps the list in state; every button is a server action in `src/app/dashboard/distribution/accounts/actions.ts` (re-checks access, validates the id / platform / workspace, calls the API) and swaps in the refreshed list.

| Block | API |
|---|---|
| Account cards: name, kind, status pill (Connected / Expires in N days / Reconnect needed), last sync, workspace, warning (expiry date or the API's `last_error`) | `accounts[]` |
| Action needed banner | accounts with status `expiring` or `reconnect_needed`; hidden when all are healthy |
| Workspace → Change (text input with Worldwide / country suggestions) | `PATCH /accounts/{id} {workspace}`. The workspace decides which country's stories the account posts (the queue matches `Worldwide`, a code like `LK` or a name like `Sri Lanka`). |
| Sync now (healthy) / Reconnect (expiring or revoked) | `POST /accounts/{id}/sync` → `ok` / `reconnect_needed` / `platform_error`; `POST /accounts/{id}/reconnect` → platform sign-in |
| Disconnect (confirm dialog) | `DELETE /accounts/{id}`; when the platform can't revoke, the message says to remove the site in the platform's app settings |
| Connect another account (one button per platform; disabled with a tooltip when its app keys aren't set) | `platforms[].configured` (true once that platform's app id + secret are both set in the API's `.env`); `POST /accounts/connect {platform, workspace: "Worldwide"}` → real OAuth: the browser goes to `authorize_url` on the platform's own site (https only) |

**OAuth is real** (`app/modules/distribution/oauth.py` in the API), **Facebook and X only** — see `.env.example` in `AI_SL_NewsAPI` for exactly what to create in each developer portal and which permissions to request:
- **Facebook** — Facebook Login for Business; `connect` lists every Page the signed-in user manages and adds one account per Page (each Page's own access token, which doesn't expire on its own).
- **X** — OAuth 2.0 with PKCE; stores the access + refresh token for the signed-in account (access token expires in ~2 hours — not auto-refreshed yet, so X accounts need periodic reconnecting until that's wired up).

Tokens are encrypted at rest with `DISTRIBUTION_TOKEN_KEY` (plaintext in this dev build's in-memory store if unset) and never reach the browser. `GET /accounts`, `PATCH`, `sync`, `reconnect`, `connect` and `oauth/callback` never return them either — `Account` has no token field.

**OAuth return:** `src/app/dashboard/distribution/accounts/callback/route.ts` (GET). Set the API's `DISTRIBUTION_REDIRECT_URL`, and each platform app's redirect URI, to `https://<site>/dashboard/distribution/accounts/callback`. It re-checks the admin session, forwards `state` / `code` / `error` to `POST /oauth/callback`, which rejects a `state` that isn't single-use, is over 10 minutes old, or wasn't started by the same admin session (bound via a hash of the session cookie — never the raw value), then redirects to the accounts page with `?connect=<ok|expired|denied|platform_error|no_accounts|api_error>&n=…`, which the page shows as one notice. New accounts start on the `Worldwide` workspace; change it on the card. Reconnect reuses the same flow with the existing account's id attached to the state, and matches the signed-in identity (Facebook Page id / X user id) against the account being reconnected, setting `reconnected: false` when the sign-in resolved to a different one.

Files: `ConnectedAccounts.tsx` (client) · `src/app/dashboard/distribution/accounts/{page.tsx,actions.ts,callback/route.ts}` · `src/lib/distribution.ts` · copy `accounts` in `src/content/distribution.ts` · styles `.tl-da-*` (dialog reuses `.tl-ff-*`). API: `app/modules/distribution/{router.py,oauth.py,models.py}` · `app/core/security.py` (`admin_session_hash`) · `app/config.py`.

## Article distribution (`/dashboard/distribution/articles`)
| Block | Today | API to wire |
|---|---|---|
| Article table, "Synced … ago", Sync now | Static (Sync disabled) | CMS article feed + last-sync time |
| Country / Category / Status filters | Local state on the sample rows | server-side filters |
| Row selection + bulk bar | Local state | none (UI only) |
| Accounts column, status pill | Static | per-account send state per article |
| Share now, Exclude, Preview | Disabled | send, exclude flag, caption preview |

Schedule links to the Post composer. Files: `ArticleDistribution.tsx` (client) · `src/app/dashboard/distribution/articles/page.tsx` · `articleDist` in `src/content/distribution.ts` · styles `.tl-aw-*`.

## Post composer (`/dashboard/distribution/composer`)
Not a nav tab (as on the board); reached from Create post, Edit and Schedule.
| Block | Today | API to wire |
|---|---|---|
| Article picker + card | Static (first article) | CMS article search + metadata |
| Destination accounts | Local toggles (Pinterest omitted) | connected accounts that are healthy |
| Captions, counts, limits, rules, preview | Local state, sample limits | per-platform limits; saved captions |
| Suggest a caption | Canned text | caption-generation endpoint |
| Tracking link | Built in the browser | stored UTM defaults (Settings) |
| When to publish, submit | Shows a "not wired" notice | send now / schedule / queue endpoints |
| Duplicate check, Save draft, Change image | Static / disabled | per-account send history, drafts, media |

Files: `PostComposer.tsx` (client) · `src/app/dashboard/distribution/composer/page.tsx` · `composer` in `src/content/distribution.ts` · styles `.tl-pc-*`.

## Two separate modules: publishing queue and Post creation
- **Publishing queue** posts by itself: `#KeywordHashtag` (or `🔎 keyword` when it can't be a hashtag: non-Latin script, over 28 letters), the article title, and the article. **Facebook:** shares the article as a link post, so Facebook shows its clickable card (the page's og:image, title and domain). LinkedIn: clickable link card. X and Instagram: the link is the last line. It never reads Gemini's or the admin's Post creation text.
- **Post creation** publishes only when the admin presses **Post now** there (inline confirm; `POST /api/v1/distribution/creator/items/{id}/publish {key}`). That sends its captions and post image in place of the queue's post for that story, so it is never posted twice.
- The card picture is the page's `og:image`: for trending stories, `/og/news/{slug}` shows the story photo at 1200×630 (text card when there is no photo).

## Post creation, Gemini (`/dashboard/distribution/create`)
**Run / Stop auto publish** (header buttons) switch Post creation's `auto` setting at once; Run asks for confirmation first. Stop affects Post creation only: the publishing queue still posts its own version unless it is paused. While the queue is paused, Run publishes nothing.

**Live.** `GET /api/v1/distribution/creator` (`getCreator()`, same key scope and admin session as the queue); actions are server actions in `src/app/dashboard/distribution/create/actions.ts`. It edits the **publishing queue's** posts.

| Block | API |
|---|---|
| Timeline by hour: time, state, headline, caption, platform badges | `hours[].items[]` (`posts[].text` is exactly what will be posted) |
| Caption per platform, Save changes, headline on the image, image style | `PATCH /creator/items/{id} {captions, headline, style}`; an emptied caption goes back to the default |
| ✦ New version / Create, caption tone | `POST /creator/items/{id}/generate {tone}` (replaces that story's captions, including edits) |
| Post now | `POST /creator/items/{id}/publish {key}` (inline confirm; one idempotency key per click) |
| Post 1 hour later | `POST /creator/items/{id}/later`; a moved post is kept by hourly rebuilds |
| Don’t post this | `POST /creator/items/{id}/skip` (same as the queue's Skip) |

**Publishing settings** (button on the page; `PUT /api/v1/distribution/creator/settings {platforms, format, style, tone, auto}`, stored in `distribution_settings` `_id: "creator"`; component `PostCreatorSettings.tsx`):
- `platforms`: Post now and automatic publishing use only these; the queue still posts its own version to the rest.
- `format`: `image` (rendered post image) or `link` (article's link card; Instagram and Pinterest get the article photo).
- `style`, `tone`: defaults for posts not written yet.
- `auto` (off by default, needs `GEMINI_API_KEY`): the scheduler writes up to 5 queued stories a tick and they publish at their slot, unreviewed. A story with nothing written falls back to the queue's post. Manual article shares are never replaced.

**Setup (API `.env`):** `GEMINI_API_KEY` (aistudio.google.com/apikey), `GEMINI_MODEL` (default `gemini-flash-latest`), Without a key the page says so; captions can still be written by hand. Captions are stored per story (`distribution_creations`), so they survive queue rebuilds. Any generated line with a number the story doesn't state is dropped, and links are removed; this does not check other claims, so posts should still be read before they go out.

**Post image:** `/post-image/{article id}?v=…&size=square|portrait` (`src/app/post-image/[id]/route.tsx`, public JPEG; text from `GET /api/public/v1/post-cards/{id}`). After Post now, Facebook (as a photo post), Instagram and Pinterest post this card; X and LinkedIn show the link preview of the article page instead. `DISTRIBUTION_POST_CARDS=false` posts the article photo. Platforms download it from `DISTRIBUTION_SITE_URL`, so **deploy the website before the API**. No AI-generated pictures.

Files: `PostCreator.tsx` (client) · `src/app/dashboard/distribution/create/{page.tsx,actions.ts}` · `src/lib/distribution.ts` · copy `creator` in `src/content/distribution.ts` · styles `.tl-pg-*`.

## Calendar (`/dashboard/distribution/calendar`)
| Block | Today | API to wire |
|---|---|---|
| Month / Week grid, chips, legend | Sample posts for December 2026 | scheduled + published + failed posts for the visible range |
| Month / Week switch | Local state | none |
| Drag to reschedule (scheduled / awaiting only) | Moves the chip on the page, nothing saved | reschedule endpoint |
| Previous, Next, Today | Disabled (only December 2026 exists) | range navigation |
| Click a date, Create post | Opens the Post composer (date not passed yet) | pre-fill the composer with the date |

Files: `DistributionCalendar.tsx` (client) · `src/app/dashboard/distribution/calendar/page.tsx` · `calendar` in `src/content/distribution.ts` · styles `.tl-cal-*`.

## Published posts (`/dashboard/distribution/published`)
| Block | Today | API to wire |
|---|---|---|
| KPIs (published, reach, clicks to site, avg. clicks) | Static | totals for the chosen period |
| Table rows, "Confirmed by platform" time | Static (7 sample rows) | posts the platform confirmed live |
| Reach, Engagement | Static | platform metrics per post |
| Clicks | Static | the site analytics via tracking links |
| Period, Export CSV, View post | Disabled | period filter, CSV export, post permalink |
| Duplicate | Opens the Post composer (not pre-filled) | pre-fill from the post |

Files: `PublishedPosts.tsx` (server) · `src/app/dashboard/distribution/published/page.tsx` · `published` in `src/content/distribution.ts` · styles `.tl-pp-*`.

## Failed posts (`/dashboard/distribution/failed`)
| Block | Today | API to wire |
|---|---|---|
| Failed list: account, time, reason, suggested fix | Static (3 sample rows) | failed sends with the platform's error and a fix hint |
| Retry, Retry all | Local: row shows "Retrying", a notice says it is not wired | retry endpoint (then the row leaves this list on success) |
| Discard (confirm dialog) | Local: hides the row | delete endpoint |
| Edit post | Opens the Post composer (not pre-filled) | pre-fill the composer from the failed post |

Files: `FailedPosts.tsx` (client) · `src/app/dashboard/distribution/failed/page.tsx` · `failed` in `src/content/distribution.ts` · styles `.tl-ff-*`.

## Analytics (`/dashboard/distribution/analytics`)
| Block | Today | API to wire |
|---|---|---|
| KPIs, "Posts published per day" chart | Static | counts from the published/failed APIs |
| Social engagement (reach, reactions, comments, shares) | Static | platform metrics (happens on the platform) |
| Website traffic, clicks per day, sessions, signups, avg. time | Static | the site analytics via tracking links |
| Top-performing articles, top platforms, traffic by country | Static | grouped reports from the same sources |
| Date range, Export | Disabled | range filter, CSV export |

Keep the split from the board: platform numbers vs website numbers. Files: `DistributionAnalytics.tsx` (server) · `src/app/dashboard/distribution/analytics/page.tsx` · `analytics` in `src/content/distribution.ts` · styles `.tl-an-*`.

## Automation rules (`/dashboard/distribution/rules`)
| Block | Today | API to wire |
|---|---|---|
| Rules list (name, On/Paused, runs this week) | Static, first rule shown | rules + run counts |
| When / If / Then steps, "In plain words" | Static | rule definition (trigger, conditions, actions) |
| Limits and timing (max per day, gap, window, categories, country rule) | Uncontrolled inputs, not saved | rule limits |
| Platform chips | Local toggles | accounts the rule may post to |
| Publishing control switches | Local; shows the board's warning when automatic + approval are both on | rule/workspace publishing flags |
| New rule, + Add, Save rule, Test with last article | Disabled | create/save/test endpoints |

Files: `AutomationRules.tsx` (client) · `src/app/dashboard/distribution/rules/page.tsx` · `rules` in `src/content/distribution.ts` · styles `.tl-ar-*`.

## Settings (`/dashboard/distribution/settings`)
| Block | Today | API to wire |
|---|---|---|
| Workspace, Default tracking link, Posting defaults | Fields editable, not saved | settings read/save (the Post composer and Automation rules should read the same UTM and window defaults) |
| Notifications switches | Local state | notification preferences; "Send alerts to" is a placeholder, never prefill a real address in sample data |
| Team (Owner, Editor, Viewer), Change, Invite | Static, buttons disabled | members + roles (ties to [admin-auth.md](./admin-auth.md); today there is a single owner) |
| Danger zone: Pause all publishing, Clear the queue | Confirm dialog, then a "not wired" notice; nothing happens | pause flag (the queue's Pause should share it), clear-queue endpoint |
| Save changes | Disabled | save endpoint |

Files: `DistributionSettings.tsx` (client) · `src/app/dashboard/distribution/settings/page.tsx` · `dsettings` in `src/content/distribution.ts` · styles `.tl-st-*` (switches reuse `.tl-ar-*`, dialog reuses `.tl-ff-*`).

## Publishing queue (`/dashboard/distribution/queue`)
**Live.** The page loads `GET /api/v1/distribution/queue` on the server (`getQueue()` in `src/lib/distribution.ts`, key scope `distribution:queue` + the admin session as `X-Admin-Session`), per request inside `<Suspense>`, re-checking the session. `PublishingQueue.tsx` (client) keeps that copy in state; every action is a **server action** in `src/app/dashboard/distribution/queue/actions.ts` (re-checks access, validates input, calls the API) and swaps in the refreshed queue the API returns. Server actions are used instead of `/api/dashboard/*` because the API needs the admin session on every call.

| Block | API |
|---|---|
| Status bar: on/paused, posted and failed today, next update, Pause / Resume | `autopilot`; `POST /queue/pause {paused}` |
| "Post from" country chips (tooltip: accounts + trending count) | `countries[]`; `PUT /queue/countries/{code} {on}` (`WW` = Worldwide) |
| Hours (Now / Next hour / Later today) with one row per post: send time, article image + headline, keyword, country, traffic, platform badges (tooltip per account: time, status, error; links to the live post once published), state pill | `hours[].items[]` (`sends[]`, `not_sent[]`, `state`, `locked`) |
| Skip (hidden once a post is going out) | `POST /queue/items/{id}/skip` (409 when locked) |
| Empty queue → "Build it now" | `POST /queue/rebuild` |
| Footnote (pace from rules) + "See what was skipped" | `rules`, `skipped[]` (with the API's reason), `skipped_total` |
| `DISTRIBUTION_SITE_URL` missing warning | `autopilot.site_url_set` |

**Real stories:** when a trending keyword has no written the site article, the API uses its trending story (the same headlines as the home page's country "Top stories", from the collector) and links to that story's page on this site, `/news/{title}-{id}`. Those rows carry a "Trending story" tag. A keyword that trends in several countries gets a story from a country that is on (turn on only USA for US top stories). **Preview:** with no connected account the queue still fills (yellow notice + "Preview" per row) and nothing is sent.

Errors from an action show as a red notice with the API's message; the queue stays as it was. Times use `site.timeZone`. Not on this screen (the API supports them): pin, rules/weights editing, rising keywords, hourly run log. **The autopilot starts paused**: nothing posts until Resume.

Files: `src/components/trendline/PublishingQueue.tsx` · `src/app/dashboard/distribution/queue/{page.tsx,actions.ts}` · `src/lib/distribution.ts` · copy `distribution` in `src/content/distribution.ts` · styles `.tl-dq-*`.

_Changelog: 2026-12-13 Facebook queue posts are photo posts again: the share card (`/og/news/{slug}`, trending stories) or the featured image (written articles), caption `#Keyword` · title · link; link card only as the fallback. Link cards showed no picture because the stories' og:image was a 300×168 Google thumbnail, under Facebook's 200px minimum. A keyword that can't be a hashtag now opens the post as `🔎 keyword` on every platform but Reddit and Pinterest. API: `share_card()` in `app/modules/distribution/queue.py`, `Post.photo` in `providers.py`; tests in `tests/test_distribution_captions.py`. Needs the website deployed (the `/og/news` route) before the API._\n\n_Changelog: 2026-12-13 Post creation publishing settings: platforms, post format, default style and tone, automatic publishing._\n
