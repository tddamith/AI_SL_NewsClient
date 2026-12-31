# AI SEO editor (`/dashboard/seo`)

Internal screens over the **Phase 5** backend (`/api/v1/seo/*`). Same access rules as the other dashboard screens ([dashboard.md](./dashboard.md)): `noindex`, 404 in production unless `ENABLE_DASHBOARD`, **admin sign-in required** ([admin-auth.md](./admin-auth.md)).

## Flow
1. `/dashboard/seo`: pick a **completed** research report (it must have keyword research) → **Generate article**. The API writes the article in the background; the editor polls.
2. `/dashboard/seo/editor?id=`: edit, **Save draft** (creates a revision), **Run quality check**, **Submit for review**, **Regenerate**.
3. Approval and publishing are **not** available here: they need `seo:review` / `seo:publish` keys that the dashboard key deliberately lacks (and the proxy does not forward publish/unpublish). Use the API (see below).

## Editor features
Headline · SEO title (60-char counter + search-result preview) · meta description (155-char counter) · URL slug · primary / secondary keyword selector (from the keyword research) · search intent · category · H1 · **rich text** introduction · **heading editor** (per-section heading, H2/H3, reorder, add/remove, each with its own rich text) · excerpt · tags · FAQs · image brief + optional featured image URL · **source references** (publishers, facts used with verified / single-source tier, conflicts) · **content preview** · **SEO checklist** (score + pass/warn/fail items from the quality service) · outline · internal-link suggestions · revisions with restore.

## What keeps the article honest
- The writer receives only the report's verified / single-source facts, conflicts and used sources (never the keyword text as fact). Output is a Pydantic structured output.
- The **quality check** is code, not AI: every number and every quotation in the text must appear in the facts / source quotes; keyword stuffing, clickbait, missing attribution, silent conflicts and text copied from source excerpts fail it. **Failing items block approval.**
- Without an AI key the draft is a **fact sheet** (facts restated with attribution, `mode: rules_no_ai`), flagged, and normally too thin to publish.

## Editor safety
The rich text editor sanitises everything that enters it (paste, typing, toolbar) through `DOMParser` + an allow-list (`sanitizeClient` in `RichText.tsx`), so pasted markup can never execute in the preview. The API sanitises again on save (nh3) and the public site a third time (`lib/sanitize.ts`).

## Approve / publish with the API
```
POST /api/v1/seo/{id}/status   {"status":"approved"}       key with seo:review   (needs a passing quality check on the current revision)
POST /api/v1/seo/{id}/publish  {"breaking":false}           key with seo:publish  (add "publish_at":"2026-12-05T09:00:00Z" to schedule)
POST /api/v1/seo/{id}/unpublish                              key with seo:publish
```
Dashboard key scopes for this screen: `seo:read seo:generate seo:write` (plus the earlier ones).

## Files
`src/content/seo.ts` · `src/lib/seo-types.ts` · `src/components/trendline/{SeoDashboard,SeoEditor,RichText}.tsx` · pages `src/app/dashboard/seo/{page,editor/page}.tsx` · styles `.tl-se-*`, `.tl-rt-*` · proxy: GET `seo`, `seo/{id}`, `seo/{id}/revisions`; POST `seo/generate`, `…/regenerate`, `…/quality-check`, `…/status`, `…/revisions/{n}/restore`; PUT `seo/{id}` (body up to 256 KB).
