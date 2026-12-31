import { COUNTRIES } from "@/content/public";
import { getCountryTrends } from "@/lib/country-trends";
import { searchArticles, type ArticleCardData } from "@/lib/public-api";
import { plain, searches } from "@/lib/si";

export type SearchType = "all" | "news" | "trends" | "countries";
export type DateKey = "any" | "24h" | "week" | "month";
export interface Hit { key: string; kicker: string; title: string; href: string; excerpt: string; date: string; at: number; image?: string }
export interface TrendHit { term: string; country: string; code: string; trafficLabel: string; traffic: number; href: string }
export interface SearchResult { stories: Hit[]; storyTotal: number; pages: number; trends: TrendHit[]; countries: { code: string; name: string; href: string }[]; related: TrendHit[] }

const SPAN: Record<DateKey, number> = { any: Infinity, "24h": 86_400_000, week: 7 * 86_400_000, month: 30 * 86_400_000 };
const words = (q: string) => plain(q).split(/\s+/).filter(Boolean);
const matches = (text: string, q: string) => { const t = plain(text); return words(q).every((w) => t.includes(w)); };
const toHit = (a: ArticleCardData): Hit => ({ key: a.slug, kicker: [a.category, COUNTRIES.find((c) => c.code === a.country)?.name ?? a.country].filter(Boolean).join(" · "), title: a.headline, href: `/news/${a.slug}`, excerpt: a.excerpt, date: a.published_at, at: Date.parse(a.published_at), image: a.featured_image?.url });

/**
 * One search across published stories (public API), today's trend headlines, trending search terms and countries.
 * The feeds behind it are cached; the query itself is per-visitor, so this function is not cached. Trend headlines only appear on page 1.
 */
export async function runSearch(q: string, o: { type: SearchType; page: number; country?: string; date: DateKey }): Promise<SearchResult> {
  const code = o.country?.toUpperCase();
  const [api, feed] = await Promise.all([o.type === "trends" || o.type === "countries" ? null : searchArticles(q, o.page, code), getCountryTrends()]);
  const now = Date.now();
  const inRange = (at: number) => !Number.isFinite(at) || at <= 0 || now - at <= SPAN[o.date];

  const trendAll: TrendHit[] = [], headlines: Hit[] = [];
  for (const c of feed) {
    if (code && c.code !== code) continue;
    for (const t of c.trends) {
      const link = `/trending/${c.code.toLowerCase()}`;
      if (matches(t.term, q)) trendAll.push({ term: t.term, country: c.name, code: c.code, trafficLabel: t.trafficLabel, traffic: t.traffic, href: link });
      if (o.page === 1 && inRange(t.publishedAt)) for (const n of t.news) if (matches(`${t.term} ${n.title}`, q)) headlines.push({ key: n.href, kicker: `ප්‍රවණතාව · ${c.name}`, title: n.title, href: n.href, excerpt: `${n.source} · “${t.term}” ${searches(t.trafficLabel)}`, date: "", at: t.publishedAt, image: n.image || t.image || undefined });
    }
  }
  trendAll.sort((a, b) => b.traffic - a.traffic);
  const apiHits = (api?.items ?? []).map(toHit).filter((h) => inRange(h.at));
  const seen = new Set(apiHits.map((h) => h.title.toLowerCase()));
  const stories = [...apiHits, ...headlines.filter((h) => !seen.has(h.title.toLowerCase()) && (seen.add(h.title.toLowerCase()), true))];

  const w = words(q);
  const related = feed.flatMap((c) => c.trends.map((t) => ({ term: t.term, country: c.name, code: c.code, trafficLabel: t.trafficLabel, traffic: t.traffic, href: `/trending/${c.code.toLowerCase()}` })))
    .filter((t) => plain(t.term) !== plain(q) && w.some((x) => x.length > 2 && plain(t.term).includes(x)))
    .sort((a, b) => b.traffic - a.traffic).filter((t, i, all) => all.findIndex((y) => y.term === t.term) === i).slice(0, 8);

  return {
    stories, storyTotal: (api?.total ?? 0) + headlines.filter((h) => !apiHits.some((a) => a.title.toLowerCase() === h.title.toLowerCase())).length, pages: api?.pages ?? 1,
    trends: trendAll.filter((t, i, all) => all.findIndex((y) => y.term === t.term && y.code === t.code) === i).slice(0, 20),
    countries: COUNTRIES.filter((c) => matches(c.name, q) || c.code.toLowerCase() === q.toLowerCase()).map((c) => ({ ...c, href: `/country/${c.code.toLowerCase()}` })),
    related,
  };
}
