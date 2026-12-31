import { cacheLife, cacheTag } from "next/cache";
import { getCountryTrends, TRENDS_TAG } from "@/lib/country-trends";
import type { SportTrend } from "@/lib/sport-trends";

export type MoneyTrend = Omit<SportTrend, "sport"> & { topic: string };

/** Money vocabulary matched against the trend term and its headlines (the Google Trends feed has no category, so this is a keyword filter). */
const TOPICS: [string, RegExp][] = [
  ["ඉන්ධන", /ඉන්ධන|පෙට්‍?රල්|ඩීසල්|\b(fuel|petrol|diesel|gas prices?|oil prices?|crude|opec)\b/i],
  ["කොටස් වෙළඳපොළ", /කොටස් වෙළඳ|\b(stock|stocks|shares?|nasdaq|dow jones|s&p|wall street|market|sensex|nifty|aspi|index|ipo|earnings)\b/i],
  ["පොලිය", /පොලී අනුපාත|උද්ධමන|\b(interest rates?|inflation|fed|central bank|mortgage|rate cut|rate hike|cpi|gdp|recession|deficit|economy|economic|budget)\b/i],
  ["විනිමය", /විනිමය|ඩොලර්|රුපියල|\b(rupee|dollar|euro|pound|exchange rate|currency|forex|lkr|usd)\b/i],
  ["ක්‍රිප්ටෝ", /\b(bitcoin|crypto|ethereum|btc)\b/i],
  ["රන්", /(^|\s)රන් |\b(gold|silver|copper)\b/i],
  ["ව්‍යාපාර", /බැංකු|බදු|විදුලි බිල|වැටුප්|\b(bank|banks|tax|taxes|loan|salary|wages?|layoffs?|jobs report|unemployment|tariffs?|trade|exports?|imports?|remittances?|prices?|retail|sales|bankruptcy|merger|acquisition)\b/i],
];

/** Money trends across every tracked country (most searched first), de-duplicated by term. Cached with the country feed. */
export async function getMoneyTrends(): Promise<MoneyTrend[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 600, expire: 3600 });
  cacheTag(TRENDS_TAG, "money-trends");
  const out: MoneyTrend[] = [];
  for (const c of await getCountryTrends()) {
    for (const t of c.trends) {
      if (!t.news.length) continue;
      const text = [t.term, ...t.news.map((n) => n.title)].join(" · ");
      const topic = TOPICS.find(([, re]) => re.test(text))?.[0];
      if (!topic) continue;
      out.push({ term: t.term, country: c.name, traffic: t.traffic, trafficLabel: t.trafficLabel, ago: t.ago, image: t.image, topic, news: t.news.map((n) => ({ title: n.title, source: n.source, href: n.href, image: n.image })) });
    }
  }
  out.sort((a, b) => b.traffic - a.traffic);
  const seen = new Set<string>();
  return out.filter((t) => (seen.has(t.term.toLowerCase()) ? false : (seen.add(t.term.toLowerCase()), true)));
}
