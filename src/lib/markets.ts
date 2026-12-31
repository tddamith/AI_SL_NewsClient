import { cacheLife, cacheTag } from "next/cache";
import { CSE_INDICES, CURRENCIES, MARKETS, type Currency } from "@/content/money";
import { SAMPLE } from "@/config/site";
import { fetchWithin } from "@/lib/fetch-within";
import { fmtDate, fmtTime } from "@/lib/format";

/**
 * Live market quotes (Yahoo Finance's public chart endpoint, plus CSE's own public endpoint for the Sri Lankan
 * indices — Yahoo Finance doesn't carry the Colombo Stock Exchange) and exchange rates (open.er-api.com). All keyless
 * and unofficial/free-tier: every call degrades to empty so /money never breaks. See docs/money-page.md.
 */
export const MARKETS_TAG = "markets";

export interface Quote { symbol: string; name: string; value: string; change: number; up: boolean; changeLabel: string }
export interface Markets { quotes: Quote[]; updated: string }
export interface Rates { base: "USD"; rates: Record<Currency, number>; updated: string }

async function quote(symbol: string, name: string, decimals?: number): Promise<{ q: Quote; at: number } | null> {
  try {
    const res = await fetchWithin(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`, 5000, { headers: { "user-agent": "Mozilla/5.0", accept: "application/json" } });
    if (!res.ok) return null;
    const m = ((await res.json()) as { chart?: { result?: { meta: { regularMarketPrice: number; chartPreviousClose: number; regularMarketTime: number } }[] } }).chart?.result?.[0]?.meta;
    if (!m || !Number.isFinite(m.regularMarketPrice) || !m.chartPreviousClose) return null;
    const change = ((m.regularMarketPrice - m.chartPreviousClose) / m.chartPreviousClose) * 100;
    const d = decimals ?? 2;
    return { at: m.regularMarketTime * 1000, q: { symbol, name, value: m.regularMarketPrice.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }), change, up: change >= 0, changeLabel: `${change >= 0 ? "+" : ""}${change.toFixed(2)}%` } };
  } catch {
    return null;
  }
}

/** CSE's own public (unofficial) index endpoint — a flat `{value, change, percentage, timestamp}`, not Yahoo's chart shape. */
async function cseQuote(endpoint: (typeof CSE_INDICES)[number]["endpoint"], name: string): Promise<{ q: Quote; at: number } | null> {
  try {
    const res = await fetchWithin(`https://www.cse.lk/api/${endpoint}`, 5000, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" } });
    if (!res.ok) return null;
    const d = (await res.json()) as { value?: number; percentage?: number; timestamp?: number };
    if (!Number.isFinite(d.value)) return null;
    const change = d.percentage ?? 0;
    return { at: d.timestamp ?? Date.now(), q: { symbol: endpoint, name, value: d.value!.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), change, up: change >= 0, changeLabel: `${change >= 0 ? "+" : ""}${change.toFixed(2)}%` } };
  } catch {
    return null;
  }
}

/** Round, made-up figures so the page can be seen without the price services. Used only in sample mode. */
const sampleQuote = (symbol: string, name: string, value: string, change: number): Quote => ({ symbol, name, value, change, up: change >= 0, changeLabel: `${change >= 0 ? "+" : ""}${change.toFixed(2)}%` });
const SAMPLE_MARKETS: Markets = {
  updated: "09:00",
  quotes: [
    sampleQuote(CSE_INDICES[0].endpoint, CSE_INDICES[0].name, "11,500.00", 0.3), sampleQuote(CSE_INDICES[1].endpoint, CSE_INDICES[1].name, "3,400.00", -0.2),
    ...MARKETS.map((m, i) => sampleQuote(m.symbol, m.name, ["1,000.00", "2,000.00", "3,000.00", "50.00", "1,500.00", "10,000", "300.00"][i], [0.5, 1, -0.5, -1, 0.75, 2, 0.1][i])),
  ],
};
const SAMPLE_RATES: Rates = { base: "USD", rates: { USD: 1, EUR: 0.9, GBP: 0.8, INR: 80, LKR: 300 }, updated: "නියැදි අගයන්" };

export async function getMarkets(): Promise<Markets> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 1800 });
  cacheTag(MARKETS_TAG);
  const [cse, yahoo] = await Promise.all([
    Promise.all(CSE_INDICES.map((c) => cseQuote(c.endpoint, c.name))),
    Promise.all(MARKETS.map((m) => quote(m.symbol, m.name, m.decimals))),
  ]);
  const got = [...cse, ...yahoo].filter((x): x is NonNullable<typeof x> => !!x);
  if (!got.length && SAMPLE) return SAMPLE_MARKETS;
  const latest = Math.max(0, ...got.map((g) => g.at));
  const updated = latest ? fmtTime(new Date(latest).toISOString()) : "";
  return { quotes: got.map((g) => g.q), updated };
}

export async function getRates(): Promise<Rates | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
  cacheTag(MARKETS_TAG);
  try {
    const res = await fetchWithin("https://open.er-api.com/v6/latest/USD", 5000);
    if (!res.ok) return SAMPLE ? SAMPLE_RATES : null;
    const d = (await res.json()) as { result?: string; rates?: Record<string, number>; time_last_update_unix?: number };
    if (d.result !== "success" || !d.rates) return null;
    const rates = Object.fromEntries(CURRENCIES.map((c) => [c, c === "USD" ? 1 : d.rates![c]])) as Record<Currency, number>;
    if (CURRENCIES.some((c) => !Number.isFinite(rates[c]))) return null;
    return { base: "USD", rates, updated: d.time_last_update_unix ? fmtDate(new Date(d.time_last_update_unix * 1000).toISOString()) : "" };
  } catch {
    return SAMPLE ? SAMPLE_RATES : null;
  }
}
