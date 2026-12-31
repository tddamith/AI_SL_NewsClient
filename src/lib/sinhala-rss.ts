import { cacheLife, cacheTag } from "next/cache";
import { createHash } from "node:crypto";
import type { CountryTrend } from "@/components/trendline";
import { articleHref } from "@/lib/news-link";
import { fetchWithin } from "@/lib/fetch-within";
import { span } from "@/lib/si";

/**
 * Direct Sinhala-language publisher feeds, merged into Sri Lanka's trends in country-trends.ts: Google Trends alone
 * surfaces very few Sinhala headlines for Sri Lanka (see docs/BLUEPRINT.md §"Sources"), so this fills the gap with
 * real published Sinhala stories, each shown as its own single-story "trend" so it gets a full card.
 * Each publisher is fetched independently (one failing source doesn't drop the others) and results are cached for
 * an hour — Lankadeepa's robots.txt sets `Crawl-delay: 3600`, so nothing here should poll more often than that.
 */
export const SINHALA_RSS_TAG = "sinhala-rss";

const SOURCES = [
  { name: "Ada Derana", url: "https://sinhala.adaderana.lk/rss.php" },
  { name: "BBC Sinhala", url: "https://feeds.bbci.co.uk/sinhala/rss.xml" },
  { name: "Lankadeepa", url: "https://www.lankadeepa.lk/rss/latest_news/1" },
  { name: "Divaina", url: "https://divaina.lk/feed/" },
  { name: "Dinamina", url: "https://www.dinamina.lk/feed/" },
  { name: "Silumina", url: "https://www.silumina.lk/feed" },
  { name: "Siyatha News", url: "https://www.siyathanews.lk/feed" },
  { name: "Mawbima", url: "https://mawbima.lk/feed" },
] as const;

/** Per-publisher cap, so one large feed can't crowd out the others. */
const PER_SOURCE_MAX = 10;

const isSinhala = (s: string) => /[඀-෿]/.test(s);
const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : "");

/** Same algorithm as `trendNewsId` in country-trends.ts (not imported, to avoid a circular import) — same url, same id. */
const stableId = (url: string) => createHash("sha1").update(url).digest("hex").slice(0, 24);

const decode = (s: string) =>
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi, (m, e: string) => {
    const k = e.toLowerCase();
    if (k === "amp") return "&";
    if (k === "lt") return "<";
    if (k === "gt") return ">";
    if (k === "quot") return '"';
    if (k === "apos") return "'";
    const n = k[1] === "x" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
    return Number.isFinite(n) ? String.fromCodePoint(n) : m;
  }).trim();

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : "";
};

/**
 * Some of these sites fall back to a stock per-category image (seen on Dinamina: "pro001.jpg" for every
 * "ප්‍රාදේශීය පුවත්" — provincial news — story with no photo of its own, "spt001-1.jpg" likewise for sport) when an
 * article has no photo. That's not a picture of the article, so treat a short "letters-then-digits" filename
 * (after stripping an upload-size or dedup suffix) as generic and skip it — real uploads here are always named
 * longer than this, a timestamp, a hash, or a sequential "image-N".
 */
function looksGeneric(url: string): boolean {
  const file = (url.split("/").pop() ?? "").replace(/\.[a-z]+$/i, "");
  const stem = file.replace(/-\d+x\d+$/i, "").replace(/-\d+$/, "");
  return /^[a-z]{2,6}\d{1,4}$/i.test(stem);
}

/**
 * A photo straight from the feed, when the publisher includes one — `<media:thumbnail>` (BBC), or an `<img>` inside
 * description/content:encoded (the WordPress-based sources). Ada Derana's and Divaina's feeds carry no image at all,
 * so those cards fall back to the placeholder; we don't scrape the article page itself to find one.
 */
function firstImage(body: string): string {
  const thumb = body.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i);
  if (thumb) return safeUrl(thumb[1]);
  const html = `${tag(body, "description")} ${tag(body, "content:encoded")}`;
  const img = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  const url = img ? safeUrl(img[1]) : "";
  return url && !looksGeneric(url) ? url : "";
}

