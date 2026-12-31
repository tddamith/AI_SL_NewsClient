import { cacheLife, cacheTag } from "next/cache";
import type { ArticleCardProps, CountryTrend, CountryTrendsData, TickerItem, TrendingItem } from "@/components/trendline";
import { backend } from "@/lib/backend";
import { getArticles, getCategories, type ArticleCardData } from "@/lib/public-api";
import { articleHref } from "@/lib/news-link";
import { topicHref } from "@/lib/topic-link";
import { getCountryTrends, TRENDS_TAG } from "@/lib/country-trends";
import { before, searches, span } from "@/lib/si";
import type { Stats, Top10, TrendList } from "@/lib/dashboard-types";
import { categoryByApi } from "@/content/public";

export const HOME_FEED_TAG = "home-feed";

export interface WorldTrend { rank: string; term: string; meta: string; href: string; image?: string }
export interface CountryNews { code: string; name: string; image?: string; items: { title: string; href: string }[] }
export interface Category { name: string; latest: string; href?: string }
export interface RelatedSearch { label: string; meta: string; href: string }
export interface HomeFeed {
  /** ISO time this feed was built (for dateModified). */
  updatedAt: string;
  /** "api" when the collector API answered, "google" when the page is running on the public Google Trends feed alone. */
  source: "api" | "google";
  topicsTrending: number;
  /** Breaking stories published in the last 12 hours (flagged by the editor when publishing). Empty most of the time. */
  breaking: ArticleCardProps[];
  lead: { kicker: string; emphasis: string; excerpt: string; href: string; image?: string; searches: string } | null;
  left: ArticleCardProps[];
  right: ArticleCardProps[];
  ticker: TickerItem[];
  worldTrends: WorldTrend[];
  latest: ArticleCardProps[];
  mostRead: TrendingItem[];
  countryNews: CountryNews[];
  categories: Category[];
  related: RelatedSearch[];
}

interface ApiArticle { id?: string | null; title?: string | null; url?: string | null; final_url?: string | null; publisher?: string | null; domain?: string | null; description?: string | null; excerpt?: string | null; published_at?: string | null }
interface ApiNewsList { items: ApiArticle[] }


/**
 * Everything the home page shows below the masthead, in one cached call (docs/home-page.md).
 * Order of truth: collector API (worldwide top 10, latest news, categories) → public Google Trends feed (country sections).
 * Each block falls back on its own, so one failing source never empties the page.
 */
