"use server";

import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { JOBS_TAG } from "@/lib/jobs";
import { uploadJobFile, type JobFileKind } from "@/lib/jobs-s3";

export type UploadJobResult = { ok: true } | { ok: false; error: string };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_BYTES = 15 * 1024 * 1024;

function checkFile(file: FormDataEntryValue | null, required: boolean): string | null {
  if (!(file instanceof File) || !file.size) return required ? "Choose the notice PDF." : null;
  if (file.size > MAX_BYTES) return "That file is larger than 15MB.";
  if (file.type && file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) return "Only PDF files are accepted.";
  return null;
}

async function uploadOne(kind: JobFileKind, file: File, shared: { title: string; department: string; closingDate: string; publishedDate: string; id?: string }) {
  const body = Buffer.from(await file.arrayBuffer());
  return uploadJobFile({ ...shared, kind, fileName: file.name, contentType: file.type || "application/pdf", body });
}

/** Admin publish: notice (+ optional application) PDFs go to S3, then src/lib/jobs.ts shows the vacancy on /jobs. */
export async function uploadJob(formData: FormData): Promise<UploadJobResult> {
  if (!dashboardEnabled()) return { ok: false, error: "Not found." };
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, error: "Sign in again to publish a vacancy." };

  const title = String(formData.get("title") ?? "").trim();
  const department = String(formData.get("department") ?? "").trim();
  const publishedDate = String(formData.get("publishedDate") ?? "");
  const closingDate = String(formData.get("closingDate") ?? "");
  const notice = formData.get("notice");
  const application = formData.get("application");

  if (!title) return { ok: false, error: "Enter the job title." };
  if (!department) return { ok: false, error: "Enter the department." };
  if (!DATE.test(publishedDate)) return { ok: false, error: "Pick a valid published date." };
  if (!DATE.test(closingDate)) return { ok: false, error: "Pick a valid closing date." };

  const noticeError = checkFile(notice, true);
  if (noticeError) return { ok: false, error: noticeError };
  const applicationError = checkFile(application, false);
  if (applicationError) return { ok: false, error: applicationError };

  const shared = { title, department, closingDate, publishedDate };
  const noticeResult = await uploadOne("NOTICE", notice as File, shared);
  if (!noticeResult.ok) return noticeResult;

  if (application instanceof File && application.size) {
    const applicationResult = await uploadOne("APPLICATION", application, { ...shared, id: noticeResult.id });
    if (!applicationResult.ok) return applicationResult;
  }

  revalidateTag(JOBS_TAG, { expire: 0 });
  return { ok: true };
}
