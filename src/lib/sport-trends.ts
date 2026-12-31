import { cacheLife, cacheTag } from "next/cache";
import { getCountryTrends, TRENDS_TAG } from "@/lib/country-trends";

export interface SportTrend {
  term: string; country: string; traffic: number; trafficLabel: string; ago: string; image: string; sport: string;
  news: { title: string; source: string; href: string; image?: string }[];
}

/** Sport vocabulary: matched against the term and its news headlines/sources. The Google Trends feed has no category, so this is a keyword filter. */
const SPORTS: [string, RegExp][] = [
  ["ක්‍රිකට්", /ක්‍?රිකට්|DRS|\b(cricket|odi|t20i?|test match|ipl|bbl|wicket|innings|batter|bowler|cricinfo|cricbuzz|icc)\b/i],
  ["පාපන්දු", /පාපන්දු|\b(premier league|la liga|bundesliga|serie a|champions league|fifa|uefa|striker|goalkeeper|midfielder|football club|soccer|mls)\b|\bfc\b/i],
  ["පැසිපන්දු", /පැසිපන්දු|\b(nba|wnba|basketball|lakers|celtics|warriors)\b/i],
  ["ඇමරිකානු පාපන්දු", /\b(nfl|quarterback|touchdown|super bowl|super bowl)\b/i],
  ["ටෙනිස්", /ටෙනිස්|\b(tennis|atp|wta|wimbledon|grand slam|us open|australian open)\b/i],
  ["රග්බි", /රග්බි|රගර්|\b(rugby|six nations|all blacks|springboks)\b/i],
  ["චෙස්", /චෙස්|\b(chess|fide|grandmaster)\b/i],
  ["බේස්බෝල්", /\b(mlb|baseball|world series)\b/i],
  ["හොකී", /\b(nhl|hockey)\b/i],
  ["මෝටර් රථ ධාවනය", /\b(formula 1|f1|grand prix|motogp|nascar)\b/i],
  ["ගොල්ෆ්", /\b(golf|pga|masters)\b/i],
  ["සටන් ක්‍රීඩා", /\b(ufc|boxing|wwe|wrestling)\b/i],
];
const SPORT_SOURCES = /\b(espn|cricinfo|cricbuzz|sky sports|bbc sport|the athletic|sports illustrated|goal\.com|fox sports|nbc sports|cbs sports|talksport)\b/i;
/** Words that mean the term is an event, team or query rather than a person. */
const NOT_PERSON = /\b(vs?|fc|cf|cup|league|match|score|scores|live|final|game|games|series|test|odi|t20|nba|nfl|ipl|bbl|results?|schedule|standings|news|today|tickets|stream|channel|highlights|tour|world|championship|open|trophy|stadium|team|squad|rankings?|draft|odds|prediction|cricket|football|soccer|rugby|tennis|basketball|baseball|hockey|golf|boxing|club)\b/i;

const sportOf = (term: string, headlines: string[], sources: string[]): string | null => {
  const text = [term, ...headlines].join(" · ");
  for (const [name, re] of SPORTS) if (re.test(text)) return name;
  return sources.some((s) => SPORT_SOURCES.test(s)) ? "ක්‍රීඩා" : null;
};

/** Looks like a person's name: 2-3 plain words, no event/team words, no digits. Latin letters only: Sinhala phrases cannot be told apart from names this way. */
const looksLikePlayer = (term: string) => {
  const w = term.trim().split(/\s+/);
  return !/[\u0d80-\u0dff]/.test(term) && w.length >= 2 && w.length <= 3 && w.every((x) => /^[\p{L}'.-]+$/u.test(x)) && !NOT_PERSON.test(term);
};

/** Sport trends across every tracked country (best first), de-duplicated by term. Cached with the country feed. */
export async function getSportTrends(): Promise<{ trends: SportTrend[]; players: SportTrend[] }> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 600, expire: 3600 });
  cacheTag(TRENDS_TAG, "sport-trends");

  const seen = new Set<string>();
  const trends: SportTrend[] = [];
  const countries = await getCountryTrends();
  for (const c of countries) {
    for (const t of c.trends) {
      const sport = sportOf(t.term, t.news.map((n) => n.title), t.news.map((n) => n.source));
      if (!sport || !t.news.length) continue;
      trends.push({ term: t.term, country: c.name, traffic: t.traffic, trafficLabel: t.trafficLabel, ago: t.ago, image: t.image, sport, news: t.news.map((n) => ({ title: n.title, source: n.source, href: n.href, image: n.image })) });
    }
  }
  trends.sort((a, b) => b.traffic - a.traffic);
  const unique = trends.filter((t) => (seen.has(t.term.toLowerCase()) ? false : (seen.add(t.term.toLowerCase()), true)));
  return { trends: unique, players: unique.filter((t) => looksLikePlayer(t.term)) };
}
