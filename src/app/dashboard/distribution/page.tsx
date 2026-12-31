import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminShell } from "@/components/trendline/AdminShell";
import { DistributionNav } from "@/components/trendline/DistributionNav";
import { DistributionOverview } from "@/components/trendline/DistributionOverview";
import { overview as o } from "@/content/distribution";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { getDistributionOverview } from "@/lib/distribution";

export const metadata: Metadata = { title: o.metaTitle, robots: { index: false, follow: false } };

async function Overview() {
  await connection(); // private, per-request data: never rendered at build time
  // Renders private data on the server, so it checks the session itself too (as well as src/proxy.ts).
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) redirect("/admin/login");
  return <DistributionOverview data={await getDistributionOverview()} />;
}

/** Social distribution · Overview, live from GET /api/v1/distribution/overview (docs/distribution.md). */
export default function Page() {
  // Internal: hidden in production unless ENABLE_DASHBOARD is set (docs/dashboard.md).
  if (!dashboardEnabled()) notFound();
  return (
    <AdminShell current="/dashboard/distribution">
      <DistributionNav current="/dashboard/distribution" />
      <Suspense fallback={<p className="tl-dash-muted">{o.loading}</p>}><Overview /></Suspense>
    </AdminShell>
  );
}
