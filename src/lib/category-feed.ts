import { cacheLife, cacheTag } from "next/cache";
import type { ArticleCardProps, TickerItem, TrendingItem } from "@/components/trendline";
import { categoryByApi, countryByCode } from "@/content/public";
import { backend } from "@/lib/backend";
import { categoryOf } from "@/lib/categorize";
import { getCountryTrends, TRENDS_TAG } from "@/lib/country-trends";
import type { TrendDetail, TrendList } from "@/lib/dashboard-types";
import { topicHref } from "@/lib/topic-link";
import { fetchWithin } from "@/lib/fetch-within";
import { before, searches, span } from "@/lib/si";

export interface CategoryTrend { rank: string; term: string; meta: string; href: string }
export interface FeaturedTrend { rank: string; term: string; traffic: string; image?: string; top: { title: string; url: string; source: string }; more: { title: string; url: string; source: string }[] }
export interface CategoryFeed {
  /** ISO time this feed was built (for dateModified). */
  updatedAt: string;
  featured: FeaturedTrend[];
  lead: { image?: string; kicker: string; emphasis: string; excerpt: string; href: string } | null;
  left: ArticleCardProps[];
  right: ArticleCardProps[];
  trends: CategoryTrend[];
  latest: ArticleCardProps[];
  mostRead: TrendingItem[];
  ticker: TickerItem[];
}

const parseTraffic = (label: string) => { const m = label.match(/^(\d+)(.*)$/); return { value: m?.[1] ?? "↑", suffix: m?.[2] || undefined }; };

/**
 * Same blocks from the public Google Trends feed (every tracked country, sorted into categories by keyword), for when the
 * collector API is down or has no active topics. Story links stay on our own /news pages.
 */
async function fromGoogleFeed(slug: string): Promise<CategoryFeed> {
  type Row = { c: Awaited<ReturnType<typeof getCountryTrends>>[number]; t: Awaited<ReturnType<typeof getCountryTrends>>[number]["trends"][number] };
  const seen = new Set<string>();
  const rows: Row[] = (await getCountryTrends())
    .flatMap((c) => c.trends.map((t) => ({ c, t })))
    .filter(({ t }) => t.news.length > 0 && categoryOf(`${t.term} ${t.news[0].title}`) === slug)
    .sort((a, b) => b.t.traffic - a.t.traffic || b.t.publishedAt - a.t.publishedAt)
    .filter(({ t }) => (seen.has(t.term.toLowerCase()) ? false : (seen.add(t.term.toLowerCase()), true)));
  const first = (r: Row) => r.t.news[0];
  const card = (r: Row, variant: ArticleCardProps["variant"]): ArticleCardProps => ({ variant, kicker: r.t.term, title: first(r).title, href: first(r).href, date: `${searches(r.t.trafficLabel)} · ${before(r.t.ago)}`, image: r.t.image || undefined, imageAlt: r.t.term });
  const withPhoto = [...rows].sort((a, b) => Number(!!b.t.image) - Number(!!a.t.image));
  const lead = withPhoto[0];
  const rest = withPhoto.slice(1);
  const stories = (r: Row) => r.t.news.map((n) => ({ title: n.title, url: n.href, source: n.source }));
  return {
    updatedAt: new Date().toISOString(),
    featured: withPhoto.slice(0, 2).map((r, i) => ({ rank: `#${i + 1}`, term: r.t.term, traffic: r.t.trafficLabel, image: r.t.image || undefined, top: stories(r)[0], more: stories(r).slice(1, 4) })),
    lead: lead ? { image: lead.t.image || undefined, kicker: `${lead.c.name} · ${searches(lead.t.trafficLabel)}`, emphasis: lead.t.term, excerpt: `${first(lead).title} · ${first(lead).source}`, href: first(lead).href } : null,
    left: rest.slice(0, 2).map((r) => card(r, "stack")),
    right: rest.slice(2, 6).map((r) => card(r, "compact")),
    trends: rows.slice(0, 8).map((r, i) => ({ rank: String(i + 1).padStart(2, "0"), term: r.t.term, href: topicHref(r.t.term), meta: `${r.c.name} · ${searches(r.t.trafficLabel)}` })),
    latest: [...rows].sort((a, b) => b.t.publishedAt - a.t.publishedAt).slice(0, 6).map((r) => ({ ...card(r, "row"), kicker: r.t.term, date: `${first(r).source} · ${before(r.t.ago)}`, excerpt: undefined })),
    mostRead: rows.slice(0, 5).map((r) => ({ title: first(r).title, meta: r.t.term, href: first(r).href })),
    ticker: rows.slice(0, 8).map((r) => ({ label: r.t.term, ...parseTraffic(r.t.trafficLabel), href: topicHref(r.t.term) })),
  };
}

