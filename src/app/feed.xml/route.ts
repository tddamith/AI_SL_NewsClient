import { publicCopy as t } from "@/content/public";
import { site } from "@/config/site";
import { getArticles } from "@/lib/public-api";
import { xml } from "@/lib/seo";

/** RSS 2.0 feed of the 30 newest published articles (excerpts only: readers click through for the full story). */
export async function GET() {
  const page = await getArticles({ page_size: 30 });
  const items = page?.items ?? [];
  const newest = items.reduce((m, a) => Math.max(m, Date.parse(a.updated_at) || 0), 0);
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">\n<channel>\n` +
    `  <title>${xml(`${site.name}: ${t.rss.title}`)}</title>\n  <link>${xml(site.url)}</link>\n  <description>${xml(t.rss.description)}</description>\n  <language>si</language>\n` +
    (newest ? `  <lastBuildDate>${new Date(newest).toUTCString()}</lastBuildDate>\n` : "") +
    `  <atom:link href="${xml(`${site.url}/feed.xml`)}" rel="self" type="application/rss+xml"/>\n` +
    items.map((a) => `  <item>\n    <title>${xml(a.headline)}</title>\n    <link>${xml(`${site.url}/news/${a.slug}`)}</link>\n    <guid isPermaLink="true">${xml(`${site.url}/news/${a.slug}`)}</guid>\n    <pubDate>${new Date(a.published_at).toUTCString()}</pubDate>\n    <category>${xml(a.category)}</category>\n    <description>${xml(a.excerpt)}</description>\n  </item>`).join("\n") +
    `\n</channel>\n</rss>\n`;
  return new Response(body, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
