import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminShell } from "@/components/trendline/AdminShell";
import { JobUploadForm } from "@/components/trendline/JobUploadForm";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { listUploadedJobs, s3Configured } from "@/lib/jobs-s3";

export const metadata: Metadata = { title: "Jobs upload", robots: { index: false, follow: false } };

const muted = { color: "var(--tl-dash-muted, var(--tl-ink-muted))" } as const;

async function Uploaded() {
  await connection(); // private, per-request data: never rendered at build time
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) redirect("/admin/login");

  if (!s3Configured()) {
    return (
      <div role="alert" className="tl-do-alert">
        <b>S3 is not configured</b>
        <span>Set S3_BUCKET, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY (.env.local) to turn this on.</span>
      </div>
    );
  }

  const items = await listUploadedJobs();
  return (
    <>
      <JobUploadForm />
      <section style={{ marginTop: 32 }}>
        <h2 style={{ font: "600 18px/1.4 var(--tl-font-sans)", margin: "0 0 12px" }}>Published vacancies</h2>
        {items.length ? (
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
            {items.map((j) => (
              <li key={j.id} style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", padding: "12px 16px", border: "1px solid var(--tl-rule-soft)", borderRadius: 8 }}>
                <span style={{ font: "600 15px/1.4 var(--tl-font-sans)" }}>{j.title}</span>
                <span style={{ font: "400 14px/1.4 var(--tl-font-sans)", ...muted }}>{j.department}</span>
                <span style={{ font: "400 13px/1.4 var(--tl-font-sans)", ...muted }}>Closes {j.closingDate}</span>
                <span style={{ font: "400 13px/1.4 var(--tl-font-sans)", ...muted }}>{j.files.map((f) => f.kind).join(", ")}</span>
                <Link href={`/jobs/${j.id}`} style={{ marginLeft: "auto", font: "600 14px/1.4 var(--tl-font-sans)" }}>View on site →</Link>
              </li>
            ))}
          </ul>
        ) : <p style={{ margin: 0, font: "400 15px/1.5 var(--tl-font-sans)", ...muted }}>Nothing published yet.</p>}
      </section>
    </>
  );
}

/** Admin: publish a government job vacancy (notice + optional application PDF) straight to S3; it then appears on the public /jobs list (src/lib/jobs.ts). */
export default function JobsAdminPage() {
  if (!dashboardEnabled()) notFound();
  return (
    <AdminShell current="/dashboard/jobs">
      <header className="tl-dash-head">
        <h1 className="tl-dash-title">Jobs upload</h1>
        <p className="tl-dash-lede">Publish a government job vacancy — the notice and, when one exists, its application form.</p>
      </header>
      <Suspense fallback={<p className="tl-dash-muted">Loading…</p>}><Uploaded /></Suspense>
    </AdminShell>
  );
}
