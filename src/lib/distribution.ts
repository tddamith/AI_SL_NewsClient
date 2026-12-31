import { cookies } from "next/headers";
import type { Platform } from "@/content/distribution";
import { SESSION_COOKIE, adminSample } from "@/lib/auth";
import { sampleDistribution } from "@/lib/sample-admin";

/**
 * Server-side client for the Social distribution API (ai_whytrends_api /api/v1/distribution/*).
 * Sends the backend key AND the signed-in admin's session token (X-Admin-Session): the API checks both, so a leaked key alone can't read or act.
 * Env: TRENDS_BACKEND_URL (default http://localhost:8000), TRENDS_BACKEND_API_KEY (needs scope distribution:queue).
 * Returns null when the key is missing, the API is down, or it refuses, so the page shows an "unavailable" state instead of breaking.
 */
export async function distributionApi<T>(path: string): Promise<T | null> {
  const r = await distributionCall<T>("GET", path);
  return r.ok ? r.data : null;
}

export type CallResult<T> = { ok: true; data: T } | { ok: false; status: number; detail: string };

/** Any method. `status` 0 = not configured or unreachable. `detail` is the API's own message when it sends one. */
export async function distributionCall<T>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<CallResult<T>> {
  const key = process.env.TRENDS_BACKEND_API_KEY;
  if (!key && adminSample()) return sampleDistribution<T>(method, path, body);
  if (!key) return { ok: false, status: 0, detail: "TRENDS_BACKEND_API_KEY is not configured" };
  const session = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  try {
    const res = await fetch(new URL(`/api/v1/distribution/${path}`, process.env.TRENDS_BACKEND_URL || "http://localhost:8000"), {
      method, cache: "no-store", signal: AbortSignal.timeout(method === "GET" ? 8000 : 30000),
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: { "x-api-key": key, "x-admin-session": session, accept: "application/json", ...(body === undefined ? {} : { "content-type": "application/json" }) },
    });
    if (res.ok) return { ok: true, data: (await res.json()) as T };
    const err = (await res.json().catch(() => null)) as { detail?: unknown } | null;
    return { ok: false, status: res.status, detail: typeof err?.detail === "string" ? err.detail : `HTTP ${res.status}` };
  } catch {
    return { ok: false, status: 0, detail: "The API could not be reached" };
  }
}

export type ItemState = "waiting" | "paused" | "posting" | "posted" | "failed";

/** GET /api/v1/distribution/overview (ai_whytrends_api app/modules/distribution/overview.py). Dates are ISO strings. */
export interface DistributionOverviewData {
  autopilot: { paused: boolean; last_run_at: string | null; next_rebuild_at: string };
  accounts: {
    summary: { total: number; connected: number; expiring: number; reconnect_needed: number; platforms_connected: number; platforms_total: number };
    queued_affected: number;
    attention: { id: string; platform: Platform; name: string; status: "expiring" | "reconnect_needed"; expires_in_days: number | null }[];
  };
  kpis: { articles_7d: number; articles_prev_7d: number; scheduled: number; next_at: string | null; published_7d: number; failed_7d: number; missed_7d: number; success_rate: number | null };
  upcoming: { id: string; slot_at: string; keyword: string; country: string; country_name: string; article: { slug: string; headline: string; image_url: string | null }; platforms: Platform[]; state: ItemState }[];
  activity: { id: string; platform: Platform; account_name: string; status: "published" | "failed" | "missed"; at: string; headline: string | null; slug: string | null; post_url: string | null; error: string | null }[];
  platforms: { platform: Platform; name: string; accounts: number; published_7d: number; failed_7d: number }[];
  setup: { accounts_connected: number; countries_chosen: boolean; countries_on: string[]; routed_accounts: number; rules_saved: boolean; rules: { per_hour: number; gap_minutes: number; hours_ahead: number }; autopilot_on: boolean };
}

export const getDistributionOverview = () => distributionApi<DistributionOverviewData>("overview");

export type SendStatus = "queued" | "held" | "sending" | "published" | "failed" | "missed";

