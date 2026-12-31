import { cacheLife, cacheTag } from "next/cache";
import { countries, LEAD_COUNTRY, TRENDS_PER_COUNTRY } from "@/content/countries";
import { createHash } from "node:crypto";
import type { CountryTrendsData, CountryTrend, TrendNews } from "@/components/trendline";
import { articleHref } from "@/lib/news-link";
import { getHeadline } from "@/lib/public-api";
import { getSinhalaRssTrends } from "@/lib/sinhala-rss";
import { archiveTrends, findArchivedTrend, type TrendArticle } from "@/lib/trend-archive";
import { fetchWithin } from "@/lib/fetch-within";
import { SAMPLE, site } from "@/config/site";
import { sampleTrends } from "@/lib/sample";
import { span } from "@/lib/si";

export const TRENDS_TAG = "country-trends";

/** This is a Sinhala-language site: every country's section only shows headlines actually written in Sinhala (see docs/BLUEPRINT.md §4 — most countries' trend coverage is in other languages entirely). */
const isSinhala = (s: string) => /[඀-෿]/.test(s);

/** Drop non-Sinhala headlines from every country, then drop trends left with no headline at all. */
function filterSinhala(countries: CountryTrendsData[]): CountryTrendsData[] {
  return countries.map((c) => {
    const trends = c.trends.map((t) => ({ ...t, news: t.news.filter((n) => isSinhala(n.title)) })).filter((t) => t.news.length);
    return { ...c, count: trends.length, trends };
  });
}

/**
 * Live "what's trending" per country from the public Google Trends RSS (https://trends.google.com/trending/rss?geo=XX).
 * Cached 10 min. If a country's fetch fails it comes back with `trends: []` and the page shows an empty state.
 */
export async function getCountryTrends(): Promise<CountryTrendsData[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 600, expire: 3600 });
  cacheTag(TRENDS_TAG);

  const fetchedAt = new Date();
  const all = await Promise.all(
    countries.map(async (c): Promise<CountryTrendsData> => {
      const base = { code: c.code, name: c.name, tone: c.tone, allUrl: `https://trends.google.com/trending?geo=${c.code}`, updated: colomboTime(fetchedAt) };
      if (SAMPLE) {
        const trends = sampleTrends(c.code).sort((a, b) => b.traffic - a.traffic || b.publishedAt - a.publishedAt);
        return { ...base, count: trends.length, trends };
      }
      try {
        const res = await fetchWithin(`https://trends.google.com/trending/rss?geo=${c.code}`, 6000, { headers: { accept: "application/rss+xml, text/xml" } });
        if (!res.ok) return { ...base, count: 0, trends: [] };
        const items = parseRss(await res.text(), fetchedAt.getTime());
        const sorted = items.sort((a, b) => b.traffic - a.traffic || b.publishedAt - a.publishedAt);
        return { ...base, count: items.length, trends: sorted.slice(0, TRENDS_PER_COUNTRY) };
      } catch {
        return { ...base, count: 0, trends: [] };
      }
    }),
  );
  let filtered = filterSinhala(all);
  if (!SAMPLE) {
    const extra = await getSinhalaRssTrends();
    filtered = filtered.map((c) => {
      if (c.code !== LEAD_COUNTRY || !extra.length) return c;
      const known = new Set(c.trends.flatMap((t) => t.news.map((n) => n.url)));
      const trends = [...c.trends, ...extra.filter((t) => !known.has(t.news[0].url))]
        .sort((a, b) => b.traffic - a.traffic || b.publishedAt - a.publishedAt)
        .slice(0, TRENDS_PER_COUNTRY);
      return { ...c, count: trends.length, trends };
    });
  }
  if (!SAMPLE) await archiveTrends(
    filtered.flatMap((country) => country.trends.flatMap((trend) => trend.news.map((item): [string, TrendArticle] => [trendNewsId(item.url), toArticle({ ...country, trends: [] }, trend, item)]))),
    fetchedAt.getTime(),
  );
  return filtered;
}

const toArticle = (country: CountryTrendsData, trend: CountryTrend, item: TrendNews): TrendArticle => ({ country, trend, item, image: trend.news[0]?.url === item.url ? trend.image : "" });

const colomboTime = (d: Date) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: site.timeZone }).format(d);

const decode = (s: string) =>
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi, (m, e: string) => {
    const k = e.toLowerCase();
    if (k === "amp") return "&";
    if (k === "lt") return "<";
    if (k === "gt") return ">";
    if (k === "quot") return '"';
    if (k === "apos") return "'";
    const n = k[1] === "x" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
    return Number.isFinite(n) ? String.fromCodePoint(n) : m;
  }).trim();

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : "";
};

