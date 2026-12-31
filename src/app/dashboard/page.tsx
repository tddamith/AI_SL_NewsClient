import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/trendline/AdminShell";
import { TrendsDashboard } from "@/components/trendline/TrendsDashboard";
import { dashboard } from "@/content/dashboard";
import { dashboardEnabled } from "@/lib/dashboard-access";

export const metadata: Metadata = { title: dashboard.metaTitle, robots: { index: false, follow: false } };

export default function DashboardPage() {
  // Internal: hidden in production unless ENABLE_DASHBOARD is set. Put it behind auth before enabling (docs/dashboard.md).
  if (!dashboardEnabled()) notFound();
  return (
    <AdminShell current="/dashboard">
      <header className="tl-dash-head">
        <h1 className="tl-dash-title">{dashboard.title}</h1>
        <p className="tl-dash-lede">{dashboard.lede}</p>
      </header>
      <TrendsDashboard />
    </AdminShell>
  );
}
