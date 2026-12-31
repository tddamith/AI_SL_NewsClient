# Social posts (Claude)

Claude writes a Facebook caption and hashtags for an article; the website draws a branded 1200×630 news card. The card is the article's `og:image`.
This is separate from **Post creation** (Gemini) and from the **Publishing queue** (docs/distribution.md), which are unchanged.

## What gets a post
- **CMS articles**: queued automatically when published (first time only; an update is not a new post). The API scheduler writes it, so publishing never waits.
- **Trending stories** (`/news/{title}-{id}`): on demand only, at `/dashboard/distribution/social`. Claude only has the headline, source and search term, so captions are thin.

## Screens
- Article editor (`/dashboard/seo/editor`), side column "Social post"; the same panel on `/dashboard/distribution/social`.
- Generate / Regenerate (optional instructions, 10 an hour per article), Edit caption, Copy caption, Post to Facebook (with confirmation).
- The Social posts page also lists recent posts and Claude tokens by day.

## Files
| Where | What |
|---|---|
| API `app/modules/social_posts/` | `prompt.py` (system prompt), `claude.py`, `parsing.py`, `service.py` (job, posting), `card.py` (renderer call, AI image hook), `facebook.py`, `router.py` |
| Web `src/app/api/og-card/route.tsx` | the card (satori via `next/og`, then `sharp` to JPEG 88). Secret-protected POST |
| Web `src/app/uploads/og/[file]/route.ts` | serves the saved cards from `OG_UPLOAD_DIR` |
| Web `src/components/trendline/SocialPostPanel.tsx`, `src/content/social.ts` | panel and copy |
| Web `src/lib/seo.ts` `shareImage` | `og:image`: news card → featured picture → `/og-default.jpg` (trending stories: card → `/og/news/{slug}`) |

**Why satori, not Puppeteer:** `next/og` (satori + resvg) and `sharp` are already in the project; a headless browser would add a large install and much more memory on the server.

**Card:** featured picture as background when it is at least 600 px wide (Google Trends thumbnails are not), else the brand gradient; category pill; headline sized to at most 3 lines; logo and domain. Fonts (Newsreader, Geist; OFL) are in `public/fonts/`, Latin only. Text is drawn as text, never parsed as HTML.

**Future AI images:** implement `BackgroundProvider` in API `card.py` (takes `image_prompt`, returns a background URL). None exists yet.

## Posting to Facebook
Uses the Page connected under Connected accounts (the Worldwide one if several); there is no token in `.env`. After a card is made for a published article the site's cache is cleared and Facebook is asked to re-read the page.
With `AUTO_POST_FACEBOOK=true`, a **newly published CMS article** is posted by itself (never on regenerate, never a trending story).
One article is posted once: `fb_post_id` is checked, the publishing queue's history is checked, and the post is written into that history so the queue skips it.
If Facebook does not answer, the post stays locked until you confirm you checked the Page.

## Data
`social_posts` (`_id` = article id): `social_caption`, `social_hashtags`, `og_card_url`, `image_prompt`, `ai_status` (`pending`, `generating`, `ready`, `failed`, `posted`), `ai_error`, `ai_model`, `ai_input_tokens`, `ai_output_tokens`, `fb_post_id`, `generated_at`, `posted_at`.
`ai_usage`: one row per Claude call. No migration; indexes are created at API start.

## Setup
| App | Variable | Note |
|---|---|---|
| API | `ANTHROPIC_API_KEY` | required |
| API | `CLAUDE_MODEL` (`claude-sonnet-5-5`), `ANTHROPIC_MAX_TOKENS` (1024) | |
| API | `AUTO_POST_FACEBOOK` (`false`) | |
| API | `OG_RENDER_SECRET`, `OG_RENDER_URL` (default `DISTRIBUTION_SITE_URL/api/og-card`) | |
| Web | `OG_RENDER_SECRET` (same value), `OG_UPLOAD_DIR` (default `./uploads/og`) | |

The API needs Python 3.10+ for the `anthropic` package (the Docker image is 3.12). Jobs run inside the API when `ENABLE_SCHEDULER=true`, else with `python -m app.worker`.

```bash
python -m scripts.social_generate --list
python -m scripts.social_generate <id> --dry-run    # prints the JSON and card path; saves and posts nothing
```