/** GET /api/v1/distribution/queue and every queue action (ai_whytrends_api app/modules/distribution/queue.py `queue_view`). Dates are ISO strings. */
export interface QueueData {
  autopilot: { paused: boolean; last_run_at: string | null; next_rebuild_at: string; published_today: number; failed_today: number; site_url_set: boolean; preview: boolean;
    /** false: no autopilot tick for 3+ minutes, so nothing posts (absent from older APIs). */
    scheduler_running?: boolean;
    /** Stories posted or scheduled today, as counted against rules.max_per_day (day = the API's DISTRIBUTION_DAY_ZONE). */
    posts_today: number };
  rules: { weights: Record<string, number>; threshold: number; per_hour: number; gap_minutes: number; hours_ahead: number; source: "trending" | "keywords"; top_n: number;
    /** Stories per calendar day; 0 = no limit. */
    max_per_day: number };
  countries: { code: string; name: string; on: boolean; accounts: { id: string; platform: Platform; name: string }[]; trending: number }[];
  hours: {
    start: string; end: string; kind: "now" | "provisional";
    items: {
      id: string; rank: number; slot_at: string; keyword_id: string; keyword: string; country: string; country_name: string; traffic_label: string | null; growth_pct: number | null;
      score: number; parts: Record<string, number>; pinned: boolean; locked: boolean; preview: boolean;
      /** "article" = a written article; "headline" = the keyword's trending story page (/news/{title}-{id}). */
      article: { id: string; slug: string; headline: string; image_url: string | null; source: "article" | "headline" };
      sends: { id: string; account_id: string; platform: Platform; account_name: string; at: string; status: SendStatus; post_url: string | null; error: string | null }[];
      not_sent: { account_id: string; platform: Platform; account_name: string; reason: string }[]; state: ItemState;
    }[];
  }[];
  skipped: { keyword_id: string; keyword: string; score: number; reason: string }[];
  skipped_total: number;
  rising: { keyword_id: string; keyword: string; score: number; country: string }[];
  runs: { at: string; trigger: string; scored: number; queued: number; skipped: number }[];
}

export const getQueue = () => distributionApi<QueueData>("queue");

export type AccountStatus = "connected" | "expiring" | "reconnect_needed";
export interface Account { id: string; platform: Platform; name: string; kind: string; workspace: string; status: AccountStatus; access_until: string | null; expires_in_days: number | null; last_sync_at: string | null; connected_at: string | null; last_error: string | null }

/** GET /api/v1/distribution/accounts (ai_whytrends_api app/modules/distribution/service.py `list_accounts`). */
export interface AccountsData {
  accounts: Account[];
  platforms: { platform: Platform; name: string; kind: string; configured: boolean }[];
  summary: { total: number; connected: number; expiring: number; reconnect_needed: number; platforms_connected: number; platforms_total: number };
}
export interface ConnectResult { status: "ok" | "not_configured" | "unknown_platform"; platform?: Platform | null; authorize_url?: string | null; detail?: string | null }
export interface CallbackResult { status: "ok" | "expired" | "denied" | "platform_error" | "no_accounts"; accounts: Account[]; reconnected?: boolean | null; detail?: string | null }

export const getAccounts = () => distributionApi<AccountsData>("accounts");

export interface CreatorItem {
  id: string; slot_at: string; keyword: string; country_name: string; state: ItemState; locked: boolean; preview: boolean; moved: boolean;
  article: { id: string; slug: string; headline: string; image_url: string | null; source: "article" | "headline" };
  sends: QueueData["hours"][number]["items"][number]["sends"];
  /** Accounts Post now sends to: the story's accounts on the platforms chosen in Publishing settings. */
  targets: string[];
  /** `text` is exactly what will be posted; `caption` is Gemini's or the admin's own, null for the default. */
  posts: { platform: Platform; name: string; limit: number; text: string; caption: string | null }[];
  creation: null | {
    captions: Partial<Record<Platform, string>>; edited: Platform[]; headline: string | null; style: "photo" | "facts" | "brand"; tone: "calm" | "friendly" | "punchy";
    error: string | null; generated_at: string | null; version: number | null;
  };
}

/** Post image layouts, drawn by src/app/post-image/[id]/route.tsx (`?t=`); "classic" is the original card. */
/** Post image design version: POST_CARD_DESIGN in src/content/distribution.ts (client components import it from there). */

export type PostTemplate = "classic" | "headline" | "split";

export interface CreatorSettings { platforms: Platform[]; format: "image" | "link"; style: "photo" | "facts" | "brand"; template: PostTemplate; tone: "calm" | "friendly" | "punchy"; auto: boolean }

/** GET /api/v1/distribution/creator and every post creation action (ai_whytrends_api app/modules/distribution/creator_router.py). */
export interface CreatorData {
  gemini: { configured: boolean; model: string };
  settings: CreatorSettings;
  autopilot: QueueData["autopilot"];
  hours: { start: string; end: string; kind: "now" | "provisional"; items: CreatorItem[] }[];
}

export const getCreator = () => distributionApi<CreatorData>("creator");
