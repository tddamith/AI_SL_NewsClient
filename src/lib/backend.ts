/**
 * Server-side client for the collector API (ai_whytrends_api, /api/v1/*).
 * Env: TRENDS_BACKEND_URL (default http://localhost:8000), TRENDS_BACKEND_API_KEY (scopes trends:read news:read).
 * Returns null when the key is missing, the service is down, or the response is not OK, so callers can fall back
 * and the page never breaks. The key never leaves the server.
 */
import { fetchWithin } from "@/lib/fetch-within";
export async function backend<T>(path: string, params: Record<string, string | number | boolean | undefined> = {}): Promise<T | null> {
  const key = process.env.TRENDS_BACKEND_API_KEY;
  if (!key) return null;
  const url = new URL(`/api/v1/${path}`, process.env.TRENDS_BACKEND_URL || "http://localhost:8000");
  for (const [k, v] of Object.entries(params)) if (v !== undefined) url.searchParams.set(k, String(v));
  try {
    const res = await fetchWithin(url, 4000, { headers: { "x-api-key": key, accept: "application/json" } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** POST with the same key and failure behaviour as `backend` (null when unavailable). Used for small writes such as view counts and saved headlines. */
export async function backendPost<T>(path: string, body?: unknown): Promise<T | null> {
  const key = process.env.TRENDS_BACKEND_API_KEY;
  if (!key) return null;
  try {
    const res = await fetchWithin(new URL(`/api/v1/${path}`, process.env.TRENDS_BACKEND_URL || "http://localhost:8000"), 4000, { method: "POST", headers: { "x-api-key": key, accept: "application/json", ...(body !== undefined && { "content-type": "application/json" }) }, body: body === undefined ? undefined : JSON.stringify(body), cache: "no-store" });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}
