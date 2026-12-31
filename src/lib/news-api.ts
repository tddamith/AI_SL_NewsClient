import { cacheLife, cacheTag } from "next/cache";
import { backend } from "@/lib/backend";
import type { Article, ArticleList } from "@/lib/research-types";

export const NEWS_TAG = "news-api";

/** One article from the collector API (`GET /api/v1/news/{id}`): metadata + short excerpt only, never the full text. */
export async function getApiArticle(id: string): Promise<Article | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag(NEWS_TAG, `news-${id}`);
  return backend<Article>(`news/${id}`);
}

/** Other articles on the same trend(s), else the newest readable ones. */
export async function getRelatedApiArticles(id: string, trendIds: string[] = []): Promise<Article[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag(NEWS_TAG, `news-${id}`);
  const same = trendIds[0] ? await backend<ArticleList>("news", { trend_id: trendIds[0], status: "ok", page_size: 8 }) : null;
  const list = same?.items.filter((a) => a.id !== id && a.title) ?? [];
  if (list.length >= 3) return list.slice(0, 4);
  const latest = await backend<ArticleList>("news", { status: "ok", page_size: 8 });
  return [...list, ...(latest?.items.filter((a) => a.id !== id && a.title && !list.some((l) => l.id === a.id)) ?? [])].slice(0, 4);
}
