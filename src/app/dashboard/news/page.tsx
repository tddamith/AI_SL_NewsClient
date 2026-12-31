import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/trendline/AdminShell";
import { NewsDiscovery } from "@/components/trendline/NewsDiscovery";
import { research } from "@/content/research";
import { dashboardEnabled } from "@/lib/dashboard-access";

export const metadata: Metadata = { title: research.news.metaTitle, robots: { index: false, follow: false } };

export default function Page() {
  // Internal: hidden in production unless ENABLE_DASHBOARD is set (docs/dashboard.md).
  if (!dashboardEnabled()) notFound();
  return (
    <AdminShell current="/dashboard/news">
      <header className="tl-dash-head">
        <h1 className="tl-dash-title">{research.news.title}</h1>
        <p className="tl-dash-lede">{research.news.lede}</p>
      </header>
      {/* client components read ?id= / ?trend= via useSearchParams, which must sit inside Suspense */}
      <Suspense fallback={<p className="tl-dash-muted">…</p>}><NewsDiscovery /></Suspense>
    </AdminShell>
  );
}
