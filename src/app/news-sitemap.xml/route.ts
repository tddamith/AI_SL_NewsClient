import { SAMPLE, site } from "@/config/site";
import { getRecentArticles } from "@/lib/public-api";
import { xml } from "@/lib/seo";

/**
 * Google News sitemap. Eligible only: articles published within the last 48 hours (Google ignores older ones), max 1000 URLs.
 * Contains nothing but published articles, so drafts and scheduled articles can never appear.
 */
export async function GET() {
  const items = (SAMPLE ? [] : await getRecentArticles(48)).slice(0, 1000);
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n` +
    items.map((a) => `  <url>\n    <loc>${xml(`${site.url}/news/${a.slug}`)}</loc>\n    <news:news>\n      <news:publication>\n        <news:name>${xml(site.name)}</news:name>\n        <news:language>${xml((a.language || "si").slice(0, 2))}</news:language>\n      </news:publication>\n      <news:publication_date>${xml(a.published_at)}</news:publication_date>\n      <news:title>${xml(a.headline)}</news:title>\n    </news:news>\n  </url>`).join("\n") +
    `\n</urlset>\n`;
  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
