import type { Metadata } from "next";
import { SAMPLE, site } from "@/config/site";

/** Absolute URL for a site path. Base comes from NEXT_PUBLIC_SITE_URL (site.url): canonicals, sitemaps and feeds all derive from it. */
export const abs = (path: string) => `${site.url}${path === "/" ? "" : path}` || site.url;

/** Default social share image (src/app/opengraph-image.tsx). A page's own `openGraph` replaces the root one, so name it again. */
export const OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: `${site.name}: ${site.tagline}` };

/**
 * og:image for a written article: its news card, else /og/story/{slug} (the featured picture cropped to 1200×630, or a
 * text card), never the raw featured picture: it can be any size, and Facebook drops link-preview images under 200px.
 */
export function shareImage(card: string | null | undefined, slug: string, title: string, featuredAlt?: string | null) {
  if (card) return { url: card, width: 1200, height: 630, alt: title };
  return { url: `/og/story/${encodeURIComponent(slug)}`, width: 1200, height: 630, alt: featuredAlt || title };
}

type ShareImage = { url: string; width: number; height: number; alt: string };

/**
 * The share image as both platforms want it: og:image with og:image:secure_url (https only), width, height and alt, and
 * twitter:image with its alt. All absolute: Next resolves og:image against metadataBase but not secure_url. Next escapes
 * every value in the HTML. Facebook reads only the server-rendered head (no JavaScript).
 */
export function socialImages(img: ShareImage) {
  const url = /^https?:\/\//.test(img.url) ? img.url : abs(img.url.startsWith("/") ? img.url : `/${img.url}`);
  return {
    og: [{ ...img, url, ...(url.startsWith("https://") ? { secureUrl: url } : {}) }],
    twitter: [{ url, alt: img.alt }],
  };
}

export const RSS_TYPES = { "application/rss+xml": [{ url: "/feed.xml", title: `${site.name}: නවතම පුවත්` }] };

/** Path with the page number: page 1 has no query (one canonical URL for the first page). */
export const pagePath = (path: string, page: number) => (page > 1 ? `${path}${path.includes("?") ? "&" : "?"}page=${page}` : path);

interface ListMeta { title: string; description: string; path: string; page?: number; pages?: number; noindex?: boolean }

/**
 * Metadata for list/collection pages: canonical (self-referencing per page), Open Graph, Twitter/X, rel prev/next,
 * and a "Page N" suffix so paginated titles/descriptions stay unique. Pages beyond the last one are noindex.
 */
export function listMetadata({ title, description, path, page = 1, pages = 1, noindex }: ListMeta): Metadata {
  const suffix = page > 1 ? ` (පිටුව ${page})` : "";
  const full = `${title}${suffix}`;
  const desc = page > 1 ? `${description} පිටුව ${page}.` : description;
  const canonical = pagePath(path, page);
  return {
    title: full, description: desc, alternates: { canonical, types: RSS_TYPES },
    ...(SAMPLE || noindex || page > pages ? { robots: { index: false, follow: true } } : {}),
    pagination: { previous: page > 1 ? pagePath(path, page - 1) : null, next: page < pages ? pagePath(path, page + 1) : null },
    openGraph: { type: "website", siteName: site.name, locale: site.locale, url: canonical, title: full, description: desc, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title: full, description: desc, images: [OG_IMAGE.url] },
  };
}

/** Adds as many live topics as fit in a ~160 character description; the base sentence is never cut. */
export function withTrending(base: string, terms: string[], max = 160): string {
  let list = "";
  for (const term of terms.filter((x) => x.trim().length > 2)) {
    const next = list ? `${list}, ${term}` : term;
    if (`${base} දැන් ජනප්‍රිය: ${next}.`.length > max) break;
    list = next;
  }
  return list ? `${base} දැන් ජනප්‍රිය: ${list}.` : base;
}

export interface Crumb { name: string; path?: string }

export function breadcrumbLd(items: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, ...(c.path ? { item: abs(c.path) } : {}) })),
  };
}

export function collectionLd(name: string, path: string, description: string, items: { name: string; path: string }[]) {
  return {
    "@type": "CollectionPage", "@id": `${abs(path)}#page`, url: abs(path), name, description, isPartOf: { "@id": `${site.url}/#website` },
    mainEntity: { "@type": "ItemList", itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: abs(it.path) })) },
  };
}

/** Clamp a ?page= value: positive integer, otherwise 1. */
export const parsePage = (v: string | string[] | undefined): number => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n >= 1 && n <= 500 ? n : 1;
};

/** XML text escaping for the feed and the news sitemap. */
export const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
