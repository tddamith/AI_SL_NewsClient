import type { FeedHeadProps } from "@/components/trendline";

/** Country sections on the home page, in display order. `code` is the Google Trends `geo`. */
export const countries: { code: string; name: string; tone: NonNullable<FeedHeadProps["tone"]> }[] = [
  { code: "LK", name: "ශ්‍රී ලංකාව", tone: "trend" },
  { code: "IN", name: "ඉන්දියාව", tone: "sport" },
  { code: "AE", name: "එක්සත් අරාබි එමීර් රාජ්‍යය", tone: "sky" },
  { code: "AU", name: "ඕස්ට්‍රේලියාව", tone: "navy" },
  { code: "GB", name: "එක්සත් රාජධානිය", tone: "fresh" },
  { code: "US", name: "එක්සත් ජනපදය", tone: "sky" },
];

/** Trends kept per country from the feed (1 lead + the rest). All are sent to the page; only some are shown at first. */
export const TRENDS_PER_COUNTRY = 30;
/** Trends visible in each country section on first load (the #1 lead + rows). Minimum 6. */
export const TRENDS_INITIAL = 6;
/** Trends revealed each time the reader scrolls to the end of a section. */
export const TRENDS_BATCH = 6;

/** The lead country (Sri Lanka) gets a bigger first load and reveals more per scroll than the other sections. */
export const LEAD_COUNTRY = "LK";
export const LEAD_TRENDS_INITIAL = TRENDS_INITIAL * 2;
export const LEAD_TRENDS_BATCH = TRENDS_BATCH * 2;
