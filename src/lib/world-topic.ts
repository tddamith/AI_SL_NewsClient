import { cacheLife, cacheTag } from "next/cache";
import type { CountryTrend, CountryTrendsData, TrendNews } from "@/components/trendline";
import { COUNTRIES } from "@/content/public";
import { backend } from "@/lib/backend";
import { getCountryTrends, trendNewsId, TRENDS_TAG } from "@/lib/country-trends";
import type { TrendDetail, TrendList } from "@/lib/dashboard-types";
import { articleHref } from "@/lib/news-link";
import { archiveTrends, listArchivedTrends, type TrendArticle } from "@/lib/trend-archive";
import { topicSlug } from "@/lib/topic-link";

export interface WorldTopic {
  term: string; image: string;
  countries: { code: string; name: string; trafficLabel: string }[];
  stories: { title: string; source: string; href: string; image: string }[];
}

const MAX_STORIES = 12;
const MAX_COLLECTOR_DETAILS = 2;
const titleCase = (s: string) => s.replace(/(^|\s)(\S)/g, (_, a: string, b: string) => a + b.toUpperCase());
const countryName = (code: string) => COUNTRIES.find((c) => c.code === code)?.name ?? new Intl.DisplayNames(["si"], { type: "region" }).of(code) ?? code;

/**
 * The collector tracks more countries than the web feed, so ask it when the site has nothing on a keyword.
 * It allows 60 requests a minute for the whole site: one search and at most two details. Null = it did not answer.
 */
async function fromCollector(slug: string): Promise<TrendDetail[] | null> {
  const list = await backend<TrendList>("trends", { q: slug.replace(/-/g, " "), active_only: false, hours: 168, page_size: 50 });
  if (!list) return null;
  const hits = list.items.filter((t) => topicSlug(t.keyword) === slug && /^[A-Z]{2}$/.test(t.country) && t.news_count > 0).sort((a, b) => (b.approx_traffic ?? 0) - (a.approx_traffic ?? 0));
  const details = await Promise.all(hits.slice(0, MAX_COLLECTOR_DETAILS).map((t) => backend<TrendDetail>(`trends/${t.id}`)));
  return hits.length && details.every((d) => !d) ? null : details.filter((d): d is TrendDetail => !!d);
}

/** Everything known about one trending search: where it is trending and the reporting behind it. Null when nothing is. */
export async function getWorldTopic(slug: string): Promise<WorldTopic | null> {
  "use cache";
  cacheTag(TRENDS_TAG, `topic-${slug}`);

  const live = await getCountryTrends();
  const archived = await listArchivedTrends();
  const now = Date.now();
  const local = [
    ...live.flatMap((country) => country.trends.map((trend) => ({ country, trend }))),
    ...archived.map((a) => ({ country: a.country, trend: a.trend })),
  ].filter(({ trend }) => topicSlug(trend.term) === slug);
  const answer = local.some(({ trend }) => trend.news.length) ? [] : await fromCollector(slug);
  // try again soon when the collector was busy, instead of keeping an empty page
  cacheLife(answer ? { stale: 60, revalidate: 600, expire: 3600 } : { stale: 30, revalidate: 60, expire: 3600 });
  const collected = answer ?? [];

  // collector rows in the feed's shape, so their headlines get /news pages like any other
  const extra = collected.map((d): { country: CountryTrendsData; trend: CountryTrend } => {
    const news: TrendNews[] = d.news.filter((n) => n.title && n.url && /^https?:\/\//i.test(n.url)).map((n) => ({ title: n.title!, url: n.url!, source: n.source ?? "", href: articleHref({ id: trendNewsId(n.url!), title: n.title }) }));
    return {
      country: { code: d.country, name: countryName(d.country), tone: "trend", allUrl: "", updated: "", count: 0, trends: [] },
      trend: { term: titleCase(d.keyword), traffic: d.approx_traffic ?? 0, trafficLabel: d.approx_traffic_label ?? "", publishedAt: Date.parse(d.published_at ?? d.first_seen) || now, ago: "", image: d.image ?? d.news.find((n) => n.image)?.image ?? "", searchUrl: "", news },
    };
  });

  const matches = [...local, ...extra.filter(({ trend }) => topicSlug(trend.term) === slug)];
  if (!matches.length) return null;

  await archiveTrends(extra.flatMap(({ country, trend }) => trend.news.map((item): [string, TrendArticle] => [trendNewsId(item.url), { country, trend, item, image: "" }])), now);

  const countries = new Map<string, { code: string; name: string; trafficLabel: string; traffic: number }>();
  const stories = new Map<string, WorldTopic["stories"][number]>();
  for (const { country, trend } of matches) {
    if (trend.traffic >= (countries.get(country.code)?.traffic ?? 0)) countries.set(country.code, { code: country.code, name: country.name, trafficLabel: trend.trafficLabel, traffic: trend.traffic });
    trend.news.forEach((n, i) => { if (!stories.has(n.href)) stories.set(n.href, { title: n.title, source: n.source, href: n.href, image: i === 0 ? trend.image : "" }); });
  }

  return {
    term: matches[0].trend.term,
    image: matches.find((m) => m.trend.image)?.trend.image ?? "",
    countries: [...countries.values()].sort((a, b) => b.traffic - a.traffic).map(({ code, name, trafficLabel }) => ({ code, name, trafficLabel })),
    stories: [...stories.values()].slice(0, MAX_STORIES),
  };
}
