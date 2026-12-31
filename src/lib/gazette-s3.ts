import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Gazettes an admin uploaded directly (src/app/dashboard/gazette), stored in an S3 bucket — independent of the
 * documents.gov.lk backend in src/lib/gazette.ts, and the fallback for when that backend can't be reached.
 * Env: S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY (required), S3_REGION (default us-east-1), S3_ENDPOINT
 * (S3-compatible providers other than AWS), S3_PUBLIC_BASE_URL (serve downloads from a CDN/custom domain instead of
 * the bucket's own URL).
 *
 * A small `manifest.json` in the bucket is the index (gazette number, date, which files exist) — one object per
 * upload would need listing + a HeadObject per file just to show a title; this is one read. Read-modify-write on
 * upload, so two uploads at the exact same moment could race and one could be lost — acceptable for an admin tool
 * with occasional, one-at-a-time use; revisit if that stops being true.
 */
/** Exactly one of `key` (uploaded to this bucket) or `url` (a direct link the admin pasted in) is set. */
export interface S3GazetteFile { language: string; key?: string; url?: string; fileName: string; format: string; uploadedAt: string }
export interface S3GazetteItem { id: string; date: string; number: string; files: S3GazetteFile[] }
interface Manifest { items: S3GazetteItem[] }

const BUCKET = process.env.S3_BUCKET;
const REGION = process.env.S3_REGION || "us-east-1";
const MANIFEST_KEY = "gazettes/manifest.json";

export const s3Configured = (): boolean => !!(BUCKET && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY);

function s3(): S3Client {
  return new S3Client({
    region: REGION,
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: !!process.env.S3_ENDPOINT,
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID!, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY! },
  });
}

export function publicUrl(key: string): string {
  const base = process.env.S3_PUBLIC_BASE_URL?.replace(/\/$/, "");
  if (base) return `${base}/${key}`;
  if (process.env.S3_ENDPOINT) return `${process.env.S3_ENDPOINT.replace(/\/$/, "")}/${BUCKET}/${key}`;
  return `https://${BUCKET}.s3.${REGION}.amazonaws.com/${key}`;
}

async function readManifest(): Promise<Manifest> {
  try {
    const res = await s3().send(new GetObjectCommand({ Bucket: BUCKET, Key: MANIFEST_KEY }));
    const text = await res.Body?.transformToString();
    const parsed = text ? (JSON.parse(text) as Partial<Manifest>) : null;
    return Array.isArray(parsed?.items) ? (parsed as Manifest) : { items: [] };
  } catch {
    return { items: [] };
  }
}

const writeManifest = (m: Manifest) =>
  s3().send(new PutObjectCommand({ Bucket: BUCKET, Key: MANIFEST_KEY, Body: JSON.stringify(m), ContentType: "application/json" }));

/** Uploaded gazettes, newest first. Not `"use cache"` — the admin list must show an upload immediately after it happens. */
export async function listUploadedGazettes(): Promise<S3GazetteItem[]> {
  if (!s3Configured()) return [];
  const { items } = await readManifest();
  return [...items].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export type UploadResult = { ok: true } | { ok: false; error: string };

const safeId = (number: string) => number.trim().replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "gazette";

/** Adds one file to the gazette with this date+number (creating it if new), then persists the manifest. */
async function appendFile(date: string, number: string, file: S3GazetteFile, failMessage: string): Promise<UploadResult> {
  const manifest = await readManifest();
  const trimmedNumber = number.trim();
  const existing = manifest.items.find((it) => it.date === date && it.number === trimmedNumber);
  if (existing) existing.files.push(file);
  else manifest.items.push({ id: `${date}-${safeId(trimmedNumber)}-${Date.now()}`, date, number: trimmedNumber, files: [file] });

  try {
    await writeManifest(manifest);
  } catch {
    return { ok: false, error: failMessage };
  }
  return { ok: true };
}

export async function uploadGazetteFile(input: { date: string; number: string; language: string; fileName: string; contentType: string; body: Buffer }): Promise<UploadResult> {
  if (!s3Configured()) return { ok: false, error: "S3 is not configured (S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY)." };

  const ext = (input.fileName.split(".").pop() || "pdf").toLowerCase();
  const key = `gazettes/${input.date}/${safeId(input.number)}-${input.language.toLowerCase()}-${Date.now()}.${ext}`;

  try {
    await s3().send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: input.body, ContentType: input.contentType || "application/pdf" }));
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Upload failed." };
  }

  const file: S3GazetteFile = { language: input.language.toUpperCase(), key, fileName: input.fileName, format: ext.toUpperCase(), uploadedAt: new Date().toISOString() };
  return appendFile(input.date, input.number, file, "The file uploaded, but the gazette list could not be updated. Try again.");
}

/** Points at a gazette PDF hosted elsewhere instead of uploading it here — same manifest, so it shows up the same way. */
export async function addGazetteLink(input: { date: string; number: string; language: string; url: string }): Promise<UploadResult> {
  if (!s3Configured()) return { ok: false, error: "S3 is not configured (S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY) — the gazette list itself is kept there, even for a link." };

  const file: S3GazetteFile = { language: input.language.toUpperCase(), url: input.url, fileName: `${input.number.trim()}.pdf`, format: "PDF", uploadedAt: new Date().toISOString() };
  return appendFile(input.date, input.number, file, "The link was saved, but the gazette list could not be updated. Try again.");
}
