/** Shapes returned by the news + research API (`/api/v1/news`, `/api/v1/research`). See docs/research.md. */
export interface Reliability { score: number; tier: "high" | "medium" | "low"; signals: { points: number; signal: string }[]; editor_prior: string | null; basis: string }
export interface Article {
  id: string; url: string; final_url: string | null; canonical_url: string | null; domain: string; registrable_domain: string; publisher: string | null; title: string | null;
  description: string | null; authors: string[]; published_at: string | null; language: string | null; excerpt: string | null; word_count: number; content_hash: string | null;
  fetch_status: string; fetch_error: string | null; fetched_at: string; extraction_method: string; paywalled: boolean; paywall_reason: string | null; ai_restricted: boolean;
  injection_suspected: boolean; wire_attribution: string | null; discovered_via: string; metadata_source: string | null; reliability: Reliability; copyright_note: string;
  trend_ids?: string[];
}
export interface DiscoveredArticle extends Article { in_story: boolean; similarity: number | null; syndication_of: string | null; duplicate_kind: string | null }
export interface Step { step: string; status: string; detail: string; at: string }
export interface Discovery { topic: string; geo: string; trend_id: string | null; gdelt_status: string; counts: { articles: number; readable: number; in_story: number; duplicates: number }; articles: DiscoveredArticle[]; steps: Step[] }
export interface ArticleList { items: Article[]; total: number; page: number; page_size: number; pages: number }
export interface ExtractionPreview {
  url: string; final_url: string | null; canonical_url: string | null; domain: string; publisher: string | null; title: string | null; description: string | null; authors: string[];
  published_at: string | null; language: string | null; word_count: number; fetch_status: string; fetch_error: string | null; paywalled: boolean; paywall_reason: string | null;
  ai_restricted: boolean; injection_suspected: boolean; wire_attribution: string | null; extraction_method: string; reliability: Reliability; preview: string | null; preview_truncated: boolean; note: string;
}
export interface SourceRef { source_id: string; article_id: string; publisher: string | null; url: string; published_at: string | null; quote: string }
export interface Fact { statement: string; independent_sources: number; sources: SourceRef[] }
export interface Conflict { topic: string; positions: { statement: string; sources: SourceRef[] }[] }
export interface Entity { name: string; source_ids: string[]; article_ids: string[] }
export interface ReportSource {
  article_id: string; source_id: string | null; url: string; title: string | null; publisher: string | null; domain: string | null; published_at: string | null; fetch_status: string;
  discovered_via: string; in_story: boolean; similarity: number | null; syndication_of: string | null; duplicate_kind: string | null; reliability: { score: number; tier: string };
  used_for_analysis: boolean; excluded_reason: string | null;
}
export type ResearchStatus = "queued" | "running" | "completed" | "partial" | "failed" | "needs_review" | "rejected";
export interface Report {
  id: string; trend_id: string; topic: string; trend_country: string; approx_traffic: number | null; status: ResearchStatus; research_status: ResearchStatus; attempt: number;
  event: string | null; category: string | null; event_location: string | null; event_location_detail: { name: string | null; country: string | null; status: "grounded" | "unverified" | "unknown"; evidence: SourceRef[] };
  entities: { people: Entity[]; organizations: Entity[]; locations: Entity[]; events: Entity[] };
  sources_count: number; independent_sources_count: number; syndicated_copies: number; sources: ReportSource[];
  verified_facts: Fact[]; single_source_facts: Fact[]; conflicting_facts: Conflict[]; dropped_ungrounded: { facts: number; conflicts: number; entities: number };
  summary: string | null; ai_generated: boolean; disclaimer: string; model: string | null; warnings: string[]; error: string | null; steps: Step[]; gdelt_status?: string;
  requires_review: boolean; review_reasons: string[]; review: { status: string; by?: string; at?: string; note?: string } | null;
  created_at: string; started_at: string | null; finished_at: string | null;
}
export interface ReportListItem { id: string; trend_id: string; topic: string; trend_country: string; event: string | null; category: string | null; event_location: string | null; status: ResearchStatus; sources_count?: number; requires_review: boolean; created_at: string; finished_at: string | null; attempt: number }
export interface ReportList { items: ReportListItem[]; total: number }
