/** Shapes returned by the collector API (`/api/v1/trends`). Mirrors the backend; see docs/dashboard.md. */
export interface NewsItem { title: string | null; url: string | null; source: string | null; image?: string | null }
export interface TrendItem {
  id: string; keyword: string; country: string; category: string | null; category_source: "feed" | "inferred" | null; sources: string[];
  approx_traffic: number | null; approx_traffic_label: string | null; mentions: number | null; published_at: string | null;
  first_seen: string; last_seen: string; observation_count: number; frequency_24h: number | null;
  growth_pct: number | null; growth_status: "ok" | "insufficient_data" | "no_traffic_data"; news_count: number; source_url: string | null; last_rank: number | null; image?: string | null;
}
export interface TrendDetail extends TrendItem { news: NewsItem[]; traffic_note: string }
export interface TrendList { items: TrendItem[]; total: number; page: number; page_size: number; pages: number; traffic_note: string }
export interface Top10Item { position: number; keyword: string; country_count: number; related_news_count: number; countries: { country: string; topic_id: string; approx_traffic: number | null; approx_traffic_label: string | null; rank: number | null }[] }
export interface Top10 { items: Top10Item[]; window_hours: number; tracked_countries: number; methodology: string; traffic_note: string }
export interface CountryRow { code: string; name: string; enabled: boolean; active_topics: number; total_topics: number; last_seen: string | null }
export interface Stats { total_topics: number; active_topics: number; total_snapshots: number; by_country: Record<string, number>; by_category: Record<string, number>; by_source: Record<string, number>; last_collection: { run_id: string; status: string; finished_at: string | null } | null }
export interface HistoryPoint { observed_at: string; approx_traffic: number | null; traffic_label: string | null; rank: number | null; mentions: number | null; news_count: number | null; source: string }
export interface History {
  id: string; keyword: string; country: string; hours: number; first_seen: string; last_seen: string; observation_count: number;
  metrics: { frequency: number; growth_pct: number | null; growth_status: TrendItem["growth_status"]; observations_with_traffic: number; min_observations_required: number };
  points: HistoryPoint[];
}
export interface SourceStatus { key: string; type: string; name: string; enabled: boolean; interval_minutes: number; last_run_at: string | null; last_status: string | null; last_error: string | null; last_items: number | null; consecutive_failures: number }
export interface RunLog { run_id: string; status: string; trigger: string; started_at: string; finished_at: string | null; summary?: { tasks: number; ok: number; error: number; new_topics: number; new_snapshots: number } }
export interface TaskLog { run_id: string; source: string; country: string; status: string; items?: number; error?: string | null; attempts: number; started_at: string }
export interface CollectStatus { running: boolean; recent_runs: RunLog[]; sources: SourceStatus[]; recent_logs: TaskLog[] }
