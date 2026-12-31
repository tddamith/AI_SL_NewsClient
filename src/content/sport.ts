import type { FixtureTeam } from "@/components/trendline";

/** Copy and configuration for /sport. Data comes from `src/lib/sports.ts` (live scores) and the public articles API (news). */
export interface SportDef { key: string; label: string; short: string; tone: NonNullable<FixtureTeam["tone"]> }

/** Sports shown as tabs. Only sports that currently have games in the window are listed. */
export const SPORTS: SportDef[] = [
  { key: "cricket", label: "ක්‍රිකට්", short: "CR", tone: "sport" },
  { key: "football", label: "පාපන්දු", short: "FB", tone: "trend" },
  { key: "basketball", label: "පැසිපන්දු", short: "BB", tone: "fresh" },
  { key: "rugby", label: "රග්බි", short: "RG", tone: "sky" },
  { key: "americanfootball", label: "ඇමරිකානු පාපන්දු", short: "AF", tone: "navy" },
];
export const sportByKey = (key: string) => SPORTS.find((s) => s.key === key);

/** ESPN public scoreboard leagues (path `sports/{espn sport}/{league}`). Add a league here to cover it. */
export const LEAGUES: { sport: string; espn: string; league: string }[] = [
  { sport: "football", espn: "soccer", league: "eng.1" },
  { sport: "football", espn: "soccer", league: "esp.1" },
  { sport: "football", espn: "soccer", league: "ger.1" },
  { sport: "football", espn: "soccer", league: "ita.1" },
  { sport: "football", espn: "soccer", league: "uefa.champions" },
  { sport: "basketball", espn: "basketball", league: "nba" },
  { sport: "americanfootball", espn: "football", league: "nfl" },
  { sport: "cricket", espn: "cricket", league: "8044" },
  { sport: "rugby", espn: "rugby", league: "270557" },
];

export const DAYS = [{ key: "today", label: "අද" }, { key: "tomorrow", label: "හෙට" }, { key: "weekend", label: "මේ සති අන්තය" }] as const;
export type DayKey = (typeof DAYS)[number]["key"];

export const sportCopy = {
  title: "සජීවී ක්‍රීඩා", heading: "සජීවී ක්‍රීඩා", headingEm: "ලකුණු සහ තරග",
  metaTitle: "ක්‍රීඩා: සජීවී ලකුණු, ප්‍රතිඵල සහ කාලසටහන",
  description: "ක්‍රිකට්, පාපන්දු, රග්බි, පැසිපන්දු සජීවී ලකුණු, ප්‍රතිඵල සහ තරග කාලසටහන, ඒ පිටුපස ඇති පුවත් සමඟ.",
  lede: "සජීවී ලකුණු, ප්‍රතිඵල සහ සම්පූර්ණ කාලසටහන · සෑම විනාඩියකට වරක් යාවත්කාලීන වේ · ශ්‍රී ලංකා වේලාවෙන්",
  crumb: "ක්‍රීඩා", all: "සියලු ක්‍රීඩා", choose: "ක්‍රීඩාව තෝරන්න", chooseDay: "දිනය තෝරන්න", sidebar: "ක්‍රීඩා",
  liveNow: (n: number) => `සජීවී තරග ${n}`, live: "සජීවී", games: (n: number) => `තරග ${n}`, updated: (time: string) => `${time}ට යාවත්කාලීන විය`,
  trendingH: "ක්‍රීඩා", trendingEm: "ප්‍රවණතා", allNews: "සියලු ක්‍රීඩා පුවත්", moreNews: "තවත් ක්‍රීඩා පුවත්",
  newsH: "ක්‍රීඩා", newsEm: "පුවත්", newsSub: "ක්‍රීඩා ගැන මේ මොහොතේ මිනිසුන් සොයන දේ",
  playersH: "ජනප්‍රියම", playersEm: "ක්‍රීඩකයන්", playersSub: "වැඩිපුරම සොයන ක්‍රීඩකයන්, Google Trends ඇසුරෙන්",
  searchedH: ["ක්‍රීඩා", "සෙවුම්"] as const,
  liveH: "සජීවී", liveEm: "ලකුණු", noLive: (sport: string) => `මේ මොහොතේ සජීවී ${sport ? `${sport} ` : ""}තරග නොමැත. ඊළඟ තරගය පහත කාලසටහනේ ඇත.`,
  ttH: "තරග", ttEm: "කාලසටහන", noFixtures: (sport: string, day: string) => `${day} ${sport ? `${sport} ` : ""}තරග නොමැත.`,
  nflH: "ඇමරිකානු", nflEm: "පාපන්දු", nflAll: "සියලු NFL තරග", nflStandings: "ලකුණු සටහන · AFC", nflScores: "ලකුණු", nflNext: "ඊළඟ තරග", team: "කණ්ඩායම", w: "ජය", l: "පරාජය", pct: "%",
  feedDown: "සජීවී ලකුණු මේ මොහොතේ ලබාගත නොහැක. විනාඩියකින් නැවත උත්සාහ කරන්න.",
  note: "ලකුණු සහ කාලසටහන් ලැබෙන්නේ පොදු ක්‍රීඩා දත්ත සේවාවකිනි. ඒවා විනාඩියක් දෙකක් ප්‍රමාද විය හැක. සියලු වේලාවන් ශ්‍රී ලංකා වේලාවෙනි.",
  promo: { title: "තරගයක්වත් මඟ නොහරින්න", text: "ක්‍රීඩා ඇතුළු වැඩිපුරම සොයන පුවත්, සතියේ දිනවල සෑම උදෑසනකම ඔබේ ඊමේල් වෙත.", cta: "ලියාපදිංචි වන්න" },
} as const;
