import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { HOME_TAG } from "@/lib/home";
import { HOME_FEED_TAG } from "@/lib/home-feed";
import { TRENDS_TAG } from "@/lib/country-trends";
import { PUBLIC_TAG, SEO_KEYWORDS_TAG } from "@/lib/public-api";
import { STORY_TAG } from "@/lib/stories";

/**
 * POST /api/revalidate  with header `x-revalidate-secret: $REVALIDATE_SECRET`.
 * The publishing API calls it after publish / update / unpublish with `{ slugs: [...] }`.
 *
 * Publishing-related caches use `{ expire: 0 }`: stale content is NEVER served after this call (the next request blocks until fresh).
 * A new article must show immediately, and an unpublished (e.g. taken-down) article must disappear immediately; stale-while-revalidate ("max")
 * would serve the old page once more. Trend data is not time-critical, so it keeps stale-while-revalidate.
 */
export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET || process.env.SHARED_SECRET;
  if (!secret || req.headers.get("x-revalidate-secret") !== secret) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as { slugs?: unknown } | null;
  const slugs = Array.isArray(body?.slugs) ? body.slugs.filter((s): s is string => typeof s === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)).slice(0, 20) : [];

  for (const slug of slugs) revalidateTag(`story-${slug}`, { expire: 0 });
  for (const tag of [PUBLIC_TAG, STORY_TAG, HOME_TAG, HOME_FEED_TAG]) revalidateTag(tag, { expire: 0 });
  revalidateTag("trends", "max");
  revalidateTag(TRENDS_TAG, "max");
  revalidateTag(SEO_KEYWORDS_TAG, "max");
  revalidatePath("/sitemap.xml");   // rebuilt by the API worker every 30 minutes (and on publish)
  return NextResponse.json({ ok: true, revalidated: [PUBLIC_TAG, STORY_TAG, HOME_TAG, HOME_FEED_TAG, "trends", SEO_KEYWORDS_TAG, "/sitemap.xml"], slugs, at: new Date().toISOString() });
}
