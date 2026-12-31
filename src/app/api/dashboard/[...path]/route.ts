import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, accessAllowed, adminSample } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { sampleDashboard } from "@/lib/sample-admin";

/**
 * Server-side proxy to the collector API, so the backend API key never reaches the browser.
 * Only the exact paths and query params the dashboard uses are forwarded (allow-list, not a generic pass-through).
 * Env: TRENDS_BACKEND_URL (default http://localhost:8000), TRENDS_BACKEND_API_KEY (needs scopes trends:read trends:collect news:read news:discover news:extract research:read research:run).
 */
const ID = "[a-f0-9]{24}";
const GET_PATHS = [/^trends$/, /^trends\/worldwide\/top10$/, /^trends\/countries$/, /^trends\/statistics$/, /^trends\/collect\/status$/, new RegExp(`^trends/history/${ID}$`), new RegExp(`^trends/${ID}$`),
  /^news$/, new RegExp(`^news/${ID}$`), /^research$/, new RegExp(`^research/${ID}$`),
  /^keywords$/, /^keywords\/opportunities$/, /^keywords\/export$/, new RegExp(`^keywords/${ID}$`), new RegExp(`^keywords/history/${ID}$`),
  /^seo$/, new RegExp(`^seo/${ID}$`), new RegExp(`^seo/${ID}/revisions$`)];
// NOTE: research/{id}/review (human approval) is intentionally NOT proxied: this dashboard has no login.
const POST_PATHS = [/^trends\/collect$/, /^news\/discover$/, /^news\/extract$/, new RegExp(`^research/${ID}$`), new RegExp(`^research/${ID}/retry$`), /^keywords\/research$/, new RegExp(`^keywords/${ID}/selection$`),
  /^seo\/generate$/, new RegExp(`^seo/${ID}/regenerate$`), new RegExp(`^seo/${ID}/quality-check$`), new RegExp(`^seo/${ID}/status$`), new RegExp(`^seo/${ID}/revisions/\\d+/restore$`)];
// Article saves. Publishing and unpublishing are deliberately NOT proxied (separate seo:publish key, see docs/seo-editor.md).
const PUT_PATHS = [new RegExp(`^seo/${ID}$`)];
const QUERY_KEYS = ["country", "category", "source", "q", "active_only", "hours", "sort", "order", "page", "page_size", "trend_id", "domain", "status", "research_id", "geo", "language", "intent", "classification", "kind", "min_volume", "min_relevance", "selection", "recommended", "limit"];
const MAX_BODY = 4096;
const MAX_BODY_ARTICLE = 262144; // an article save carries the whole body

const json = (body: unknown, status: number) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

async function forward(req: NextRequest, ctx: RouteContext<"/api/dashboard/[...path]">, method: "GET" | "POST" | "PUT") {
  if (!dashboardEnabled()) return json({ detail: "Not found" }, 404);
  // Checked here as well as in src/proxy.ts, so a matcher change can never open the backend key to the public.
  if (!(await accessAllowed(req.cookies.get(SESSION_COOKIE)?.value))) return json({ detail: "Sign in required" }, 401);
  const key = process.env.TRENDS_BACKEND_API_KEY;
  if (!key && !adminSample()) return json({ detail: "TRENDS_BACKEND_API_KEY is not configured" }, 503);

  const { path } = await ctx.params;
  const route = path.join("/");
  if (!(method === "GET" ? GET_PATHS : method === "PUT" ? PUT_PATHS : POST_PATHS).some((re) => re.test(route))) return json({ detail: "Not found" }, 404);

  if (method !== "GET") {
    // Same-origin only: this endpoint starts work on the backend, so refuse cross-site form posts.
    const origin = req.headers.get("origin");
    if (!origin || new URL(origin).host !== req.headers.get("host")) return json({ detail: "Forbidden" }, 403);
  }

  const url = new URL(`/api/v1/${route}`, process.env.TRENDS_BACKEND_URL || "http://localhost:8000");
  for (const k of QUERY_KEYS) {
    const v = req.nextUrl.searchParams.get(k);
    if (v !== null && v.length <= 100) url.searchParams.set(k, v);
  }

  let body: string | undefined;
  if (method !== "GET") {
    const raw = await req.text();
    if (raw.length > (method === "PUT" ? MAX_BODY_ARTICLE : MAX_BODY)) return json({ detail: "Request too large" }, 413);
    body = raw || undefined;
  }

  if (!key) {
    let sent: Record<string, unknown> = {};
    try { sent = body ? JSON.parse(body) : {}; } catch { return json({ detail: "Bad request" }, 400); }
    const answer = sampleDashboard(method, route, url.searchParams, sent);
    return answer.csv ? new NextResponse(String(answer.body), { headers: { "content-type": "text/csv; charset=utf-8", "cache-control": "no-store" } }) : json(answer.body, answer.status);
  }

  try {
    const res = await fetch(url, {
      method, body, cache: "no-store", signal: AbortSignal.timeout(15000),
      headers: { "x-api-key": key, accept: "application/json", ...(body ? { "content-type": "application/json" } : {}) },
    });
    const text = await res.text();
    return new NextResponse(text, { status: res.status, headers: { "content-type": res.headers.get("content-type") ?? "application/json", "cache-control": "no-store" } });
  } catch {
    return json({ detail: "Trends service unreachable" }, 502);
  }
}

export const GET = (req: NextRequest, ctx: RouteContext<"/api/dashboard/[...path]">) => forward(req, ctx, "GET");
export const PUT = (req: NextRequest, ctx: RouteContext<"/api/dashboard/[...path]">) => forward(req, ctx, "PUT");
export const POST = (req: NextRequest, ctx: RouteContext<"/api/dashboard/[...path]">) => forward(req, ctx, "POST");