const title = (s: string) => s.replace(/(^|\s)(\S)/g, (_, a: string, b: string) => a + b.toUpperCase());

/**
 * A section page's content (Tech, Sport, Money...) from the collector API: the category's active trends, then the news behind the top ones.
 * `category` is the backend's category key (technology, sports, business, ...). Returns empty blocks when the API is off or has nothing.
 */
export async function getCategoryFeed(category: string, queries: string[] = []): Promise<CategoryFeed> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag("category-feed", TRENDS_TAG, `category-${category || queries.join("-")}`);

  // The collector API has no images, so borrow the photo of the same trend from Google's public trends feed for the trend's country (matched by term, then by story URL).
  const photos = new Map<string, string>();
  // A category key, or (for sections the backend has no category for, like weather) a set of search words merged together.
  const lists = queries.length
    ? await Promise.all(queries.map((q) => backend<TrendList>("trends", { q, active_only: true, page_size: 30 })))
    : [await backend<TrendList>("trends", { category, active_only: true, page_size: 60 })];
  // Search matches substrings ("rain" is inside "Ukraine"), so keep whole-word matches only, and only real search trends (GDELT phrases are headlines).
  const words = queries.length ? new RegExp(`\\b(${queries.join("|")})`, "i") : null;
  const byId = new Map(lists.flatMap((l) => l?.items ?? []).filter((t) => !words || (words.test(t.keyword) && t.sources.includes("google_trends"))).map((t) => [t.id, t]));
  const list: TrendList | null = byId.size ? ({ items: [...byId.values()] } as TrendList) : null;
  const codes = [...new Set((list?.items ?? []).map((t) => t.country))].filter((c) => /^[A-Z]{2}$/.test(c));
  await Promise.all(codes.map(async (code) => {
    try {
      const res = await fetchWithin(`https://trends.google.com/trending/rss?geo=${code}`, 6000);
      if (!res.ok) return;
      for (const [, body] of (await res.text()).matchAll(/<item>([\s\S]*?)<\/item>/g)) {
        const term = body.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.replace(/<!\[CDATA\[|\]\]>/g, "").trim().toLowerCase();
        const pics = [...body.matchAll(/<ht:(?:picture|news_item_picture)>\s*(https?:[^<\s]+)\s*<\/ht:/g)].map((m) => m[1].replace(/&amp;/g, "&"));
        if (!term || !pics[0]) continue;
        photos.set(term, pics[0]);
        for (const [, u] of body.matchAll(/<ht:news_item_url>\s*(https?:[^<\s]+)\s*<\/ht:news_item_url>/g)) photos.set(u.replace(/&amp;/g, "&"), pics[0]);
      }
    } catch { /* no photo for this country: cards fall back to the placeholder */ }
  }));
  const photoOf = (d: TrendDetail) => d.image || (photos.get(d.keyword.toLowerCase()) ?? d.news.map((n) => (n.url ? photos.get(n.url) : undefined)).find(Boolean));

  const seen = new Set<string>();
  const items = (list?.items ?? [])
    .sort((a, b) => (b.approx_traffic ?? 0) - (a.approx_traffic ?? 0) || Date.parse(b.published_at ?? "") - Date.parse(a.published_at ?? ""))
    .filter((t) => (seen.has(t.keyword.toLowerCase()) ? false : (seen.add(t.keyword.toLowerCase()), true)));

  const now = Date.now();
  const ago = (iso: string | null) => {
    const t = iso ? Date.parse(iso) : NaN;
    return Number.isFinite(t) ? before(span(now - t)) : "";
  };

  const details = (await Promise.all(items.filter((t) => t.news_count > 0).slice(0, 10).map((t) => backend<TrendDetail>(`trends/${t.id}`)))).filter((d): d is TrendDetail => !!d && d.news.length > 0);
  const story = (d: TrendDetail) => d.news.find((n) => n.title && n.url)!;
  // Trends with a photo lead the page (stable sort keeps the traffic order within each group).
  const usable = details.filter((d) => d.news.some((n) => n.title && n.url)).sort((a, b) => Number(!!photoOf(b)) - Number(!!photoOf(a)));
  const card = (d: TrendDetail, variant: ArticleCardProps["variant"]): ArticleCardProps => ({
    variant, kicker: title(d.keyword), title: story(d).title!, href: story(d).url!, date: [searches(d.approx_traffic_label), ago(d.published_at)].filter(Boolean).join(" · "),
    image: story(d).image || photoOf(d), imageAlt: d.keyword,
  });

  // Nothing from the collector (down, or no active topics): use the Google Trends feed instead of an empty page.
  const webSlug = queries.length ? "weather" : categoryByApi(category)?.slug; // word searches are only used by the weather pages
  if (!usable.length && webSlug) return fromGoogleFeed(webSlug);

  const lead = usable[0];
  const stories = (d: TrendDetail) => d.news.filter((n) => n.title && n.url).map((n) => ({ title: n.title!, url: n.url!, source: n.source ?? "" }));
  return {
    updatedAt: new Date().toISOString(),
    featured: [...usable].sort((a, b) => Number(!!photoOf(b)) - Number(!!photoOf(a)) || (b.approx_traffic ?? 0) - (a.approx_traffic ?? 0)).slice(0, 2).map((d, i) => ({
      rank: `#${i + 1}`, term: title(d.keyword), traffic: d.approx_traffic_label ?? "", image: photoOf(d), top: stories(d)[0], more: stories(d).slice(1, 4),
    })),
    lead: lead ? { image: photoOf(lead), kicker: `${countryByCode(lead.country)?.name ?? lead.country} · ${searches(lead.approx_traffic_label)}`, emphasis: title(lead.keyword), excerpt: `${story(lead).title} · ${story(lead).source ?? ""}`, href: story(lead).url! } : null,
    left: usable.slice(1, 3).map((d) => card(d, "stack")),
    right: usable.slice(3, 7).map((d) => card(d, "compact")),
    trends: items.slice(0, 8).map((t, i) => ({ rank: String(i + 1).padStart(2, "0"), term: title(t.keyword), href: topicHref(t.keyword), meta: `${countryByCode(t.country)?.name ?? t.country}${t.approx_traffic_label ? ` · ${searches(t.approx_traffic_label)}` : ""}` })),
    latest: [...usable].sort((a, b) => Date.parse(b.published_at ?? "") - Date.parse(a.published_at ?? "")).slice(0, 6)
      .map((d) => ({ variant: "row" as const, kicker: title(d.keyword), title: story(d).title!, href: story(d).url!, date: `${story(d).source ?? ""} · ${ago(d.published_at)}`, excerpt: undefined, image: story(d).image || photoOf(d), imageAlt: d.keyword })),
    mostRead: usable.slice(0, 5).map((d) => ({ title: story(d).title!, meta: title(d.keyword), href: story(d).url! })),
    ticker: items.slice(0, 8).map((t) => { const m = (t.approx_traffic_label ?? "").match(/^(\d+)(.*)$/); return { label: title(t.keyword), value: m?.[1] ?? "↑", suffix: m?.[2] || undefined, href: topicHref(t.keyword) }; }),
  };
}
