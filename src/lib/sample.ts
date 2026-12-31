import { SAMPLE } from "@/config/site";
import type { CountryTrend } from "@/components/trendline";
import { countries as tracked } from "@/content/countries";
import { CATEGORIES, categoryByApi, countryByCode } from "@/content/public";
import { sampleStories, type SampleStory } from "@/content/sample";
import type { Section, StoryContent } from "@/content/stories";
import type { ArticleCardData } from "@/lib/public-api";
import { plain, searches, span } from "@/lib/si";

/**
 * Sample mode: while no API address is set (config/site.ts SAMPLE), these functions answer in the same shapes as the API and
 * the trends feed, so every page can be seen working. Call them only inside a cached function or a request (they read the clock).
 */
const HOUR = 3_600_000;
const SOURCE = "නියැදි පුවත";
const at = (s: SampleStory) => Date.now() - s.hoursAgo * HOUR;
const image = (s: SampleStory) => `/img/sample/${s.image}.jpg`;
const label = (n: number) => (n >= 1_000_000 ? `${n / 1_000_000}M+` : n >= 1_000 ? `${n / 1_000}K+` : `${n}+`);
const categoryName = (s: SampleStory) => categoryByApi(s.category)?.name ?? s.category;
/** Every fourth story also trends in a second country, so the worldwide pages have something to compare. */
const alsoIn = (s: SampleStory, i: number) => (i % 4 === 0 ? tracked[(tracked.findIndex((c) => c.code === s.country) + 2) % tracked.length].code : "");

const card = (s: SampleStory): ArticleCardData => {
  const iso = new Date(at(s)).toISOString();
  return {
    slug: s.slug, headline: s.title, excerpt: s.excerpt, category: categoryName(s), category_slug: s.category, country: s.country, language: "si", published_at: iso, updated_at: iso,
    tags: s.tags, featured_image: { url: image(s), alt: s.term }, reading_minutes: 2, breaking: Boolean(s.breaking),
  };
};

/** The public API's answers (lib/public-api.ts get()). Unknown paths answer null, as when the API has nothing. */
export function samplePublic(path: string, p: Record<string, string | number | boolean | undefined>): unknown {
  const newest = [...sampleStories].sort((a, b) => a.hoursAgo - b.hoursAgo);
  const count = <K extends string>(key: (s: SampleStory) => K) => newest.reduce((m, s) => m.set(key(s), (m.get(key(s)) ?? 0) + 1), new Map<K, number>());
  switch (path) {
    case "articles": {
      const words = plain(String(p.q ?? "")).split(/\s+/).filter(Boolean);
      const hits = newest.filter((s) => (!p.category || s.category === p.category) && (!p.country || s.country === p.country) && (!p.breaking || s.breaking) && (!p.tag || s.tags.includes(String(p.tag)))
        && words.every((w) => plain([s.title, s.term, s.excerpt, ...s.tags].join(" ")).includes(w)));
      const size = Number(p.page_size ?? 12), page = Number(p.page ?? 1);
      return { items: hits.slice((page - 1) * size, page * size).map(card), total: hits.length, page, page_size: size, pages: Math.max(1, Math.ceil(hits.length / size)) };
    }
    case "categories": {
      const n = count((s) => s.category);
      return { items: CATEGORIES.filter((c) => n.has(c.api)).map((c) => ({ slug: c.api, name: c.name, count: n.get(c.api) })) };
    }
    case "countries":
      return { items: [...count((s) => s.country)].map(([code, n]) => ({ code, name: countryByCode(code)?.name ?? code, count: n })) };
    case "seo/keywords":
      return { items: sampleStories.slice(0, Number(p.limit ?? 30)).map((s) => ({ keyword: s.term, slug: s.slug, countries: [s.country], approx_traffic: s.traffic, traffic_label: label(s.traffic), headline_count: 1, category: s.category })) };
    default:
      return null;
  }
}

/** One country's list in the shape of the live trends feed (lib/country-trends.ts). */
export function sampleTrends(code: string): CountryTrend[] {
  return sampleStories.flatMap((s, i): CountryTrend[] => {
    const second = alsoIn(s, i) === code;
    if (s.country !== code && !second) return [];
    const traffic = second ? s.traffic / 10 : s.traffic;
    return [{
      term: s.term, traffic, trafficLabel: label(traffic), publishedAt: at(s), ago: span(Date.now() - at(s)), image: image(s), searchUrl: "/search",
      news: [{ title: s.title, url: "", source: SOURCE, href: `/news/${s.slug}`, image: image(s) }],
    }];
  });
}

const SECTIONS: Record<string, Section> = { business: "money", sports: "sport" };

export function sampleArticles(): StoryContent[] {
  if (!SAMPLE) return [];
  return sampleStories.map((s) => {
    const iso = new Date(at(s)).toISOString();
    const near = [...sampleStories.filter((x) => x !== s && x.category === s.category), ...sampleStories.filter((x) => x !== s && x.category !== s.category && x.country === s.country)].slice(0, 4);
    return {
      slug: s.slug, sample: true, section: SECTIONS[s.category] ?? (s.category as Section), region: countryByCode(s.country)?.name, tone: "trend",
      title: s.title, seoTitle: s.title, keyword: s.term, dek: s.excerpt, volume: searches(label(s.traffic)), trendNote: searches(label(s.traffic)),
      publishedAt: iso, updatedAt: iso, readTime: "විනාඩි 2ක කියවීමක්", author: "පුවත් අංශය", leadLabel: s.term, leadCaption: "නියැදි රූපයකි.",
      why: { summary: s.excerpt, reasons: s.reasons, meta: "" },
      facts: [{ value: label(s.traffic), label: `“${s.term}” සඳහා සෙවුම් (නියැදි අගයක්)` }, { value: String(s.reasons.length), label: "ප්‍රධාන හේතු" }],
      body: [...s.body.map((text) => ({ type: "p" as const, text })), { type: "h2", text: s.tipsTitle }, { type: "ul", items: s.tips }],
      sources: [{ name: "නියැදි මූලාශ්‍රයකි", note: "සැබෑ පුවතක මෙහි මුල් වාර්තාවලට සබැඳි පෙන්වයි" }],
      relatedKeywords: near.map((x) => ({ label: x.term, value: label(x.traffic) })), related: near.map((x) => x.slug),
      categoryName: categoryName(s), categorySlug: categoryByApi(s.category)?.slug, country: s.country, language: "si", tags: s.tags, image: { url: image(s), alt: s.term },
    };
  });
}

/** The year page's lists: every sample story, biggest first. */
export const sampleYear = (category?: string) =>
  sampleStories.filter((s) => !category || s.category === category).sort((a, b) => b.traffic - a.traffic)
    .map((s) => ({ keyword: s.term, country: countryByCode(s.country)?.name ?? s.country, approx_traffic: s.traffic, approx_traffic_label: label(s.traffic), image: image(s) }));
