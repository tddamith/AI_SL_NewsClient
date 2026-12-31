import { cacheLife, cacheTag } from "next/cache";
import { backend } from "@/lib/backend";
import type { TrendList } from "@/lib/dashboard-types";
import { TRENDS_TAG } from "@/lib/country-trends";
import { topicHref } from "@/lib/topic-link";
import { YEAR } from "@/lib/year-in-search";
import { SAMPLE } from "@/config/site";
import { countryByCode } from "@/content/public";
import { sampleYear } from "@/lib/sample";

/** API category -> label shown on /2026 (the collector's fixed category list, see ai_whytrends_api trends/schemas.py). */
export const REWIND_CATEGORIES = [
  { api: "entertainment", label: "විනෝදාස්වාදය" }, { api: "sports", label: "ක්‍රීඩා" }, { api: "politics", label: "දේශපාලනය" }, { api: "business", label: "ව්‍යාපාර" },
  { api: "technology", label: "තාක්ෂණය" }, { api: "health", label: "සෞඛ්‍යය" }, { api: "science", label: "විද්‍යාව" }, { api: "other", label: "වෙනත්" },
] as const;

export interface RewindRow { rank: number; term: string; country: string; traffic: number; label: string; share: number; href: string; image?: string }
export interface RewindCategory { api: string; label: string; rows: RewindRow[] }
export interface Rewind { categories: RewindCategory[]; overall: RewindRow[]; since: string | null; topics: number }

const title = (s: string) => s.replace(/(^|\s)(\S)/g, (_, a: string, b: string) => a + b.toUpperCase());
const isYear = (iso: string) => new Date(iso).getUTCFullYear() === YEAR;

/**
 * Year in search from the collector API: GET /api/v1/trends (every topic ever collected, `active_only=false`), sorted by the
 * highest approximate-traffic bucket, filtered to topics first seen in {YEAR}, one row per keyword. Tracking only covers the
 * period since the collector started, so `since` (earliest first_seen) is shown on the page. Empty when the API is unavailable.
 */
export async function getRewind(): Promise<Rewind> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 86400 });
  cacheTag(TRENDS_TAG);
  if (SAMPLE) {
    const rows = (category?: string): RewindRow[] => sampleYear(category).slice(0, 10).map((t, i, all) => ({ rank: i + 1, term: t.keyword, country: t.country, traffic: t.approx_traffic, label: t.approx_traffic_label, share: Math.max(4, Math.round((t.approx_traffic / all[0].approx_traffic) * 100)), href: topicHref(t.keyword), image: t.image }));
    return { overall: rows(), categories: REWIND_CATEGORIES.map((c) => ({ ...c, rows: rows(c.api) })).filter((c) => c.rows.length), since: null, topics: sampleYear().length };
  }
  const fetchList = (category?: string) => backend<TrendList>("trends", { active_only: false, sort: "approx_traffic", order: "desc", page_size: 100, ...(category ? { category } : {}) });
  const [all, ...per] = await Promise.all([fetchList(), ...REWIND_CATEGORIES.map((c) => fetchList(c.api))]);

  let since: string | null = null, topics = 0;
  const rowsOf = (list: TrendList | null, n: number): RewindRow[] => {
    const seen = new Set<string>();
    const items = (list?.items ?? []).filter((t) => t.approx_traffic && isYear(t.first_seen) && !seen.has(t.keyword.toLowerCase()) && (seen.add(t.keyword.toLowerCase()), true)).slice(0, n);
    const max = items[0]?.approx_traffic ?? 1;
    return items.map((t, i) => ({ rank: i + 1, term: title(t.keyword), country: countryByCode(t.country)?.name ?? t.country, traffic: t.approx_traffic ?? 0, label: t.approx_traffic_label ?? "", share: Math.max(4, Math.round(((t.approx_traffic ?? 0) / max) * 100)), href: topicHref(t.keyword), image: t.image ?? undefined }));
  };
  for (const t of all?.items ?? []) if (isYear(t.first_seen)) { topics++; if (!since || t.first_seen < since) since = t.first_seen; }
  return { overall: rowsOf(all, 10), categories: REWIND_CATEGORIES.map((c, i) => ({ api: c.api, label: c.label, rows: rowsOf(per[i], 10) })).filter((c) => c.rows.length), since, topics };
}
