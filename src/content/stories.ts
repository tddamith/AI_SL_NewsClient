import type { TickerItem } from "@/components/trendline";

/** Body blocks for a story. JSX lays them out (docs/story-page.md); copy lives here or in the story feed. */
export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "quote"; text: string; cite?: string }
  | { type: "figure"; label: string; caption: string }
  | { type: "gallery"; labels: string[]; caption: string }
  /** Sanitised HTML (<p>, <h2>, <h3>, <ul>, <ol>, <li>, <strong>, <em>, <a>, <blockquote>): research-based articles from the publishing API. Re-sanitised at render. */
  | { type: "html"; html: string };

export type Section = "world" | "science" | "money" | "weather" | "sport" | "politics" | "technology" | "entertainment" | "health" | "crime" | "disaster" | "other";
export const SECTION_LABEL: Record<Section, string> = {
  world: "ලෝකය", science: "විද්‍යාව", money: "මුදල්", weather: "කාලගුණය", sport: "ක්‍රීඩා",
  politics: "දේශපාලනය", technology: "තාක්ෂණය", entertainment: "විනෝදාස්වාදය", health: "සෞඛ්‍යය", crime: "අපරාධ", disaster: "ආපදා", other: "වෙනත් පුවත්",
};

/** Shape of one article. The news API (NEWS_API_URL, published articles only) must return this. */
export interface StoryContent {
  slug: string;
  /** Demo content shipped with the site: shown, but never indexed or listed in the sitemap. */
  sample?: boolean;
  /** Category (breadcrumb + articleSection). */
  section: Section;
  /** Optional place shown after the category in the kicker, e.g. "United States". */
  region?: string;
  editor?: string;
  revision?: number;
  tone: "default" | "trend" | "sport" | "live";
  /** Plain headline, used for the h1, <title> fallback and JSON-LD. */
  title: string;
  /** ≤ 60 chars, for <title>. */
  seoTitle: string;
  /** The search topic. Seeds the trending-keywords API lookup. */
  keyword: string;
  dek: string;
  volume: string; // e.g. "1M+ searches"
  trendNote: string;
  publishedAt: string; // ISO
  updatedAt: string; // ISO
  readTime: string;
  author: string;
  leadLabel: string;
  leadCaption: string;
  why: { summary: string; reasons: string[]; meta: string };
  facts: { value: string; suffix?: string; label: string }[];
  body: Block[];
  sources: { name: string; href?: string; note?: string }[];
  /** Fallback related keywords, used when the trends API is unset or fails. */
  relatedKeywords: TickerItem[];
  /** Slugs of other stories to show under "Related whys". */
  related: string[];
  // ---- optional extensions, sent by the publishing API (ai_whytrends_api /api/public/v1/editorial) ----
  /** Real category name + slug (the `section` above is the nearest legacy key). Used for breadcrumbs, articleSection and /category links. */
  categoryName?: string;
  categorySlug?: string;
  /** ISO country code the article targets, and its language. */
  country?: string;
  language?: string;
  breaking?: boolean;
  tags?: string[];
  faqs?: { question: string; answerHtml: string }[];
  image?: { url: string; alt: string; credit?: string | null } | null;
  /** The branded 1200×630 news card made for sharing (docs/social-posts.md), when there is one. */
  ogCard?: string | null;
  /** Caveats from the research (single-source claims, conflicting reports), shown to readers under the article. */
  reportingNotes?: string[];
  // ---- full-article pipeline (fetch source -> AI write -> fact-check), sent by the publishing API ----
  /** "ප්‍රධාන කරුණු" — 3-5 short bullets, the article's own key facts (distinct from `why.reasons`, which is trend context). */
  keyPoints?: string[];
  /** "පසුබිම" — context already present in the source. Omitted entirely (not shown) when the source had none. */
  background?: string;
  /** The original reporter's byline, when the source gave one (e.g. Lankadeepa's bracketed first line). Shown in the source card, not as our own `author`. */
  sourceAuthor?: string;
  /** ISO time the *source* published this, as distinct from our own `publishedAt`/`updatedAt`. */
  sourcePublishedAt?: string;
  sourcePublisher?: string;
  sourceUrl?: string;
  /** pending | ready | review | failed. Missing/"ready" renders normally; anything else still shows the full page (never a blank section), see StoryView. */
  contentStatus?: "pending" | "ready" | "review" | "failed";
}

export const STORY_DISCLOSURE = "මෙම පුවත ඉහත මූලාශ්‍ර ඇසුරෙන් AI සහාය ඇතිව කෙටුම්පත් කර, පසුව අපගේ සංස්කාරකවරයකු විසින් පරීක්ෂා කර සංස්කරණය කරන ලදී.";
/** The one line every full-article page shows once, near the end (StoryView §9) — exact wording from the content policy. */
export const AI_ASSISTED_NOTE = "මෙම ලිපිය මූලාශ්‍ර වාර්තාව ඇසුරෙන් AI සහාය ඇතිව සකස් කරන ලදී.";
