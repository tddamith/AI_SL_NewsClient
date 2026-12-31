import { cacheLife, cacheTag } from "next/cache";
import type { TickerItem } from "@/components/trendline";
import { fetchWithin } from "@/lib/fetch-within";

/**
 * Trending keywords related to a story's topic.
 *
 * Provider-agnostic: set TRENDS_API_URL to any endpoint that returns related/rising queries, with `{q}` where the topic goes
 * (e.g. a Google Trends proxy such as SerpApi `https://serpapi.com/search.json?engine=google_trends&data_type=RELATED_QUERIES&q={q}&geo=US`).
 * Optional TRENDS_API_KEY is sent as `Authorization: Bearer …`. If unset, slow or malformed, the story's own seed keywords are used.
 */
export type RelatedKeyword = TickerItem;

export async function getRelatedKeywords(slug: string, keyword: string, fallback: RelatedKeyword[]): Promise<{ items: RelatedKeyword[]; source: "api" | "seed" }> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 900, expire: 3600 });
  cacheTag("trends", `trends-${slug}`);

  const tpl = process.env.TRENDS_API_URL;
  if (tpl) {
    try {
      const key = process.env.TRENDS_API_KEY;
      const res = await fetchWithin(tpl.replace("{q}", encodeURIComponent(keyword)), 4000, {
        headers: { accept: "application/json", ...(key ? { authorization: `Bearer ${key}` } : {}) }
      });
      if (res.ok) {
        const items = normalize(await res.json(), keyword);
        if (items.length) return { items, source: "api" };
      }
    } catch {
      /* fall through to seed */
    }
  }
  return { items: fallback, source: "seed" };
}

type Raw = string | { query?: string; keyword?: string; label?: string; title?: string; volume?: string | number; value?: string | number; extracted_value?: number };

/** Accepts: string[], {keywords|queries|related|items: Raw[]}, or SerpApi {related_queries:{rising|top: Raw[]}}. */
function normalize(json: unknown, topic: string): RelatedKeyword[] {
  const j = json as Record<string, unknown>;
  const rq = j?.related_queries as { rising?: Raw[]; top?: Raw[] } | undefined;
  const list = (Array.isArray(json) ? json : (j?.keywords ?? j?.queries ?? j?.related ?? j?.items ?? [...(rq?.rising ?? []), ...(rq?.top ?? [])])) as Raw[];
  const seen = new Set<string>([topic.toLowerCase()]);
  const out: RelatedKeyword[] = [];
  for (const r of Array.isArray(list) ? list : []) {
    const label = typeof r === "string" ? r : r.query ?? r.keyword ?? r.label ?? r.title;
    if (!label || seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    const v = typeof r === "string" ? undefined : r.volume ?? r.extracted_value ?? r.value;
    const { value, suffix } = compact(v);
    out.push({ label: label.charAt(0).toUpperCase() + label.slice(1), value, suffix });
    if (out.length === 8) break;
  }
  return out;
}

function compact(v: unknown): { value: string; suffix?: string } {
  if (typeof v === "number") {
    if (v >= 1_000_000) return { value: String(Math.round(v / 1_000_000)), suffix: "M+" };
    if (v >= 1_000) return { value: String(Math.round(v / 1_000)), suffix: "K+" };
    return { value: String(v), suffix: "%" }; // Google Trends "rising" values are % growth
  }
  return { value: typeof v === "string" && v ? v : "↑" };
}
