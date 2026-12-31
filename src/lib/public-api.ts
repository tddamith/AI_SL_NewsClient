import { cacheLife, cacheTag } from "next/cache";
import { SAMPLE } from "@/config/site";
import { categoryByApi, countryByCode } from "@/content/public";
import { fetchWithin } from "@/lib/fetch-within";
import { samplePublic } from "@/lib/sample";

/**
 * Server-side client for the PUBLIC read-only news API (ai_whytrends_api /api/public/v1). No key: it only ever serves published articles.
 * Env: PUBLIC_API_URL (falls back to TRENDS_BACKEND_URL, then http://localhost:8000).
 * Every call returns null when the API is down, so pages degrade to an empty state instead of breaking.
 */
export const PUBLIC_TAG = "public-api";
export const SEO_KEYWORDS_TAG = "seo-keywords";

export interface ArticleCardData {
  slug: string; headline: string; excerpt: string; category: string; category_slug: string; country: string; language: string; published_at: string; updated_at: string;
  tags: string[]; featured_image: { url: string; alt: string } | null; reading_minutes: number; breaking: boolean;
}
export interface ArticlePage { items: ArticleCardData[]; total: number; page: number; page_size: number; pages: number }
export interface CategoryCount { slug: string; name: string; count: number }
export interface CountryCount { code: string; name: string; count: number }
export interface TrendCountry { code: string; name: string; active_topics: number }
export interface WorldTrend { keyword: string; country_count: number; related_news_count: number; countries: { country: string; approx_traffic_label: string | null }[] }
export interface CountryTrendItem { keyword: string; country: string; approx_traffic_label: string | null; news_count: number; first_seen: string | null; last_seen: string | null; category: string | null }
export interface Trending { country: string | null; country_name?: string; scope: "country" | "tracked_countries"; items: (WorldTrend & CountryTrendItem)[]; methodology?: string; traffic_note: string }
export interface SitemapItem { slug: string; headline: string; category: string; country: string; language: string; published_at: string; updated_at: string; image?: string | null }

const base = () => `${(process.env.PUBLIC_API_URL || process.env.TRENDS_BACKEND_URL || "http://localhost:8000").replace(/\/$/, "")}/api/public/v1`;

async function get<T>(path: string, params: Record<string, string | number | boolean | undefined> = {}): Promise<T | null> {
  if (SAMPLE) return samplePublic(path, params) as T | null;
  const url = new URL(`${base()}/${path}`);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  try {
    const res = await fetchWithin(url, 5000, { headers: { accept: "application/json" } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** The API sends English category names; show ours when we have one. */
const localArticles = (page: ArticlePage | null): ArticlePage | null => page && { ...page, items: page.items.map((a) => ({ ...a, category: categoryByApi(a.category_slug)?.name ?? a.category })) };

export interface ArticleQuery { category?: string; country?: string; tag?: string; q?: string; breaking?: boolean; page?: number; page_size?: number }

/** Cached list (1 min fresh, rebuilt in the background; refreshed immediately when the API calls /api/revalidate on publish). */
export async function getArticles(query: ArticleQuery = {}): Promise<ArticlePage | null> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 900 });
  cacheTag(PUBLIC_TAG);
  return localArticles(await get<ArticlePage>("articles", { ...query }));
}

/** Search results are per-visitor input: not cached. */
export async function searchArticles(q: string, page = 1, country?: string): Promise<ArticlePage | null> {
  return localArticles(await get<ArticlePage>("articles", { q, page, page_size: 12, country }));
}

export async function getCategories(): Promise<CategoryCount[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 300, expire: 3600 });
  cacheTag(PUBLIC_TAG);
  return ((await get<{ items: CategoryCount[] }>("categories"))?.items ?? []).map((c) => ({ ...c, name: categoryByApi(c.slug)?.name ?? c.name }));
}

export async function getCountries(): Promise<CountryCount[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 300, expire: 3600 });
  cacheTag(PUBLIC_TAG);
  return ((await get<{ items: CountryCount[] }>("countries"))?.items ?? []).map((c) => ({ ...c, name: countryByCode(c.code)?.name ?? c.name }));
}

export async function getTrending(country?: string): Promise<Trending | null> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 300, expire: 1800 });
  cacheTag(PUBLIC_TAG, "trends");
  return get<Trending>("trending", { country, limit: 20 });
}

export async function getTrendingCountries(): Promise<TrendCountry[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 300, expire: 1800 });
  cacheTag(PUBLIC_TAG, "trends");
  return (await get<{ items: TrendCountry[] }>("trending/countries"))?.items ?? [];
}

/** A news headline saved in the database (kept after it leaves the live feed). */
export interface DbHeadline { id: string; title: string; url: string; source: string | null; image: string | null; country: string | null; category: string | null; keyword: string | null; first_seen: string | null;
  topic: { keyword: string | null; approx_traffic: number | null; traffic_label: string | null; published_at: string | null; image: string | null } | null }

export async function getHeadline(id: string): Promise<DbHeadline | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 600, expire: 86400 });
  cacheTag(PUBLIC_TAG, "trends");
  return get<DbHeadline>(`headlines/${id}`);
}

/** The news card made for a story's social post, when there is one (docs/social-posts.md). Refreshed by /api/revalidate. */
export async function getSocialCard(id: string): Promise<{ url: string | null; alt: string | null } | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 600, expire: 86400 });
  cacheTag(PUBLIC_TAG);
  return get<{ url: string | null; alt: string | null }>(`social-cards/${id}`);
}

/** SEO keyword list the API rebuilds every 30 minutes from trending topics (traffic is Google Trends' lower-bound bucket, not search volume). */
export interface SeoKeyword { keyword: string; slug: string; countries: string[]; approx_traffic: number | null; traffic_label: string | null; headline_count: number; category: string | null }

export async function getSeoKeywords(limit = 30): Promise<SeoKeyword[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 7200 });
  cacheTag(PUBLIC_TAG, SEO_KEYWORDS_TAG);
  return (await get<{ items: SeoKeyword[] }>("seo/keywords", { limit }))?.items ?? [];
}

export async function getSitemapItems(): Promise<SitemapItem[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 300, expire: 3600 });
  cacheTag(PUBLIC_TAG);
  return (await get<{ items: SitemapItem[] }>("sitemap"))?.items ?? [];
}

/** Articles whose slug changed leave a redirect behind: `{ redirect_to }`. */
export async function getRedirect(slug: string): Promise<string | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag(PUBLIC_TAG, `story-${slug}`);
  const r = await get<{ redirect_to?: string }>(`articles/${encodeURIComponent(slug)}`);
  return r?.redirect_to ?? null;
}

/** Published in the last `hours` (Google News sitemap eligibility). The cutoff is computed inside the cache scope (Cache Components forbids a bare Date.now() in render). */
export async function getRecentArticles(hours: number): Promise<ArticleCardData[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 120, expire: 900 });
  cacheTag(PUBLIC_TAG);
  const cutoff = Date.now() - hours * 3600_000;
  const page = await get<ArticlePage>("articles", { page_size: 50 });
  return (page?.items ?? []).filter((a) => Date.parse(a.published_at) >= cutoff);
}
