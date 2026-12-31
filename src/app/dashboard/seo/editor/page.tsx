import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/trendline/AdminShell";
import { SeoEditor } from "@/components/trendline/SeoEditor";
import { seo } from "@/content/seo";
import { dashboardEnabled } from "@/lib/dashboard-access";

export const metadata: Metadata = { title: seo.editor.metaTitle, robots: { index: false, follow: false } };

export default function Page() {
  // Internal: hidden in production unless ENABLE_DASHBOARD is set (docs/dashboard.md).
  if (!dashboardEnabled()) notFound();
  return (
    <AdminShell current="/dashboard/seo">
      <header className="tl-dash-head">
        <h1 className="tl-dash-title">{seo.editor.title}</h1>
        <p className="tl-dash-lede"><Link href="/dashboard/seo">{seo.editor.back}</Link></p>
      </header>
      <Suspense fallback={<p className="tl-dash-muted">…</p>}><SeoEditor /></Suspense>
    </AdminShell>
  );
}
