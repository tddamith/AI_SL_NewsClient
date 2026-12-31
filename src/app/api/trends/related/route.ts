import { NextResponse } from "next/server";
import { getStory } from "@/lib/stories";
import { getRelatedKeywords } from "@/lib/trends";

/** GET /api/trends/related?slug=northern-lights → { slug, keyword, source, keywords: TickerItem[] } */
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug");
  const story = slug ? await getStory(slug) : null;
  if (!story) return NextResponse.json({ error: "Unknown story" }, { status: 404 });
  const { items, source } = await getRelatedKeywords(story.slug, story.keyword, story.relatedKeywords);
  return NextResponse.json({ slug: story.slug, keyword: story.keyword, source, keywords: items }, { headers: { "cache-control": "public, s-maxage=900, stale-while-revalidate=3600" } });
}
