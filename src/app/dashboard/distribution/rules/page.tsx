import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminShell } from "@/components/trendline/AdminShell";
import { AutomationRules } from "@/components/trendline/AutomationRules";
import { DistributionNav } from "@/components/trendline/DistributionNav";
import { rules as t } from "@/content/distribution";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { getQueue } from "@/lib/distribution";

export const metadata: Metadata = { title: t.metaTitle, robots: { index: false, follow: false } };

async function Rules() {
  await connection(); // private, per-request data: never rendered at build time
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) redirect("/admin/login");
  // The posting pace is live (the queue's rules); without the API the rest of the page still shows, with a notice on the pace.
  const q = await getQueue();
  return <AutomationRules pace={q?.rules ?? null} today={q?.autopilot.posts_today ?? 0} />;
}

/** Social distribution · Automation rules. The posting pace is live (PUT /queue/rules); the rule builder is still sample UI (docs/distribution.md). */
export default function Page() {
  // Internal: hidden in production unless ENABLE_DASHBOARD is set (docs/dashboard.md).
  if (!dashboardEnabled()) notFound();
  return <AdminShell current="/dashboard/distribution"><DistributionNav current="/dashboard/distribution/rules" /><Suspense fallback={<p className="tl-dash-muted">…</p>}><Rules /></Suspense></AdminShell>;
}
