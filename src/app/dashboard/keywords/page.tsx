import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { KeywordDashboard } from "@/components/trendline/KeywordDashboard";
import { keywords } from "@/content/keywords";
import { dashboardEnabled } from "@/lib/dashboard-access";

export const metadata: Metadata = { title: keywords.metaTitle, robots: { index: false, follow: false } };

export default function Page() {
  // Internal: hidden in production unless ENABLE_DASHBOARD is set (docs/dashboard.md).
  if (!dashboardEnabled()) notFound();
  // The client component reads ?research= via useSearchParams, which must sit inside Suspense.
  return <Suspense fallback={<p className="tl-dash-muted">{keywords.loading}</p>}><KeywordDashboard /></Suspense>;
}
