import { site } from "@/config/site";
import { getAllStories, storyPath } from "@/lib/stories";

const LINKS: [path: string, label: string][] = [
  ["/news", "Latest news (Sinhala)"],
  ["/trending", "Trending searches"],
  ["/trending/worldwide", "Trending worldwide: one ranking across the tracked countries"],
  ["/sport", "Sport"],
  ["/money", "Money"],
  ["/tech", "Tech"],
  ["/entertainment", "Entertainment"],
  ["/weather", "Weather"],
  ["/science", "Science"],
  ["/how-it-works", "How to use the site and where the data comes from"],
  ["/about", "About"],
  ["/editorial-policy", "Editorial policy"],
  ["/corrections", "Corrections"],
  ["/sitemap.xml", "Sitemap"],
  ["/feed.xml", "RSS feed"],
];

const one = (t: string) => t.replace(/\s+/g, " ").trim();

/** /llms.txt: a plain-text guide to the site for AI assistants, with the latest published articles so they can be found and cited directly. */
export async function GET() {
  const links = LINKS.map(([path, label]) => `- [${label}](${site.url}${path})`).join("\n");
  const stories = (await getAllStories().catch(() => [])).filter((s) => !s.sample).slice(0, 50);
  const articles = stories.map((s) => `- [${one(s.title)}](${site.url}${storyPath(s)}): ${one(s.dek)} (updated ${s.updatedAt.slice(0, 10)})`).join("\n");
  const body = `# ${site.name}\n\n> ${site.description}\n\nEvery article explains why a topic is trending, links the sources it was built from, and shows its publication and update dates. You may quote and summarise with a link back to the article. Machine-readable feeds: [RSS](${site.url}/feed.xml), [news sitemap](${site.url}/news-sitemap.xml), [sitemap](${site.url}/sitemap.xml).\n\n## Pages\n\n${links}\n${articles ? `\n## Latest articles\n\n${articles}\n` : ""}`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=900, stale-while-revalidate=3600" } });
}
