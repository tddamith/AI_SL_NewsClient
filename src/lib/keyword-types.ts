/** Shapes returned by the keyword research API (`/api/v1/keywords`). See docs/keywords.md. */
export interface KeywordMetrics {
  avg_monthly_searches: number | null; competition: "LOW" | "MEDIUM" | "HIGH" | null; competition_index: number | null;
  low_top_of_page_bid_micros: number | null; high_top_of_page_bid_micros: number | null;
}
export interface Keyword {
  monthly_search_volumes?: { year: number; month: number; searches: number | null }[];
  id: string; keyword: string; research_id: string; trend_id: string | null; geo: string; language: string;
  origin: string; ai_generated: boolean; google_metrics: boolean; metrics_source: string | null; metrics: KeywordMetrics | null; has_history: boolean;
  trend_signal: { approx_traffic: number | null; approx_traffic_label: string | null; last_seen: string | null; note: string } | null;
  intent: "informational" | "navigational" | "commercial"; intent_rule: string; classification: "primary" | "secondary" | "long_tail" | "question" | "other";
  recommended: boolean; recommendation_basis: string | null; selection: "primary" | "secondary" | null; relevance: number; opportunity_score: number | null;
  score_breakdown: Record<string, number | string> | null; country_signal: string | null; seed_why: string | null; research_date: string | null;
}
export interface KeywordOpportunities { metrics_available: boolean; ranked_by: string; items: Keyword[]; note: string }
export interface KeywordList { items: Keyword[]; total: number; page: number; page_size: number; pages: number; note: string }
export interface Provider { name: string; status: string; message: string; code?: string }
export interface KeywordRun {
  run_id: string; research_id: string; geo: string; language: string; research_date: string; providers: Provider[];
  counts: { keywords: number; with_google_metrics: number; generated_suggestions_without_metrics: number; trends_rss_candidates: number; low_relevance_ideas_dropped: number; seeds: number };
  recommendation_basis: string | null; primary: string | null; seeds: { keyword: string; origin: string; generated: boolean; why: string }[];
}
export interface KeywordHistory {
  id: string; keyword: string; geo: string; language: string; available: boolean; research_date: string | null; note: string;
  monthly_search_volumes: { year: number; month: number; searches: number | null }[]; snapshots: { day: string; avg_monthly_searches: number | null; competition: string | null; competition_index: number | null }[];
}
