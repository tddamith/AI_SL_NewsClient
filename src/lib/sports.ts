import { cacheLife, cacheTag } from "next/cache";
import { SAMPLE, site } from "@/config/site";
import { LEAGUES, type DayKey } from "@/content/sport";
import { fetchWithin } from "@/lib/fetch-within";
import { fmtTime } from "@/lib/format";

/**
 * Live scores and timetable for /sport. Source: ESPN's public scoreboard JSON (no key; unofficial, so every call degrades to "no games").
 * One cached request per league and calendar day (1 min), merged into one board. Times are formatted in `site.timeZone`.
 * See docs/sport-page.md.
 */
export const SPORT_TAG = "sport";
const BASE = "https://site.api.espn.com/apis";

export interface Side { name: string; short: string; score?: number | string }
export interface Game {
  id: string; sport: string; league: string; status: "live" | "ft" | "upcoming"; day: DayKey; clock: string; time: string; startsAt: number;
  home: Side; away: Side; channel: string; note: string;
}
export interface StandingRow { team: string; w: string; l: string; pct: string }
export interface SportBoard { games: Game[]; standings: StandingRow[]; updated: string; ok: boolean }

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function getJson(url: string): Promise<Json | null> {
  try {
    const res = await fetchWithin(url, 5000, { headers: { accept: "application/json" } });
    return res.ok ? ((await res.json()) as Json) : null;
  } catch {
    return null;
  }
}

const ymdIn = (d: Date) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: site.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}${p.month}${p.day}`;
};

/** One league, one calendar day. Short cache: scores move every minute. */
async function leagueDay(espn: string, league: string, ymd: string): Promise<Json | null> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });
  cacheTag(SPORT_TAG);
  return getJson(`${BASE}/site/v2/sports/${espn}/${league}/scoreboard?dates=${ymd}`);
}

async function nflStandings(): Promise<StandingRow[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  cacheTag(SPORT_TAG);
  const d = await getJson(`${BASE}/v2/sports/football/nfl/standings`);
  const entries: Json[] = d?.children?.[0]?.standings?.entries ?? [];
  const stat = (e: Json, name: string) => (e.stats as Json[] | undefined)?.find((s) => s.name === name)?.displayValue ?? "–";
  return entries
    .map((e) => ({ team: String(e.team?.displayName ?? ""), w: stat(e, "wins"), l: stat(e, "losses"), pct: stat(e, "winPercent"), n: parseFloat(stat(e, "winPercent")) || 0 }))
    .sort((a, b) => b.n - a.n).slice(0, 8).filter((r) => r.team).map((r) => ({ team: r.team, w: r.w, l: r.l, pct: r.pct }));
}

function parse(ev: Json, sport: string, day: DayKey, tz: { weekday: boolean }): Game | null {
  const comp = ev.competitions?.[0];
  const cs: Json[] = comp?.competitors ?? [];
  const home = cs.find((c) => c.homeAway === "home"), away = cs.find((c) => c.homeAway === "away");
  if (!home || !away) return null;
  const state = ev.status?.type?.state;
  const status: Game["status"] = state === "in" ? "live" : state === "post" ? "ft" : "upcoming";
  const side = (c: Json): Side => {
    const t = c.team ?? c.athlete ?? {};
    const n = status === "upcoming" ? undefined : Number(c.score);
    return { name: String(t.shortDisplayName ?? t.displayName ?? "තීරණය වී නැත"), short: String(t.abbreviation ?? "").slice(0, 4), score: n !== undefined && Number.isFinite(n) ? n : c.score };
  };
  const startsAt = Date.parse(ev.date);
  const time = Number.isFinite(startsAt) ? `${tz.weekday ? `${new Intl.DateTimeFormat("si-LK", { timeZone: site.timeZone, weekday: "short" }).format(startsAt)} ` : ""}${fmtTime(new Date(startsAt).toISOString())}` : "";
  const bc = comp?.broadcasts?.[0]?.names?.[0] ?? comp?.geoBroadcasts?.[0]?.media?.shortName ?? "";
  return {
    id: String(ev.id), sport, league: String(ev.league?.abbreviation ?? ""), status, day, startsAt: Number.isFinite(startsAt) ? startsAt : 0,
    clock: status === "live" ? String(ev.status?.type?.shortDetail ?? "") : "", time, home: side(home), away: side(away), channel: String(bc),
    note: status === "live" ? String(comp?.situation?.shortDownDistanceText ?? "") : "",
  };
}

/** Everything /sport needs: today, tomorrow and the coming weekend for every configured league, plus NFL standings. */
export async function getSportBoard(): Promise<SportBoard> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });
  cacheTag(SPORT_TAG);

  const now = new Date();
  const base = new Date(`${ymdIn(now).replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3")}T12:00:00Z`);
  const at = (n: number) => new Date(base.getTime() + n * 86_400_000);
  const dow = base.getUTCDay(); // 0 Sun … 6 Sat
  const sat = (6 - dow + 7) % 7, sun = (7 - dow) % 7;
  const plan: { offset: number; day: DayKey }[] = [{ offset: 0, day: "today" }, { offset: 1, day: "tomorrow" }];
  for (const off of [sat, sun]) if (off > 1) plan.push({ offset: off, day: "weekend" });

  const jobs = LEAGUES.flatMap((l) => plan.map((p) => ({ l, p })));
  const [results, standings] = await Promise.all([
    Promise.all(jobs.map(({ l, p }) => leagueDay(l.espn, l.league, ymdIn(at(p.offset))))),
    nflStandings(),
  ]);

  if (SAMPLE && !results.some(Boolean)) return { games: sampleGames(now), standings: [], updated: fmtTime(now.toISOString()), ok: true };

  const seen = new Set<string>();
  const games: Game[] = [];
  results.forEach((r, i) => {
    const { l, p } = jobs[i];
    for (const ev of (r?.events as Json[] | undefined) ?? []) {
      const g = parse(ev, l.sport, p.day, { weekday: p.day === "weekend" });
      if (!g || seen.has(`${l.sport}:${g.id}`)) continue;
      seen.add(`${l.sport}:${g.id}`);
      games.push(g);
    }
  });
  // Today's calendar day can hold games that started yesterday evening and are still live: fine, ESPN lists them under today's date.
  games.sort((a, b) => a.startsAt - b.startsAt);
  return { games, standings, updated: fmtTime(now.toISOString()), ok: results.some(Boolean) };
}

