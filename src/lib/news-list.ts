import { getCountryTrends } from "@/lib/country-trends";
import { getArticles } from "@/lib/public-api";
import { fmtDateTime } from "@/lib/format";
import { before, searches } from "@/lib/si";

export const NEWS_PAGE_SIZE = 12;

export interface NewsRow { key: string; kicker: string; tone: "default" | "live" | "trend" | "sport"; title: string; date: string; excerpt?: string; href: string; image?: string; imageAlt?: string }
export interface NewsList { items: NewsRow[]; total: number; pages: number; /** "published" = our own stories; "trends" = live headlines while we have none (noindex). */ source: "published" | "trends" }

const when = fmtDateTime;

/**
 * /news data. Published stories (public API) come first. Until there are any, the page lists the live trend headlines
 * (each opens its own /news/{slug} page) so it is never empty. Page numbers apply to whichever list is used.
 */
export async function getNewsList(page: number): Promise<NewsList> {
  const published = await getArticles({ page, page_size: NEWS_PAGE_SIZE });
  if (published && published.total > 0) {
    return {
      source: "published", total: published.total, pages: published.pages,
      items: published.items.map((a) => ({ key: a.slug, kicker: a.category, tone: a.breaking ? "live" : "default", title: a.headline, date: when(a.published_at), excerpt: a.excerpt, href: `/news/${a.slug}`, image: a.featured_image?.url, imageAlt: a.featured_image?.alt ?? a.headline })),
    };
  }
  return getTrendRows(page);
}

/** Headlines behind the live searches: every country newest first, or one country's (`code`) in order of searches. */
export async function getTrendRows(page: number, code?: string): Promise<NewsList> {
  const seen = new Set<string>();
  const all = (await getCountryTrends())
    .filter((c) => !code || c.code === code)
    .flatMap((c) => c.trends.flatMap((t) => t.news.map((n) => ({ c, t, n }))))
    .sort((a, b) => (code ? b.t.traffic - a.t.traffic : 0) || b.t.publishedAt - a.t.publishedAt)
    .filter(({ n }) => (seen.has(n.href) ? false : (seen.add(n.href), true)));
  const start = (page - 1) * NEWS_PAGE_SIZE;
  return {
    source: "trends", total: all.length, pages: Math.max(1, Math.ceil(all.length / NEWS_PAGE_SIZE)),
    items: all.slice(start, start + NEWS_PAGE_SIZE).map(({ c, t, n }) => ({ key: n.href, kicker: c.name, tone: "default" as const, title: n.title, date: `${n.source} · ${before(t.ago)}`, excerpt: `${t.term} · ${searches(t.trafficLabel)}`, href: n.href, image: t.news[0]?.href === n.href ? t.image || undefined : undefined, imageAlt: t.term })),
  };
}
