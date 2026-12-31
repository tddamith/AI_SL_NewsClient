/** Shapes returned by the SEO article API (`/api/v1/seo`). See docs/seo-editor.md. */
export interface SeoSection { id: string; heading: string; level: 2 | 3; html: string; fact_ids: string[] }
export interface SeoFact { id: string; tier: "verified" | "single_source"; statement: string; sources: { publisher: string | null; url: string | null; published_at: string | null; quote: string | null; article_id: string | null }[] }
export interface SeoSource { article_id: string | null; publisher: string | null; title: string | null; url: string; published_at: string | null }
export interface SeoLink { kind: "article" | "category" | "country"; slug: string; title: string; anchor: string; reason: string }
export interface SeoContent {
  headline: string; seo_title: string; meta_description: string; slug: string; primary_keyword: string; secondary_keywords: string[]; search_intent: "informational" | "navigational" | "commercial";
  h1: string; intro_html: string; sections: SeoSection[]; excerpt: string; tags: string[]; category: string; category_slug: string; faqs: { question: string; answer_html: string }[];
  internal_links: SeoLink[]; image_brief: { description: string; alt_text: string; style: string; caption: string }; featured_image: { url: string; alt: string } | null;
  uncertainty_notes: string[]; facts: SeoFact[]; conflicts: { topic: string; positions: { statement: string; publishers: string[] }[] }[]; sources: SeoSource[];
  body_html: string; word_count: number; reading_minutes: number;
}
export interface QualityCheck { id: string; label: string; status: "pass" | "warn" | "fail"; detail: string }
export interface Quality { passed: boolean; score: number; fails: number; warnings: number; checks: QualityCheck[]; word_count: number; revision: number; checked_at: string }
export type SeoStatus = "draft" | "pending_review" | "approved" | "rejected" | "published";
export interface SeoArticle {
  id: string; research_id: string; geo: string; language: string; slug: string; status: SeoStatus; revision: number; content: SeoContent | null; quality: Quality | null;
  generation: { state: "queued" | "running" | "done" | "failed"; mode: string | null; model: string | null; warnings: string[]; error: string | null; attempt: number };
  publication: { state: "unpublished" | "scheduled" | "published"; scheduled_at: string | null; published_at: string | null; schedule_error?: string | null };
  review: { status: string; by?: string; at?: string; note?: string } | null; has_unpublished_changes: boolean; created_at: string; updated_at: string;
  outline?: { level: number; text: string }[]; keyword_options: { id: string; keyword: string; classification: string; selection: string | null; google_metrics: boolean; avg_monthly_searches: number | null }[];
}
export interface SeoListItem { id: string; headline: string | null; slug: string; status: SeoStatus; category: string | null; geo: string; language: string; primary_keyword: string | null; word_count: number | null; quality_score: number | null; generation_state: string; publication_state: string; revision: number; updated_at: string; research_id: string }
export interface SeoList { items: SeoListItem[]; total: number; page: number; pages: number }
export interface SeoRevision { rev: number; reason: string; saved_by: string; saved_at: string; headline: string | null; word_count: number | null }