/** Made-up teams and scores so the page can be seen without the score service. Used only in sample mode. */
function sampleGames(now: Date): Game[] {
  const game = (n: number, sport: string, league: string, status: Game["status"], day: DayKey, hours: number, home: [string, number?], away: [string, number?], clock = ""): Game => ({
    id: `sample-${n}`, sport, league, status, day, clock, startsAt: now.getTime() + hours * 3_600_000, time: fmtTime(new Date(Math.ceil(now.getTime() / 3_600_000 + hours) * 3_600_000).toISOString()),
    home: { name: home[0], short: "", score: home[1] }, away: { name: away[0], short: "", score: away[1] }, channel: "", note: "",
  });
  const A = "නියැදි කණ්ඩායම A", B = "නියැදි කණ්ඩායම B", C = "නියැදි කණ්ඩායම C", D = "නියැදි කණ්ඩායම D";
  return [
    game(1, "cricket", "නියැදි තරගාවලිය", "live", "today", -2, [A, 184], [B, 142], "18.2"),
    game(2, "football", "නියැදි ලීගය", "live", "today", -1, [C, 2], [D, 1], "67'"),
    game(3, "football", "නියැදි ලීගය", "ft", "today", -5, [A, 0], [C, 0]),
    game(4, "rugby", "නියැදි කුසලානය", "upcoming", "today", 3, [B], [D]),
    game(5, "cricket", "නියැදි තරගාවලිය", "upcoming", "tomorrow", 22, [C], [D]),
    game(6, "basketball", "නියැදි ලීගය", "upcoming", "tomorrow", 27, [A], [D]),
    game(7, "cricket", "නියැදි තරගාවලිය", "upcoming", "weekend", 96, [B], [C]),
  ];
}
