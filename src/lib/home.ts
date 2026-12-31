import { cacheLife, cacheTag } from "next/cache";
import { homeSeed, type HomeContent } from "@/content/home";
import { site } from "@/config/site";
import { before, span } from "@/lib/si";

/** Tag used by /api/revalidate to refresh the home page on demand. */
export const HOME_TAG = "home";

/**
 * Home content, cached and refreshed on a timer (see docs/content-updates.md).
 * Source order: HOME_FEED_URL (JSON matching HomeContent) → seed content.
 */
export type HomePageData = HomeContent & { editionDate: string; updatedLabel: string; /** "12 min ago", or null when there is no breaking story or it is older than 24 hours. */ breakingAgo: string | null };

export async function getHomeContent(): Promise<HomePageData> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 }); // fresh for 5 min, then rebuilt in background
  cacheTag(HOME_TAG);

  const url = process.env.HOME_FEED_URL;
  if (url) {
    try {
      const res = await fetch(url, { headers: { accept: "application/json" } });
      if (res.ok) { const c = (await res.json()) as HomeContent; return { ...c, ...stamps(c.updatedAt, c.breaking?.updatedAt) }; }
    } catch {
      /* fall through to seed so the page never breaks */
    }
  }
  return { ...homeSeed, ...stamps(homeSeed.updatedAt, homeSeed.breaking?.updatedAt) };
}

/** Date strings computed inside the cache scope. `updatedLabel` is e.g. "12:00 PM ET" for the editorial updatedAt. */
function stamps(updatedAt: string, breakingAt?: string) {
  const time = new Intl.DateTimeFormat("si-LK", { hour: "numeric", minute: "2-digit", timeZone: site.timeZone, timeZoneName: "short" }).format(new Date(updatedAt));
  return { editionDate: formatEditionDate(), updatedLabel: time, breakingAgo: breakingAt ? agoLabel(Date.parse(breakingAt)) : null };
}

/** "Thursday, Nov 26, 2026" in the site's time zone. Only call inside a "use cache" scope (Cache Components forbids bare new Date()). */
function formatEditionDate(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("si-LK", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: site.timeZone }).format(d);
}

/** "12 min ago" / "3h ago" for the breaking banner; null once it is older than a day. */
function agoLabel(t: number): string | null {
  const ms = Date.now() - t;
  return Number.isFinite(ms) && ms <= 86_400_000 ? before(span(ms)) : null;
}
