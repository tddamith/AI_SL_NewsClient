import { site } from "@/config/site";

/** Pure link builders for the marketing screens. Nothing here calls a platform API. */
export type SharePlatform = "x" | "facebook" | "linkedin" | "instagram";
export const SHARE_PLATFORMS: { id: SharePlatform; name: string }[] = [{ id: "x", name: "X" }, { id: "facebook", name: "Facebook" }, { id: "linkedin", name: "LinkedIn" }, { id: "instagram", name: "Instagram" }];

export function trackedUrl(url: string, source: SharePlatform): string {
  const u = new URL(url);
  u.search = new URLSearchParams({ utm_source: source, utm_medium: "social", utm_campaign: "article_share" }).toString();
  return u.toString();
}

/** The platform's own share window, or null when it has none (Instagram). */
export function intentUrl(platform: SharePlatform, url: string, text: string): string | null {
  const link = trackedUrl(url, platform);
  if (platform === "x") return `https://twitter.com/intent/tweet?${new URLSearchParams({ text, url: link })}`;
  if (platform === "facebook") return `https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u: link })}`;
  if (platform === "linkedin") return `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url: link })}`;
  return null;
}

/** X counts any link as 23 characters, plus the space before it. */
export const xLength = (text: string) => [...text].length + 24;

export function searchLinks(query: string): { name: string; href: string }[] {
  const q = encodeURIComponent(query);
  return [
    { name: "X", href: `https://x.com/search?q=${q}&f=live` },
    { name: "Facebook", href: `https://www.facebook.com/search/posts?q=${q}` },
    { name: "Instagram", href: `https://www.instagram.com/explore/search/keyword/?q=${q}` },
    { name: "TikTok", href: `https://www.tiktok.com/search?q=${q}` },
    { name: "YouTube", href: `https://www.youtube.com/results?search_query=${q}` },
    { name: "Reddit", href: `https://www.reddit.com/search/?q=${q}&sort=new` },
    { name: "LinkedIn", href: `https://www.linkedin.com/search/results/content/?keywords=${q}` },
  ];
}

/** "Los Angeles rain" → "#LosAngelesRain". Letters and numbers only (any script); null when nothing usable is left. */
export function hashtag(keyword: string): string | null {
  const words = keyword.normalize("NFKC").split(/[^\p{L}\p{N}\p{M}]+/u).filter(Boolean);
  const tag = words.map((w) => w[0].toLocaleUpperCase() + w.slice(1)).join("");
  return tag.length >= 3 && tag.length <= 30 && !/^\d+$/.test(tag) ? `#${tag}` : null;
}

const brandTag = hashtag(site.name) ?? "#news";

/** Up to `max` distinct hashtags from article keywords (first = most specific), always ending with the brand tag. */
export function hashtags(keywords: (string | null | undefined)[], max = 4): string[] {
  const out: string[] = [];
  for (const k of keywords) {
    const h = k ? hashtag(k) : null;
    if (h && !out.some((x) => x.toLowerCase() === h.toLowerCase())) out.push(h);
    if (out.length === max - 1) break;
  }
  return [...out, brandTag].slice(0, max);
}

/**
 * Share links for ShareBar: every platform gets the article title, the link (with utm tags so shares show up in analytics)
 * and hashtags built from the article's keywords so the post is easy to find by search on the platform.
 */
export function articleShareItems(title: string, url: string, keywords: (string | null | undefined)[]): { label: string; href: string }[] {
  const tags = hashtags(keywords);
  const line = `${title} ${tags.join(" ")}`;
  const u = (p: string) => trackedUrl(url, p as SharePlatform);
  return [
    { label: "X", href: `https://twitter.com/intent/tweet?${new URLSearchParams({ text: title, url: u("x"), hashtags: tags.map((t) => t.slice(1)).join(",") })}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u: u("facebook"), quote: title, hashtag: tags[0] })}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url: u("linkedin") })}` },
    { label: "WhatsApp", href: `https://wa.me/?${new URLSearchParams({ text: `${line} ${u("whatsapp")}` })}` },
    { label: "Telegram", href: `https://t.me/share/url?${new URLSearchParams({ url: u("telegram"), text: line })}` },
    { label: "Reddit", href: `https://www.reddit.com/submit?${new URLSearchParams({ url: u("reddit"), title })}` },
    { label: "ඊමේල්", href: `mailto:?${new URLSearchParams({ subject: title, body: `${line}\n${u("email")}` }).toString().replace(/\+/g, "%20")}` },
  ];
}
