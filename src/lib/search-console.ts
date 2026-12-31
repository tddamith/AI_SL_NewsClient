import { createSign } from "node:crypto";
import { cacheLife } from "next/cache";
import { lowCtrPages, strikingDistance, topQueries, type QueryRow, type Row } from "@/lib/seo-report";

/** Read-only Google Search Console client (service account). Server only. See docs/search-console.md. */
export type SearchReport =
  | { status: "not_configured" }
  | { status: "error"; message: string }
  | { status: "ok"; from: string; to: string; queries: QueryRow[]; striking: Row[]; lowCtr: Row[] };

const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const DAYS = 28;
/** Search Console figures arrive a few days late. */
const LAG_DAYS = 3;

const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

async function accessToken(email: string, privateKey: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ iss: email, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(privateKey, "base64url");
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Google sign-in failed (${res.status})`);
  return ((await res.json()) as { access_token: string }).access_token;
}

async function query(token: string, siteUrl: string, startDate: string, endDate: string, dimensions: string[]): Promise<Row[]> {
  const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ startDate, endDate, dimensions, rowLimit: 5000 }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Search Console request failed (${res.status})`);
  return ((await res.json()) as { rows?: Row[] }).rows ?? [];
}

const day = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString().slice(0, 10);

export async function getSearchReport(): Promise<SearchReport> {
  "use cache";
  const email = process.env.GSC_CLIENT_EMAIL;
  const key = process.env.GSC_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const siteUrl = process.env.GSC_SITE_URL;
  const retrySoon = { stale: 30, revalidate: 60, expire: 300 };
  if (!email || !key || !siteUrl) {
    cacheLife(retrySoon);
    return { status: "not_configured" };
  }
  try {
    const token = await accessToken(email, key);
    const from = day(LAG_DAYS + DAYS - 1);
    const to = day(LAG_DAYS);
    const [current, previous, pairs, pages] = await Promise.all([
      query(token, siteUrl, from, to, ["query"]),
      query(token, siteUrl, day(LAG_DAYS + DAYS * 2 - 1), day(LAG_DAYS + DAYS), ["query"]),
      query(token, siteUrl, from, to, ["query", "page"]),
      query(token, siteUrl, from, to, ["page"]),
    ]);
    cacheLife({ stale: 300, revalidate: 3600, expire: 86_400 });
    return { status: "ok", from, to, queries: topQueries(current, previous), striking: strikingDistance(pairs), lowCtr: lowCtrPages(pages) };
  } catch (error) {
    cacheLife(retrySoon);
    return { status: "error", message: error instanceof Error ? error.message : String(error) };
  }
}
