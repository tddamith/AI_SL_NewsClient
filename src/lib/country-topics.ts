import { getCountryTrends } from "@/lib/country-trends";
import { getTrending } from "@/lib/public-api";

export interface CountryTopic { keyword: string; approx_traffic_label: string | null; news_count: number }

/** A country's active topics: the news API's list, else (for the countries the web feed covers) the live Google Trends feed. */
export async function getCountryTopics(code: string): Promise<{ items: CountryTopic[]; note: string }> {
  const api = await getTrending(code);
  if (api?.items.length) return { items: api.items, note: api.traffic_note };
  const feed = (await getCountryTrends()).find((c) => c.code === code);
  return { items: (feed?.trends ?? []).map((t) => ({ keyword: t.term, approx_traffic_label: t.trafficLabel, news_count: t.news.length })), note: "" };
}
