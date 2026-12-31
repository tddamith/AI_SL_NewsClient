import { cacheLife, cacheTag } from "next/cache";
import { categoryBySlug } from "@/content/public";
import { categoryOf } from "@/lib/categorize";
import { getCountryTrends, TRENDS_TAG } from "@/lib/country-trends";
import { listArchivedTrends } from "@/lib/trend-archive";
import { site } from "@/config/site";
import { span } from "@/lib/si";

export type RangeKey = "4h" | "24h" | "7d";
const HOUR = 3_600_000;
const WINDOWS: [RangeKey, number][] = [["4h", 4 * HOUR], ["24h", 24 * HOUR], ["7d", 7 * 24 * HOUR]];
/** Longest list per time range; keeps what is sent to the browser small. */
const MAX_PER_RANGE = 150;

export interface WorldRow {
  term: string; category: { slug: string; name: string }; countries: string[]; traffic: number; trafficLabel: string;
  why: string; source: string; href: string; ago: string; ranges: RangeKey[];
}
export interface WorldTrends {
  rows: WorldRow[];
  /** Topics that started in the past 24 hours, across all countries. */
  topics: number;
  updated: string;
  byCountry: { code: string; name: string; top: string; count: number }[];
}

/**
 * One cross-country ranking: the live feed plus headlines archived after leaving it (lib/trend-archive.ts), merged by
 * search term. Ranked by the largest single-country volume, then by how many countries; volumes are never added up.
 */
export async function getWorldTrends(): Promise<WorldTrends> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 600, expire: 3600 });
  cacheTag(TRENDS_TAG);

  const live = await getCountryTrends();
  const archived = await listArchivedTrends();
  const now = Date.now();

  const topics = new Map<string, { term: string; countries: Map<string, number>; traffic: number; trafficLabel: string; publishedAt: number; news: { title: string; source: string; href: string } }>();
  const seen = [...live.flatMap((country) => country.trends.map((trend) => ({ code: country.code, trend }))), ...archived.map((a) => ({ code: a.country.code, trend: a.trend }))];
  for (const { code, trend } of seen) {
    const news = trend.news[0];
    if (!news) continue;
    const key = trend.term.toLowerCase();
    const t = topics.get(key) ?? { term: trend.term, countries: new Map<string, number>(), traffic: 0, trafficLabel: trend.trafficLabel, publishedAt: trend.publishedAt, news };
    t.countries.set(code, Math.max(t.countries.get(code) ?? 0, trend.traffic));
    // the story and figure come from the country where the topic is biggest
    if (trend.traffic > t.traffic) Object.assign(t, { traffic: trend.traffic, trafficLabel: trend.trafficLabel, news });
    t.publishedAt = Math.max(t.publishedAt, trend.publishedAt);
    topics.set(key, t);
  }

  const ranked = [...topics.values()].sort((a, b) => b.traffic - a.traffic || b.countries.size - a.countries.size || b.publishedAt - a.publishedAt);
  const picked = new Map<(typeof ranked)[number], RangeKey[]>();
  for (const [range, ms] of WINDOWS) {
    for (const t of ranked.filter((x) => now - x.publishedAt <= ms).slice(0, MAX_PER_RANGE)) picked.set(t, [...(picked.get(t) ?? []), range]);
  }

  const rows = ranked.filter((t) => picked.has(t)).map((t): WorldRow => {
    const slug = categoryOf(`${t.term} ${t.news.title}`);
    return {
      term: t.term, category: { slug, name: categoryBySlug(slug)?.name ?? slug },
      countries: [...t.countries].sort((a, b) => b[1] - a[1]).map(([code]) => code),
      traffic: t.traffic, trafficLabel: t.trafficLabel, why: t.news.title, source: t.news.source, href: t.news.href,
      ago: span(now - t.publishedAt), ranges: picked.get(t)!,
    };
  });

  return {
    rows,
    topics: ranked.filter((t) => now - t.publishedAt <= 24 * HOUR).length,
    updated: new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: site.timeZone }).format(now),
    byCountry: live.map((c) => ({ code: c.code, name: c.name, top: c.trends[0]?.term ?? "", count: c.count })),
  };
}
