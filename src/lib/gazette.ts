import { cacheLife, cacheTag } from "next/cache";
import { fetchWithin } from "@/lib/fetch-within";
import { listUploadedGazettes, publicUrl, type S3GazetteItem } from "@/lib/gazette-s3";

/**
 * Sri Lanka's official Government Gazette (documents.gov.lk/web/gazettes). That page is a client-rendered app with no
 * public RSS; this calls the same backend its own client code calls — reverse-engineered from its JS bundle, not
 * documented, so field names are read defensively (several candidate keys, same as that bundle does) and every call
 * degrades to an empty list, same pattern as src/lib/weather.ts and src/lib/markets.ts.
 *
 * NOTE: this backend host would not accept connections when this was written (from this environment — general
 * internet access was otherwise fine, so it reads as a routing/firewall quirk on this one path, not the service being
 * down; real visitors to documents.gov.lk get data from it). Unverified against a live response — check it once this
 * runs somewhere that can actually reach it, and adjust the field names below if the shape differs.
 */
export const GAZETTE_TAG = "gazette";

const BASE = "http://203.143.21.148:4500/website-data";
/** Downloads are proxied through the public site itself (confirmed reachable), not the raw backend host. */
const fileUrl = (path: string) => `https://documents.gov.lk/api/content-file-proxy?file=/${path.replace(/^\/+/, "")}`;

export interface GazetteFile { language: string; format: string; fileName: string; url: string }
export interface GazetteItem { id: string; date: string; number: string; files: GazetteFile[] }

async function post<T>(url: string): Promise<T | null> {
  try {
    const res = await fetchWithin(url, 8000, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** The envelope shape varies across this API's endpoints (seen as `.data`, `.items`, or the bare array). */
const rowsOf = (d: unknown): Record<string, unknown>[] => {
  const o = d as { data?: unknown; items?: unknown } | null;
  return (Array.isArray(o?.data) ? o.data : Array.isArray(o?.items) ? o.items : Array.isArray(d) ? d : []) as Record<string, unknown>[];
};

const dateOf = (row: Record<string, unknown>): string =>
  ((row.fullDate ?? row.date ?? row.fullDateString ?? "") as string).split("T")[0];

async function latestDate(): Promise<string | null> {
  const d = await post(`${BASE}/gazette/get-all-gazette-dates?limit=1`);
  return dateOf(rowsOf(d)[0] ?? {}) || null;
}

/** `id` is `{date}-{index}`, position in that date's list — reversible for the detail page, and safe in a URL (a gazette number like "2222/35" isn't, on its own). */
function toGazette(row: Record<string, unknown>, fallbackDate: string, i: number): GazetteItem | null {
  const date = dateOf(row) || fallbackDate;
  const number = String(row.gazetteNoText ?? row.gazetteNumber ?? row.year ?? "");
  const content = Array.isArray(row.content) ? (row.content as Record<string, unknown>[]) : [];
  const files = content.flatMap((c): GazetteFile[] => {
    const uploaded = c.uploadedFile;
    const language = String(c.language ?? "");
    if (typeof uploaded !== "string" || !uploaded || language.toUpperCase() === "ADDITIONAL_NOTE") return [];
    const fileName = String(c.originalFileName ?? c.fileName ?? uploaded.split("/").pop() ?? "");
    const format = String(c.uploadedFileFormat ?? fileName.split(".").pop() ?? "PDF").toUpperCase();
    return [{ language, format, fileName, url: fileUrl(uploaded) }];
  });
  return files.length ? { id: `${date}-${i}`, date, number, files } : null;
}

/** This Sinhala-language site's preferred edition of a gazette, else whichever one it has. */
export const primaryFile = (g: GazetteItem): GazetteFile => g.files.find((f) => /sin/i.test(f.language)) ?? g.files[0];

async function gazettesOnDate(date: string, limit: number): Promise<GazetteItem[]> {
  const d = await post(`${BASE}/gazette/get-all-gazette?${new URLSearchParams({ fullDate: date, limit: String(limit), page: "1" })}`);
  return rowsOf(d).map((row, i) => toGazette(row, date, i)).filter((g): g is GazetteItem => !!g);
}

/** `id` prefixed "s3-" so it never collides with a `{date}-{index}` id from the live feed above. */
const fromS3 = (s: S3GazetteItem): GazetteItem => ({
  id: `s3-${s.id}`, date: s.date, number: s.number,
  files: s.files.map((f) => ({ language: f.language, format: f.format, fileName: f.fileName, url: f.url ?? publicUrl(f.key!) })),
});

/**
 * The most recently published gazettes, newest first — admin-uploaded ones (src/app/dashboard/gazette, stored in
 * S3) first, since they're confirmed working; the live documents.gov.lk feed fills in after them.
 */
export async function getLatestGazettes(limit = 20): Promise<GazetteItem[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 86400 });
  cacheTag(GAZETTE_TAG);

  const uploaded = (await listUploadedGazettes()).map(fromS3);
  const date = await latestDate();
  const live = date ? await gazettesOnDate(date, limit) : [];
  return [...uploaded, ...live].slice(0, limit);
}

/** One gazette by id, for the /gazette/[id] view page. Null if the id is malformed or not found. */
export async function getGazette(id: string): Promise<GazetteItem | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 86400 });
  cacheTag(GAZETTE_TAG);

  if (id.startsWith("s3-")) {
    const uploaded = await listUploadedGazettes();
    const match = uploaded.find((s) => `s3-${s.id}` === id);
    return match ? fromS3(match) : null;
  }
  const m = id.match(/^(\d{4}-\d{2}-\d{2})-(\d+)$/);
  if (!m) return null;
  const [, date, index] = m;
  const list = await gazettesOnDate(date, 50);
  return list[Number(index)] ?? null;
}
