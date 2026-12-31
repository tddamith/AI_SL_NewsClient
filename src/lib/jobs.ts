import { cacheLife, cacheTag } from "next/cache";
import { listUploadedJobs, publicUrl, type JobFileKind, type S3JobItem } from "@/lib/jobs-s3";

/** Government job vacancies, admin-published (src/app/dashboard/jobs → S3) and shown on /jobs. Same pattern as src/lib/gazette.ts. */
export const JOBS_TAG = "jobs";

export interface JobFile { kind: JobFileKind; format: string; fileName: string; url: string }
export interface JobItem { id: string; title: string; department: string; closingDate: string; publishedDate: string; files: JobFile[] }

const fromS3 = (s: S3JobItem): JobItem => ({
  id: s.id, title: s.title, department: s.department, closingDate: s.closingDate, publishedDate: s.publishedDate,
  files: s.files.map((f) => ({ kind: f.kind, format: f.format, fileName: f.fileName, url: publicUrl(f.key) })),
});

export const noticeFile = (j: JobItem): JobFile | undefined => j.files.find((f) => f.kind === "NOTICE");
export const applicationFile = (j: JobItem): JobFile | undefined => j.files.find((f) => f.kind === "APPLICATION");

/** All published vacancies, closing date soonest first. */
export async function getLatestJobs(limit = 50): Promise<JobItem[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 86400 });
  cacheTag(JOBS_TAG);

  const items = await listUploadedJobs();
  return items.map(fromS3).slice(0, limit);
}

/** One vacancy by id, for the /jobs/[id] view page. Null if not found. */
export async function getJob(id: string): Promise<JobItem | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 1800, expire: 86400 });
  cacheTag(JOBS_TAG);

  const items = await listUploadedJobs();
  const match = items.find((it) => it.id === id);
  return match ? fromS3(match) : null;
}
