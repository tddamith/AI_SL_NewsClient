import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Government job vacancies an admin uploaded directly (src/app/dashboard/jobs), stored in an S3 bucket — same
 * pattern as src/lib/gazette-s3.ts, which this mirrors. Each vacancy carries a NOTICE file (the vacancy details)
 * and, when the department issues one, a separate APPLICATION file (the form to fill in and submit).
 * Env: S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY (required), S3_REGION (default us-east-1), S3_ENDPOINT
 * (S3-compatible providers other than AWS), S3_PUBLIC_BASE_URL (serve downloads from a CDN/custom domain instead of
 * the bucket's own URL).
 *
 * A small `manifest.json` in the bucket is the index — one object per upload would need listing + a HeadObject per
 * file just to show a title; this is one read. Read-modify-write on upload, so two uploads at the exact same moment
 * could race and one could be lost — acceptable for an admin tool with occasional, one-at-a-time use.
 */
export type JobFileKind = "NOTICE" | "APPLICATION";
export interface S3JobFile { kind: JobFileKind; key: string; fileName: string; format: string; uploadedAt: string }
export interface S3JobItem { id: string; title: string; department: string; closingDate: string; publishedDate: string; files: S3JobFile[] }
interface Manifest { items: S3JobItem[] }

const BUCKET = process.env.S3_BUCKET;
const REGION = process.env.S3_REGION || "us-east-1";
const MANIFEST_KEY = "jobs/manifest.json";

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

/** Uploaded vacancies, closing date soonest first. Not `"use cache"` — the admin list must show an upload immediately after it happens. */
export async function listUploadedJobs(): Promise<S3JobItem[]> {
  if (!s3Configured()) return [];
  const { items } = await readManifest();
  return [...items].sort((a, b) => a.closingDate.localeCompare(b.closingDate) || b.id.localeCompare(a.id));
}

export type UploadResult = { ok: true; id: string } | { ok: false; error: string };

/** Adds one file (NOTICE or APPLICATION) to an existing vacancy, or creates the vacancy if `id` is new. */
export async function uploadJobFile(input: {
  id?: string; title: string; department: string; closingDate: string; publishedDate: string;
  kind: JobFileKind; fileName: string; contentType: string; body: Buffer;
}): Promise<UploadResult> {
  if (!s3Configured()) return { ok: false, error: "S3 is not configured (S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY)." };

  const manifest = await readManifest();
  const existing = input.id ? manifest.items.find((it) => it.id === input.id) : undefined;
  const id = existing?.id ?? input.id ?? `${input.closingDate}-${Date.now()}`;

  const ext = (input.fileName.split(".").pop() || "pdf").toLowerCase();
  const key = `jobs/${id}/${input.kind.toLowerCase()}-${Date.now()}.${ext}`;

  try {
    await s3().send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: input.body, ContentType: input.contentType || "application/pdf" }));
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Upload failed." };
  }

  const file: S3JobFile = { kind: input.kind, key, fileName: input.fileName, format: ext.toUpperCase(), uploadedAt: new Date().toISOString() };
  if (existing) {
    existing.title = input.title; existing.department = input.department; existing.closingDate = input.closingDate; existing.publishedDate = input.publishedDate;
    existing.files = [...existing.files.filter((f) => f.kind !== input.kind), file];
  } else {
    manifest.items.push({ id, title: input.title, department: input.department, closingDate: input.closingDate, publishedDate: input.publishedDate, files: [file] });
  }

  try {
    await writeManifest(manifest);
  } catch {
    return { ok: false, error: "The file uploaded, but the job list could not be updated. Try again." };
  }
  return { ok: true, id };
}
