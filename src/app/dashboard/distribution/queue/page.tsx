import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminShell } from "@/components/trendline/AdminShell";
import { DistributionNav } from "@/components/trendline/DistributionNav";
import { PublishingQueue } from "@/components/trendline/PublishingQueue";
import { distribution as t } from "@/content/distribution";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { getQueue } from "@/lib/distribution";

export const metadata: Metadata = { title: t.metaTitle, robots: { index: false, follow: false } };

async function Queue() {
  await connection(); // private, per-request data: never rendered at build time
  // Renders private data on the server, so it checks the session itself too (as well as src/proxy.ts).
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) redirect("/admin/login");
  const data = await getQueue();
  if (!data) return <div role="alert" className="tl-do-alert"><b>{t.unavailable.title}</b><span>{t.unavailable.text}</span></div>;
  return <PublishingQueue initial={data} />;
}

/** Social distribution · Publishing queue, live from GET /api/v1/distribution/queue; actions in ./actions.ts (docs/distribution.md). */
export default function Page() {
  // Internal: hidden in production unless ENABLE_DASHBOARD is set (docs/dashboard.md).
  if (!dashboardEnabled()) notFound();
  return (
    <AdminShell current="/dashboard/distribution">
      <DistributionNav current="/dashboard/distribution/queue" />
      <Suspense fallback={<p className="tl-dash-muted">{t.loading}</p>}><Queue /></Suspense>
    </AdminShell>
  );
}