/** "1000+" → 1000, "2M+" → 2_000_000, "500K+" → 500_000 */
function parseTraffic(s: string): number {
  const m = s.replace(/,/g, "").match(/([\d.]+)\s*([KM]?)/i);
  if (!m) return 0;
  return Math.round(parseFloat(m[1]) * (m[2].toUpperCase() === "M" ? 1_000_000 : m[2].toUpperCase() === "K" ? 1_000 : 1));
}

const fmtTraffic = (n: number) => (n >= 1_000_000 ? `${Math.round(n / 1_000_000)}M+` : n >= 1_000 ? `${Math.round(n / 1_000)}K+` : `${n}+`);

function agoLabel(from: number, to: number) {
  return span(to - from);
}

/** Stable 24-hex id for a trend news item (web-side namespace; the collector has its own ids). */
export const trendNewsId = (url: string) => createHash("sha1").update(url).digest("hex").slice(0, 24);

const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : "");

function parseRss(xml: string, now: number): CountryTrend[] {
  const out: CountryTrend[] = [];
  for (const [, body] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const title = tag(body, "title");
    if (!title) continue;
    const published = Date.parse(tag(body, "pubDate")) || now;
    const traffic = parseTraffic(tag(body, "ht:approx_traffic"));
    const news: TrendNews[] = [...body.matchAll(/<ht:news_item>([\s\S]*?)<\/ht:news_item>/g)]
      .map(([, n]) => ({ title: tag(n, "ht:news_item_title"), url: safeUrl(tag(n, "ht:news_item_url")), source: tag(n, "ht:news_item_source"), image: safeUrl(tag(n, "ht:news_item_picture")) }))
      .filter((n) => n.title && n.url)
      .map((n) => ({ ...n, href: articleHref({ id: trendNewsId(n.url), title: n.title }) }));
    out.push({
      term: title.replace(/(^|\s)(\S)/g, (_, a: string, b: string) => a + b.toUpperCase()),
      traffic, trafficLabel: fmtTraffic(traffic), publishedAt: published, ago: agoLabel(published, now),
      image: safeUrl(tag(body, "ht:picture")) || news[0]?.image || "",
      searchUrl: `https://www.google.com/search?q=${encodeURIComponent(title)}`,
      news: news.map((n) => ({ title: n.title, url: n.url, source: n.source, href: n.href })),
    });
  }
  return out;
}

/** The trend news item behind /news/{slug}: from the live feed, else the archive (`archived: true`). */
export async function getTrendArticle(id: string): Promise<(TrendArticle & { archived: boolean }) | null> {
  const all = await getCountryTrends();
  for (const country of all) {
    for (const trend of country.trends) {
      const item = trend.news.find((n) => trendNewsId(n.url) === id);
      if (item) return { ...toArticle(country, trend, item), archived: false };
    }
  }
  const old = await getArchivedArticle(id);
  if (old) return { ...old, archived: true };
  return getDbArticle(id);
}

/** Last resort: the headline saved in the database (by this site or the collector; kept forever). */
async function getDbArticle(id: string): Promise<(TrendArticle & { archived: boolean }) | null> {
  const h = await getHeadline(id);
  if (!h) return null;
  const code = h.country ?? countries[0].code;
  const c = countries.find((x) => x.code === code) ?? { code, name: new Intl.DisplayNames(["si"], { type: "region" }).of(code) ?? code, tone: "trend" as const };
  const t = h.topic;
  const term = (t?.keyword ?? h.keyword ?? h.title).replace(/(^|\s)(\S)/g, (_, a: string, b: string) => a + b.toUpperCase());
  const item: TrendNews = { title: h.title, url: h.url, source: h.source ?? "", href: articleHref({ id, title: h.title }) };
  const first = Date.parse(t?.published_at ?? h.first_seen ?? "") || Date.now();
  const trend: CountryTrend = { term, traffic: t?.approx_traffic ?? 0, trafficLabel: t?.traffic_label ?? "", publishedAt: first, ago: "", image: t?.image ?? h.image ?? "", searchUrl: `https://www.google.com/search?q=${encodeURIComponent(term)}`, news: [item] };
  const country: CountryTrendsData = { code: c.code, name: c.name, tone: c.tone, allUrl: `https://trends.google.com/trending?geo=${c.code}`, updated: "", count: 0, trends: [] };
  return { country, trend, item, image: h.image ?? t?.image ?? "", archived: true };
}

async function getArchivedArticle(id: string) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag(TRENDS_TAG);
  return findArchivedTrend(id);
}