export async function getHomeFeed(): Promise<HomeFeed> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag(HOME_FEED_TAG, TRENDS_TAG);

  const now = Date.now();
  const [countries, top10, news, stats, published, breakingPage, pubCategories] = await Promise.all([
    getCountryTrends(),
    backend<Top10>("trends/worldwide/top10"),
    backend<ApiNewsList>("news", { status: "ok", page_size: 12 }),
    backend<Stats>("trends/statistics"),
    getArticles({ page_size: 12 }),
    getArticles({ breaking: true, page_size: 3 }),
    getCategories(),
  ]);

  // Our own published stories (research-based, reviewed) take priority over third-party headlines wherever they exist.
  const pub = (a: ArticleCardData, variant: ArticleCardProps["variant"]): ArticleCardProps => ({
    variant, kicker: a.category, tone: a.breaking ? "live" : "default", title: a.headline, href: `/news/${a.slug}`, date: ago(a.published_at, now),
    excerpt: variant === "row" ? clip(a.excerpt) : undefined, image: a.featured_image?.url, imageAlt: a.featured_image?.alt ?? a.headline,
  });
  const ours = published?.items ?? [];

  type Item = { c: CountryTrendsData; t: CountryTrend };
  const seen = new Set<string>();
  const ranked: Item[] = countries
    .flatMap((c) => c.trends.map((t) => ({ c, t })))
    .sort((a, b) => b.t.traffic - a.t.traffic || b.t.publishedAt - a.t.publishedAt)
    .filter(({ t }) => (seen.has(t.term.toLowerCase()) ? false : (seen.add(t.term.toLowerCase()), true)));
  const withNews = ranked.filter(({ t }) => t.news.length > 0);

  const card = (it: Item, variant: ArticleCardProps["variant"], extra: Partial<ArticleCardProps> = {}): ArticleCardProps => {
    const n = it.t.news[0];
    return {
      variant, kicker: it.c.name, title: n.title, href: n.href, tone: "default",
      date: `${n.source} · ${before(it.t.ago)}`, image: it.t.image || undefined, imageAlt: it.t.term, ...extra,
    };
  };

  const leadItem = withNews[0];
  const lead: HomeFeed["lead"] = leadItem
    ? { kicker: `${leadItem.c.name} · ${searches(leadItem.t.trafficLabel)}`, emphasis: leadItem.t.term, excerpt: `${leadItem.t.news[0].title} · ${leadItem.t.news[0].source}`, href: leadItem.t.news[0].href, image: leadItem.t.image || undefined, searches: leadItem.t.trafficLabel }
    : null;

  // Worldwide trends: the API's cross-country ranking when available, else the highest-volume terms we have.
  // Photo for a worldwide keyword: the same term in any tracked country's feed (exact, else one contains the other).
  const withImage = countries.flatMap((c) => c.trends).filter((t) => t.image);
  const imageFor = {
    get(k: string) {
      const q = k.toLowerCase();
      return (withImage.find((t) => t.term.toLowerCase() === q) ?? withImage.find((t) => { const x = t.term.toLowerCase(); return x.includes(q) || q.includes(x); }))?.image;
    },
  };
  const worldTrends: WorldTrend[] = top10?.items?.length
    ? top10.items.slice(0, 8).map((i) => ({
        rank: String(i.position).padStart(2, "0"), term: i.keyword, href: topicHref(i.keyword), image: imageFor.get(i.keyword),
        meta: `රටවල් ${i.country_count}ක${i.countries[0]?.approx_traffic_label ? ` · ${searches(i.countries[0].approx_traffic_label)}` : ""}`,
      }))
    : ranked.slice(0, 8).map((it, i) => ({ rank: String(i + 1).padStart(2, "0"), term: it.t.term, href: topicHref(it.t.term), image: it.t.image || undefined, meta: `${it.c.name} · ${searches(it.t.trafficLabel)}` }));

  // Latest news: stories the collector has read (newest first), else the freshest trend stories.
  // The collector stores no pictures (copyright), so borrow the trend photo when the article is one the live feed also lists (same URL or headline).
  const photoByKey = new Map<string, string>();
  for (const c of countries) for (const t of c.trends) if (t.image) for (const n of t.news) { photoByKey.set(n.url, t.image); photoByKey.set(n.title.toLowerCase(), t.image); }
  const apiLatest: ArticleCardProps[] = (news?.items ?? [])
    .filter((a) => a.title && (a.final_url || a.url))
    .slice(0, 4)
    .map((a) => ({
      variant: "row" as const, kicker: a.publisher ?? a.domain ?? "පුවත්", title: a.title as string, href: a.id ? articleHref({ id: a.id, title: a.title }) : ((a.final_url ?? a.url) as string),
      date: ago(a.published_at, now), excerpt: clip(a.description ?? a.excerpt ?? ""),
      image: photoByKey.get(a.final_url ?? "") ?? photoByKey.get(a.url ?? "") ?? photoByKey.get((a.title ?? "").toLowerCase()), imageAlt: a.title ?? undefined,
    }));
  // Latest news wants a picture on every row: stories with a photo first (collector ones we could match, then the freshest trend headlines), plain ones only to fill up.
  const trendLatest = [...withNews].filter(({ t }) => t.image).sort((a, b) => b.t.publishedAt - a.t.publishedAt)
    .map((it) => card(it, "row", { excerpt: undefined, date: `${it.t.news[0].source} · ${before(it.t.ago)}`, kicker: `${it.c.name} · ${it.t.term}` }));
  const fallbackLatest = [...apiLatest.filter((a) => a.image), ...trendLatest, ...apiLatest.filter((a) => !a.image)];

  const countryNews: CountryNews[] = countries
    .filter((c) => c.trends.some((t) => t.news.length))
    .slice(0, 6)
    .map((c) => {
      const items = c.trends.filter((t) => t.news.length).slice(0, 3);
      return { code: c.code, name: c.name, image: items[0]?.image || undefined, items: items.map((t) => ({ title: t.news[0].title, href: t.news[0].href })) };
    });

  const byCategory = Object.entries(stats?.by_category ?? {}).filter(([n]) => n !== "other").sort((a, b) => b[1] - a[1]).slice(0, 6);
  const ourCategories: Category[] = pubCategories.map((c) => {
    const web = categoryByApi(c.slug);
    return { name: c.name, latest: `පුවත් ${c.count}`, href: `/category/${web?.slug ?? c.slug}` };
  });
  const apiCategories: Category[] = (
    await Promise.all(
      byCategory.map(async ([name, count]) => {
        const l = await backend<TrendList>("trends", { category: name, page_size: 1, active_only: true });
        const web = categoryByApi(name);
        return { name: web?.name ?? name.replace(/\b\w/g, (m) => m.toUpperCase()), latest: l?.items[0]?.keyword ?? `මාතෘකා ${count}`, href: `/category/${web?.slug ?? "other"}` };
      }),
    )
  ).filter((c) => c.name);
  const categories = ourCategories.length ? ourCategories : apiCategories;

  // A story shows once per block: the lead first, then the side columns, then the latest list.
  const used = new Set<string | undefined>([lead?.href]);
  const take = (cards: ArticleCardProps[], n: number) => cards.filter((c) => !used.has(c.href)).slice(0, n).map((c) => (used.add(c.href), c));
  const left = take([...ours.slice(0, 3).map((a) => pub(a, "stack")), ...withNews.slice(1, 5).map((it) => card(it, "stack"))], 2);
  const right = take(withNews.slice(1).map((it) => card(it, "compact")), 4);
  const latest = take([...ours.map((a) => pub(a, "row")), ...fallbackLatest], 4);

  return {
    updatedAt: new Date(now).toISOString(),
    source: top10 || news || stats ? "api" : "google",
    topicsTrending: stats?.active_topics ?? ranked.length,
    breaking: (breakingPage?.items ?? []).map((a) => pub(a, "row")),
    lead,
    left,
    right,
    ticker: ranked.slice(0, 8).map((it) => {
      const m = it.t.trafficLabel.match(/^(\d+)(.*)$/);
      return { label: it.t.term, value: m?.[1] ?? it.t.trafficLabel, suffix: m?.[2] || undefined, href: topicHref(it.t.term) };
    }),
    worldTrends,
    latest,
    mostRead: withNews.slice(0, 5).map((it) => ({ title: it.t.news[0].title, meta: `${it.c.name} · ${searches(it.t.trafficLabel)}`, href: it.t.news[0].href })),
    countryNews,
    categories,
    related: ranked.slice(0, 12).map((it) => ({ label: it.t.term, meta: it.c.code, href: topicHref(it.t.term) })),
  };
}

const clip = (s: string) => (s.length > 160 ? `${s.slice(0, 157).trimEnd()}…` : s);

function ago(iso: string | null | undefined, now: number) {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return "";
  return before(span(now - t));
}
