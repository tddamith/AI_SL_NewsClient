import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/trendline/AdminShell";
import { ArticleDetail } from "@/components/trendline/ArticleDetail";
import { research } from "@/content/research";
import { dashboardEnabled } from "@/lib/dashboard-access";

export const metadata: Metadata = { title: research.article.metaTitle, robots: { index: false, follow: false } };

export default function Page() {
  // Internal: hidden in production unless ENABLE_DASHBOARD is set (docs/dashboard.md).
  if (!dashboardEnabled()) notFound();
  return (
    <AdminShell current="/dashboard/news">
      <header className="tl-dash-head">
        <h1 className="tl-dash-title">{research.article.metaTitle}</h1>
        <p className="tl-dash-lede"><Link href="/dashboard/news">{research.article.back}</Link></p>
      </header>
      {/* client components read ?id= / ?trend= via useSearchParams, which must sit inside Suspense */}
      <Suspense fallback={<p className="tl-dash-muted">…</p>}><ArticleDetail /></Suspense>
    </AdminShell>
  );
}
