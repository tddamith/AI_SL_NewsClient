/** Copy and configuration for /money. Live values come from `src/lib/markets.ts`; news from the articles API and the trends feed. */
export interface MarketDef { symbol: string; name: string; decimals?: number; prefix?: string }

/** Yahoo Finance chart symbols shown in "Markets today". */
export const MARKETS: MarketDef[] = [
  { symbol: "^GSPC", name: "S&P 500" }, { symbol: "^IXIC", name: "Nasdaq" }, { symbol: "^DJI", name: "Dow Jones" },
  { symbol: "BZ=F", name: "බොරතෙල් - බ්‍රෙන්ට් ($)" }, { symbol: "GC=F", name: "රන් අවුන්සය ($)" }, { symbol: "BTC-USD", name: "බිට්කොයින් ($)", decimals: 0 },
  { symbol: "LKR=X", name: "ඩොලරය / රුපියල" },
];

/** Colombo Stock Exchange indices, shown first in "Markets today" — from CSE's own public (unofficial) endpoints, not Yahoo. */
export const CSE_INDICES: { endpoint: "aspiData" | "snpData"; name: string }[] = [
  { endpoint: "aspiData", name: "ASPI (කොළඹ කොටස් වෙළඳපොළ)" },
  { endpoint: "snpData", name: "S&P SL20" },
];

/** Converter currencies (ISO codes from the exchange-rate feed). */
export const CURRENCIES = ["USD", "EUR", "GBP", "INR", "LKR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const MONEY_TOPICS = [
  { label: "කොටස් වෙළඳපොළ", q: "කොටස් වෙළඳපොළ" }, { label: "ඉන්ධන මිල", q: "ඉන්ධන මිල" }, { label: "විනිමය අනුපාත", q: "විනිමය අනුපාත" }, { label: "බැංකු", q: "බැංකු" },
  { label: "රන් මිල", q: "රන් මිල" }, { label: "විදුලි බිල", q: "විදුලි බිල" }, { label: "රැකියා සහ වැටුප්", q: "රැකියා" },
];

export const moneyCopy = {
  heading: "මුදල් සහ වෙළඳපොළ", headingEm: "අද",
  metaTitle: "මුදල් සහ වෙළඳපොළ: මිල ගණන්, විනිමය අනුපාත සහ පුවත්",
  description: "අද වෙළඳපොළ මිල ගණන්, විදේශ විනිමය අනුපාත සහ මිනිසුන් සොයන මුදල් පුවත්, සරල සිංහලෙන් සහ මූලාශ්‍ර සමඟ.",
  lede: "මිල ගණන්, විනිමය අනුපාත සහ මිනිසුන් සොයන මුදල් පුවත්, සරල සිංහලෙන්.",
  crumb: "මුදල්",
  marketsH: "අද වෙළඳපොළ", marketsDown: "වෙළඳපොළ මිල ගණන් මේ මොහොතේ ලබාගත නොහැක.", delayed: (time: string) => `ප්‍රමාද දත්ත · ${time}ට යාවත්කාලීන විය`, up: "ඉහළට", down: "පහළට",
  trendH: "මුදල්", trendEm: "ප්‍රවණතා", rank: (n: number, country: string) => `මුදල් අංක ${n} · ${country}`,
  convH: "මුදල්", convEm: "පරිවර්තකය", convSource: "මධ්‍ය වෙළඳපොළ අනුපාත", amount: "මුදල", from: "සිට", to: "වෙත",
  newsH: "නවතම", newsEm: "මුදල් පුවත්", newsAll: "සියලු මුදල් පුවත්", newsMore: "තවත් මුදල් පුවත්",
  topics: "මුදල් මාතෘකා", searched: ["වැඩිපුරම", "සොයන මුදල් මාතෘකා"] as const,
  subscribe: { title: "මුදල් සාරාංශය", text: "මිල ගණන්, අනුපාත සහ ඒවායින් ඔබට ඇති බලපෑම. සතියේ දිනවල සෑම උදෑසනකම.", cta: "ලියාපදිංචි වන්න" },
  disclaimer: "මිල ගණන් ප්‍රමාද දත්ත වන අතර විනිමය අනුපාත පොදු දත්ත සේවාවල මධ්‍ය වෙළඳපොළ අනුපාත වේ. මෙය මූල්‍ය උපදෙසක් නොවේ.",
} as const;
