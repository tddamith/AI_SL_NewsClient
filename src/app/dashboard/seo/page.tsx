import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/trendline/AdminShell";
import { SeoDashboard } from "@/components/trendline/SeoDashboard";
import { seo } from "@/content/seo";
import { dashboardEnabled } from "@/lib/dashboard-access";

export const metadata: Metadata = { title: seo.list.metaTitle, robots: { index: false, follow: false } };

export default function Page() {
  // Internal: hidden in production unless ENABLE_DASHBOARD is set (docs/dashboard.md).
  if (!dashboardEnabled()) notFound();
  return (
    <AdminShell current="/dashboard/seo">
      <header className="tl-dash-head">
        <h1 className="tl-dash-title">{seo.list.title}</h1>
        <p className="tl-dash-lede">{seo.list.lede}</p>
      </header>
      <Suspense fallback={<p className="tl-dash-muted">…</p>}><SeoDashboard /></Suspense>
    </AdminShell>
  );
}
