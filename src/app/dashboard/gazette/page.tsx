import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminShell } from "@/components/trendline/AdminShell";
import { GazetteUploadForm } from "@/components/trendline/GazetteUploadForm";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { listUploadedGazettes, s3Configured } from "@/lib/gazette-s3";

export const metadata: Metadata = { title: "Gazette upload", robots: { index: false, follow: false } };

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

  const items = await listUploadedGazettes();
  return (
    <>
      <GazetteUploadForm />
      <section style={{ marginTop: 32 }}>
        <h2 style={{ font: "600 18px/1.4 var(--tl-font-sans)", margin: "0 0 12px" }}>Uploaded gazettes</h2>
        {items.length ? (
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
            {items.map((g) => (
              <li key={g.id} style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", padding: "12px 16px", border: "1px solid var(--tl-rule-soft)", borderRadius: 8 }}>
                <span style={{ font: "600 15px/1.4 var(--tl-font-sans)" }}>{g.number}</span>
                <span style={{ font: "400 14px/1.4 var(--tl-font-sans)", ...muted }}>{g.date}</span>
                <span style={{ font: "400 13px/1.4 var(--tl-font-sans)", ...muted }}>{g.files.map((f) => f.language).join(", ")}</span>
                <Link href={`/gazette/s3-${g.id}`} style={{ marginLeft: "auto", font: "600 14px/1.4 var(--tl-font-sans)" }}>View on site →</Link>
              </li>
            ))}
          </ul>
        ) : <p style={{ margin: 0, font: "400 15px/1.5 var(--tl-font-sans)", ...muted }}>Nothing uploaded yet.</p>}
      </section>
    </>
  );
}

/** Admin: upload a gazette PDF straight to S3; it then appears on the public /gazette list (src/lib/gazette.ts), ahead of the live documents.gov.lk feed. */
export default function GazetteAdminPage() {
  if (!dashboardEnabled()) notFound();
  return (
    <AdminShell current="/dashboard/gazette">
      <header className="tl-dash-head">
        <h1 className="tl-dash-title">Gazette upload</h1>
        <p className="tl-dash-lede">
          Publish a Government Gazette by uploading its PDF or linking to one already online — useful while the live documents.gov.lk feed can&apos;t be reached from this network.{" "}
          <a href="https://documents.gov.lk/web/gazettes" target="_blank" rel="noopener noreferrer" style={{ font: "600 15px/1.5 var(--tl-font-sans)" }}>Open the official Gazette site ↗</a>
        </p>
      </header>
      <Suspense fallback={<p className="tl-dash-muted">Loading…</p>}><Uploaded /></Suspense>
    </AdminShell>
  );
}
