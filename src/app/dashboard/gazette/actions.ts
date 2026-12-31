"use server";

import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { fetchWithin } from "@/lib/fetch-within";
import { GAZETTE_TAG } from "@/lib/gazette";
import { addGazetteLink, uploadGazetteFile } from "@/lib/gazette-s3";

export type UploadGazetteResult = { ok: true; note?: string } | { ok: false; error: string };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const LANGUAGES = ["SINHALA", "TAMIL", "ENGLISH"] as const;
const MAX_BYTES = 15 * 1024 * 1024;
const MAX_URL_LENGTH = 2000;
const PDF_MAGIC = "%PDF";
const LINK_USER_AGENT = "Mozilla/5.0 (compatible; TrendlineGazetteBot/1.0)";

function isSafeHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

/** Pulls the bytes behind a pasted link server-side and checks they're really a PDF, so the gazette ends up
 * hosted in our own S3 bucket like a direct upload — a bare link would be just as fragile as the live feed
 * this whole screen exists to work around. */
async function fetchLinkedPdf(url: string): Promise<{ ok: true; body: Buffer } | { ok: false; reason: string }> {
  try {
    const res = await fetchWithin(url, 15000, { headers: { "user-agent": LINK_USER_AGENT, accept: "application/pdf,*/*" } });
    if (!res.ok) return { ok: false, reason: `the link returned HTTP ${res.status}` };
    const buf = await res.arrayBuffer();
    if (buf.byteLength > MAX_BYTES) return { ok: false, reason: "the linked file is larger than 15MB" };
    const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
    const looksLikePdf = contentType.includes("pdf") || Buffer.from(buf.slice(0, 4)).toString("latin1") === PDF_MAGIC;
    if (!looksLikePdf) return { ok: false, reason: "that link did not return a PDF" };
    return { ok: true, body: Buffer.from(buf) };
  } catch {
    return { ok: false, reason: "the link could not be reached" };
  }
}

/** Admin publishes a gazette either by uploading its PDF (to S3) or by pasting a direct link to one hosted
 * elsewhere; either way src/lib/gazette.ts shows it on /gazette alongside (ahead of) the live feed. */
export async function uploadGazette(formData: FormData): Promise<UploadGazetteResult> {
  if (!dashboardEnabled()) return { ok: false, error: "Not found." };
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, error: "Sign in again to publish a gazette." };

  const date = String(formData.get("date") ?? "");
  const number = String(formData.get("number") ?? "").trim();
  const language = String(formData.get("language") ?? "").toUpperCase();
  const mode = String(formData.get("mode") ?? "file");

  if (!DATE.test(date)) return { ok: false, error: "Pick a valid date." };
  if (!number) return { ok: false, error: "Enter the gazette number." };
  if (!LANGUAGES.includes(language as (typeof LANGUAGES)[number])) return { ok: false, error: "Pick a language." };

  if (mode === "link") {
    const url = String(formData.get("url") ?? "").trim();
    if (!url) return { ok: false, error: "Paste a link to the gazette PDF." };
    if (url.length > MAX_URL_LENGTH) return { ok: false, error: "That link is too long." };
    if (!isSafeHttpsUrl(url)) return { ok: false, error: "Enter a valid https:// link." };

    const fetched = await fetchLinkedPdf(url);
    let result: UploadGazetteResult;
    if (fetched.ok) {
      const fileName = `${number.replace(/[^a-zA-Z0-9]+/g, "-")}.pdf`;
      result = await uploadGazetteFile({ date, number, language, fileName, contentType: "application/pdf", body: fetched.body });
    } else {
      const linked = await addGazetteLink({ date, number, language, url });
      result = linked.ok ? { ok: true, note: `Saved as a link only — couldn't fetch a copy (${fetched.reason}).` } : linked;
    }
    if (result.ok) revalidateTag(GAZETTE_TAG, { expire: 0 });
    return result;
  }

  const file = formData.get("file");
  if (!(file instanceof File) || !file.size) return { ok: false, error: "Choose a PDF file." };
  if (file.size > MAX_BYTES) return { ok: false, error: "That file is larger than 15MB." };
  if (file.type && file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) return { ok: false, error: "Only PDF files are accepted." };

  const body = Buffer.from(await file.arrayBuffer());
  const result = await uploadGazetteFile({ date, number, language, fileName: file.name, contentType: file.type || "application/pdf", body });
  if (result.ok) revalidateTag(GAZETTE_TAG, { expire: 0 });
  return result;
}