/**
 * The feed's own section label (e.g. "ක්‍රීඩා"). Some sites (Mawbima) list a generic English WordPress tag
 * ("Highlights", "RECENT") before the real Sinhala section, so prefer the first Sinhala one when there's a choice.
 * BBC and Lankadeepa give no categories at all.
 */
function firstCategory(body: string): string {
  const cats = [...body.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/g)].map((m) => decode(m[1])).filter(Boolean);
  return cats.find(isSinhala) ?? cats[0] ?? "";
}

/**
 * A short teaser from the feed's own `<description>` — never the full article (docs/BLUEPRINT.md: "never copy its
 * text"). Strips the WordPress "The post … appeared first on …" trailer and any markup, and drops it entirely when
 * it's empty or just repeats the title (Ada Derana's `description` is always the headline again).
 */
function excerptOf(body: string, title: string): string {
  const text = tag(body, "description").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const withoutTrailer = text.replace(/The post .*? appeared first on .*?\.?\s*$/i, "").trim();
  if (!withoutTrailer || withoutTrailer === title) return "";
  return withoutTrailer.length > 180 ? `${withoutTrailer.slice(0, 179)}…` : withoutTrailer;
}

interface RawItem { title: string; url: string; source: string; publishedAt: number; image: string; category: string; excerpt: string }

function parseFeed(xml: string, source: string, now: number): RawItem[] {
  const out: RawItem[] = [];
  for (const [, body] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const title = tag(body, "title");
    const url = safeUrl(tag(body, "link"));
    if (!title || !url || !isSinhala(title)) continue;
    const publishedAt = Date.parse(tag(body, "pubDate")) || now;
    out.push({ title, url, source, publishedAt, image: firstImage(body), category: firstCategory(body), excerpt: excerptOf(body, title) });
    if (out.length >= PER_SOURCE_MAX) break;
  }
  return out;
}

/**
 * `term` is read everywhere as the trending keyword — the worldwide ticker, category kickers, search's related topics,
 * `/trending/worldwide/<slug>` routing, the keyword-research list — never as a publisher name. So this is a short lead-in
 * from the headline itself (its real topic), not `item.source`; the publisher only ever appears as `news[0].source`.
 */
const shortTerm = (title: string) => {
  const words = title.split(/\s+/).slice(0, 6).join(" ");
  return words.length < title.length ? `${words}…` : words;
};

/** One single-story "trend" per headline, so each renders as a full card alongside the real Google Trends items. We link to the
 * original story either way (see docs/BLUEPRINT.md: "never copy its text or photos" — the text here is just the headline, not the article). */
const toTrend = (item: RawItem, now: number): CountryTrend => ({
  term: shortTerm(item.title), traffic: 0, trafficLabel: "", publishedAt: item.publishedAt, ago: span(now - item.publishedAt),
  image: item.image, searchUrl: item.url,
  news: [{
    title: item.title, url: item.url, source: item.source, href: articleHref({ id: stableId(item.url), title: item.title }),
    category: item.category || undefined, excerpt: item.excerpt || undefined,
  }],
});

/** Fetched fresh, then cached for an hour (see the module note on Lankadeepa's crawl-delay). */
export async function getSinhalaRssTrends(): Promise<CountryTrend[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 7200 });
  cacheTag(SINHALA_RSS_TAG);

  const now = Date.now();
  const lists = await Promise.all(
    SOURCES.map(async ({ name, url }): Promise<RawItem[]> => {
      try {
        const res = await fetchWithin(url, 6000, { headers: { accept: "application/rss+xml, text/xml" } });
        return res.ok ? parseFeed(await res.text(), name, now) : [];
      } catch {
        return [];
      }
    }),
  );

  const seen = new Set<string>();
  return lists.flat()
    .filter((item) => (seen.has(item.url) ? false : (seen.add(item.url), true)))
    .sort((a, b) => b.publishedAt - a.publishedAt)
    .map((item) => toTrend(item, now));
}
