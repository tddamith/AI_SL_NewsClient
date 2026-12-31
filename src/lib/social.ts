import { cacheLife, cacheTag } from "next/cache";
import { getCountryTrends, TRENDS_TAG } from "@/lib/country-trends";
import { topicHref } from "@/lib/topic-link";
import { fetchWithin } from "@/lib/fetch-within";

export interface SocialCard {
  id: string; platform: string; color: string; author: string; age: string; text: string; stats: string; url: string;
  story: { term: string; href: string } | null;
}

export interface YouTubeVideo { id: string; title: string; channel: string; views: string; age: string; duration: string; thumb: string; url: string; story: { term: string; href: string } | null }

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const count = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K` : String(n));
const ago = (ms: number) => { const m = Math.max(1, Math.round(ms / 60_000)); return m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`; };
const json = async <T>(url: string): Promise<T | null> => {
  try {
    const res = await fetchWithin(url, 6000, { headers: { Accept: "application/json" } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch { return null; }
};
type Base = Omit<SocialCard, "story">;

async function bluesky(): Promise<Base[]> {
  const d = await json<{ topics?: { topic?: string; displayName?: string; description?: string; link?: string }[] }>("https://public.api.bsky.app/xrpc/app.bsky.unspecced.getTrendingTopics?limit=8");
  return (d?.topics ?? []).filter((t) => (t.displayName || t.topic) && t.link?.startsWith("/profile/")).map((t) => ({
    id: `bsky${t.link}`, platform: "Bluesky", color: "#1185fe", author: (t.displayName || t.topic || "").trim(), age: "",
    text: (t.description ?? "").trim() || (t.displayName || t.topic || "").trim(), stats: "Trending now", url: `https://bsky.app${t.link}`,
  }));
}

async function mastodon(): Promise<Base[]> {
  const d = await json<{ url: string; title: string; provider_name?: string; history?: { accounts: string }[] }[]>("https://mastodon.social/api/v1/trends/links?limit=8");
  return (d ?? []).filter((l) => l.url?.startsWith("https://") && l.title).map((l) => {
    const people = (l.history ?? []).slice(0, 2).reduce((n, h) => n + Number(h.accounts || 0), 0);
    return { id: `masto${l.url}`, platform: "Mastodon", color: "#6364ff", author: l.provider_name || new URL(l.url).hostname.replace(/^www\./, ""), age: "", text: l.title.trim(), stats: people ? `${count(people)} people sharing` : "Shared now", url: l.url };
  });
}

async function hackerNews(): Promise<Base[]> {
  const ids = ((await json<number[]>("https://hacker-news.firebaseio.com/v0/topstories.json")) ?? []).slice(0, 8);
  const items = await Promise.all(ids.map((id) => json<{ id: number; title?: string; by?: string; score?: number; descendants?: number; time?: number; dead?: boolean; deleted?: boolean }>(`https://hacker-news.firebaseio.com/v0/item/${id}.json`)));
  const now = Date.now();
  return items.filter((i): i is NonNullable<typeof i> => !!i?.title && !i.dead && !i.deleted).map((i) => ({
    id: `hn${i.id}`, platform: "Hacker News", color: "#ff6600", author: i.by ?? "", age: i.time ? ago(now - i.time * 1000) : "",
    text: i.title!, stats: `${count(i.score ?? 0)} points · ${count(i.descendants ?? 0)} comments`, url: `https://news.ycombinator.com/item?id=${i.id}`,
  }));
}

/**
 * What people are sharing right now, from three public feeds that need no key (Bluesky, Mastodon, Hacker News). Where a post
 * mentions a search we track, it links to our own explainer. Platforms that are unreachable are skipped; empty hides the section.
 */
export async function getSocialCards(): Promise<SocialCard[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 1800 });
  cacheTag(TRENDS_TAG, "social");

  const [lists, countries] = await Promise.all([Promise.all([bluesky(), mastodon(), hackerNews()]), getCountryTrends()]);
  const terms = [...new Set(countries.flatMap((c) => c.trends.map((t) => t.term)))].filter((t) => t.length >= 4).sort((a, b) => b.length - a.length);
  return lists.flat().map((c) => {
    const hay = `${c.author} ${c.text}`.toLowerCase();
    const term = terms.find((x) => new RegExp(`(^|[^\\p{L}\\p{N}])${esc(x.toLowerCase())}($|[^\\p{L}\\p{N}])`, "u").test(hay));
    return { ...c, story: term ? { term, href: topicHref(term) } : null };
  });
}

const clock = (iso: string) => {
  const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return "LIVE";
  const [h, mi, se] = [Number(m[1] ?? 0), Number(m[2] ?? 0), Number(m[3] ?? 0)];
  return h ? `${h}:${String(mi).padStart(2, "0")}:${String(se).padStart(2, "0")}` : `${mi}:${String(se).padStart(2, "0")}`;
};

/**
 * YouTube's most popular videos (official Data API v3, free key in YOUTUBE_API_KEY, region in YOUTUBE_REGION, default US).
 * Empty without a key or when the quota is used up, so the home section simply has no video block.
 */
export async function getYouTubeTrending(): Promise<YouTubeVideo[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 7200 });
  cacheTag(TRENDS_TAG, "social");

  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return [];
  const region = /^[A-Z]{2}$/.test(process.env.YOUTUBE_REGION ?? "") ? process.env.YOUTUBE_REGION! : "US";
  const d = await json<{ items?: { id: string; snippet?: { title?: string; channelTitle?: string; publishedAt?: string; thumbnails?: Record<string, { url: string }> }; statistics?: { viewCount?: string }; contentDetails?: { duration?: string } }[] }>(
    `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails&chart=mostPopular&regionCode=${region}&maxResults=5&key=${encodeURIComponent(key)}`);
  const countries = await getCountryTrends();
  const terms = [...new Set(countries.flatMap((c) => c.trends.map((t) => t.term)))].filter((t) => t.length >= 4).sort((a, b) => b.length - a.length);
  const now = Date.now();
  return (d?.items ?? []).filter((v) => v.id && v.snippet?.title).map((v) => {
    const title = v.snippet!.title!;
    const th = v.snippet!.thumbnails ?? {};
    const hay = title.toLowerCase();
    const term = terms.find((x) => new RegExp(`(^|[^\\p{L}\\p{N}])${esc(x.toLowerCase())}($|[^\\p{L}\\p{N}])`, "u").test(hay));
    const a = Date.parse(v.snippet!.publishedAt ?? "");
    return {
      id: v.id, title, channel: v.snippet!.channelTitle ?? "", views: count(Number(v.statistics?.viewCount ?? 0)), age: a ? `${ago(now - a)} ago` : "",
      duration: clock(v.contentDetails?.duration ?? ""), thumb: (th.maxres ?? th.high ?? th.medium)?.url ?? "", url: `https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}`,
      story: term ? { term, href: topicHref(term) } : null,
    };
  });
}
