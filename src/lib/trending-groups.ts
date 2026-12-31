import { cacheLife, cacheTag } from "next/cache";
import { categoryByApi, categoryBySlug } from "@/content/public";
import { categoryOf } from "@/lib/categorize";
import { getCountryTrends, TRENDS_TAG } from "@/lib/country-trends";
import { getArticles, PUBLIC_TAG } from "@/lib/public-api";

export interface TopKeyword { term: string; country: string; code: string; trafficLabel: string; traffic: number }
export interface GroupItem { title: string; href: string; source: string; image?: string; term: string; trafficLabel: string; country: string; traffic: number }
export interface CategoryGroup { slug: string; name: string; items: GroupItem[] }

const PER_GROUP = 4;

/**
 * Top keywords across every tracked country, and today's top trending stories grouped by category.
 * Stories = published articles (public API, by category) + the top headline of each live trend, ranked by search volume.
 * Used by the /search landing state and the suggest API. Cached with the country feed.
 */
export async function getTrendingGroups(): Promise<{ keywords: TopKeyword[]; groups: CategoryGroup[] }> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 600, expire: 3600 });
  cacheTag(TRENDS_TAG, PUBLIC_TAG, "trending-groups");

  const [countries, api] = await Promise.all([getCountryTrends(), getArticles({ page_size: 40 })]);
  const keywords: TopKeyword[] = [];
  const buckets = new Map<string, GroupItem[]>();
  const add = (slug: string, it: GroupItem) => { const l = buckets.get(slug) ?? []; l.push(it); buckets.set(slug, l); };
  const seenTerm = new Set<string>(), seenTitle = new Set<string>();

  for (const c of countries) {
    for (const t of c.trends) {
      if (!seenTerm.has(t.term.toLowerCase())) { seenTerm.add(t.term.toLowerCase()); keywords.push({ term: t.term, country: c.name, code: c.code, trafficLabel: t.trafficLabel, traffic: t.traffic }); }
      const n = t.news[0];
      if (!n || seenTitle.has(n.title.toLowerCase())) continue;
      seenTitle.add(n.title.toLowerCase());
      add(categoryOf(`${t.term} ${n.title}`), { title: n.title, href: n.href, source: n.source, image: n.image || t.image || undefined, term: t.term, trafficLabel: t.trafficLabel, country: c.name, traffic: t.traffic });
    }
  }
  // Published stories lead their category (they are editor-approved), ahead of trend headlines.
  const published = new Map<string, GroupItem[]>();
  for (const a of api?.items ?? []) {
    const slug = categoryByApi(a.category_slug)?.slug ?? "world";
    const l = published.get(slug) ?? [];
    l.push({ title: a.headline, href: `/news/${a.slug}`, source: a.category, image: a.featured_image?.url, term: a.category, trafficLabel: "", country: a.country, traffic: Number.MAX_SAFE_INTEGER });
    published.set(slug, l);
  }

  const slugs = new Set([...buckets.keys(), ...published.keys()]);
  const groups: CategoryGroup[] = [...slugs].map((slug) => ({
    slug, name: categoryBySlug(slug)?.name ?? slug,
    items: [...(published.get(slug) ?? []), ...(buckets.get(slug) ?? []).sort((a, b) => b.traffic - a.traffic)].filter((it, i, all) => all.findIndex((x) => x.href === it.href) === i).slice(0, PER_GROUP),
  })).filter((g) => g.items.length)
    .sort((a, b) => b.items.reduce((s, i) => s + Math.min(i.traffic, 1e7), 0) - a.items.reduce((s, i) => s + Math.min(i.traffic, 1e7), 0));

  return { keywords: keywords.sort((a, b) => b.traffic - a.traffic).slice(0, 14), groups };
}
