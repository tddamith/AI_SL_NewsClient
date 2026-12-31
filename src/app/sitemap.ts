import type { MetadataRoute } from "next";
import { CATEGORIES, COUNTRIES } from "@/content/public";
import { SAMPLE, site } from "@/config/site";
import { getCategoryFeed } from "@/lib/category-feed";
import { getCountryTrends } from "@/lib/country-trends";
import { getHomeContent } from "@/lib/home";
import { getCategories, getCountries, getSitemapItems, getTrendingCountries } from "@/lib/public-api";
import { getAllStories, storyPath } from "@/lib/stories";

/** Home, list pages that have content, every published article. lastModified follows the article's real update time. Unchanged static pages carry no lastModified. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (SAMPLE) return [];
  const [home, stories, published, cats, countries, trending, feed, tech, entertainment] = await Promise.all([getHomeContent(), getAllStories(), getSitemapItems(), getCategories(), getCountries(), getTrendingCountries(), getCountryTrends(), getCategoryFeed("technology"), getCategoryFeed("entertainment")]);
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();
  const add = (e: MetadataRoute.Sitemap[number]) => { if (!entries.has(e.url)) entries.set(e.url, e); };

  add({ url: site.url, lastModified: new Date(home.updatedAt), changeFrequency: "hourly", priority: 1 });
  add({ url: `${site.url}/news`, changeFrequency: "hourly", priority: 0.9 });
  add({ url: `${site.url}/money`, changeFrequency: "hourly", priority: 0.8 });
  add({ url: `${site.url}/sport`, changeFrequency: "hourly", priority: 0.8 });
  add({ url: `${site.url}/trending`, changeFrequency: "hourly", priority: 0.8 });
  add({ url: `${site.url}/trending/worldwide`, changeFrequency: "hourly", priority: 0.8 });
  add({ url: `${site.url}/2026`, changeFrequency: "daily", priority: 0.7 });
  const empty = new Set([...(tech.trends.length ? [] : ["tech"]), ...(entertainment.trends.length ? [] : ["entertainment"])]);
  for (const h of ["tech", "entertainment", "weather", "science"]) if (!empty.has(h)) add({ url: `${site.url}/${h}`, changeFrequency: "hourly", priority: 0.7 });
  for (const h of ["how-it-works", "about", "editorial-policy", "corrections", "privacy", "terms", "data-deletion", "contact"]) add({ url: `${site.url}/${h}`, changeFrequency: "yearly", priority: 0.3 });
  for (const c of cats) { const web = CATEGORIES.find((x) => x.api === c.slug); if (web) add({ url: `${site.url}/category/${web.slug}`, changeFrequency: "hourly", priority: 0.6 }); }
  for (const c of countries) if (COUNTRIES.some((x) => x.code === c.code)) add({ url: `${site.url}/country/${c.code.toLowerCase()}`, changeFrequency: "daily", priority: 0.6 });
  for (const c of [...trending, ...feed.filter((x) => x.trends.length)]) add({ url: `${site.url}/trending/${c.code.toLowerCase()}`, changeFrequency: "hourly", priority: 0.5 });
  for (const a of published) add({ url: `${site.url}/news/${a.slug}`, lastModified: new Date(a.updated_at), changeFrequency: "daily", priority: 0.8, ...(a.image?.startsWith("https://") ? { images: [a.image] } : {}) });
  for (const s of stories) if (!s.sample) add({ url: `${site.url}${storyPath(s)}`, lastModified: new Date(s.updatedAt), changeFrequency: "hourly", priority: 0.8, ...(s.image?.url.startsWith("https://") ? { images: [s.image.url] } : {}) });
  return [...entries.values()];
}
