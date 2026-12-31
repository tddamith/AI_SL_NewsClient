import { cacheLife, cacheTag } from "next/cache";
import type { StoryContent } from "@/content/stories";
import { fetchWithin } from "@/lib/fetch-within";
import { sampleArticles } from "@/lib/sample";

/** Tag used by /api/revalidate to refresh article pages on demand. */
export const STORY_TAG = "stories";

/**
 * News API (the publishing backend). Only `published` articles with published_at <= now are ever returned by it.
 *   GET {NEWS_API_URL}/articles/{slug}     → StoryContent (404 if unknown, unpublished or draft)
 *   GET {NEWS_API_URL}/articles?limit=100  → StoryContent[]  (newest first)
 * Optional NEWS_API_KEY is sent as `Authorization: Bearer …`. If NEWS_API_URL is unset or fails, the sample stories are used (sample mode only).
 */
const apiBase = () => process.env.NEWS_API_URL?.replace(/\/$/, "");
const headers = (): HeadersInit => ({ accept: "application/json", ...(process.env.NEWS_API_KEY ? { authorization: `Bearer ${process.env.NEWS_API_KEY}` } : {}) });

export async function getStory(slug: string): Promise<StoryContent | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag(STORY_TAG, `story-${slug}`);

  const base = apiBase();
  if (base) {
    try {
      const res = await fetchWithin(`${base}/articles/${encodeURIComponent(slug)}`, 5000, { headers: headers() });
      if (res.status === 404 || res.status === 410) {
        return null; // unpublished or never existed
      }
      if (res.ok) {
        const s = (await res.json()) as StoryContent;
        if (s?.slug === slug && s.title && Array.isArray(s.body)) return s;
      }
    } catch {
      /* API down: fall through: no story */
    }
  }
  return sampleArticles().find((s) => s.slug === slug) ?? null;
}

/** Published articles, newest first. Used for static params, the sitemap, "most read" and related lists. */
export async function getAllStories(): Promise<StoryContent[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag(STORY_TAG);

  const base = apiBase();
  if (base) {
    try {
      const res = await fetchWithin(`${base}/articles?limit=100`, 5000, { headers: headers() });
      if (res.ok) {
        const list = (await res.json()) as StoryContent[];
        if (Array.isArray(list) && list.length) return list;
      }
    } catch {
      /* fall through */
    }
  }
  return sampleArticles().sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

/** Every article lives at /news/[slug]. */
export const storyPath = (s: Pick<StoryContent, "slug">) => `/news/${s.slug}`;
