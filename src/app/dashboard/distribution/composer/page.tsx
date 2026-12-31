import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/trendline/AdminShell";
import { DistributionNav } from "@/components/trendline/DistributionNav";
import { PostComposer } from "@/components/trendline/PostComposer";
import { composer as t } from "@/content/distribution";
import { dashboardEnabled } from "@/lib/dashboard-access";

export const metadata: Metadata = { title: t.metaTitle, robots: { index: false, follow: false } };

/** Social distribution · Post composer. Step 1 of the rollout: sample data; saving and sending are wired later (docs/distribution.md). */
export default function Page() {
  // Internal: hidden in production unless ENABLE_DASHBOARD is set (docs/dashboard.md).
  if (!dashboardEnabled()) notFound();
  return <AdminShell current="/dashboard/distribution"><DistributionNav current="/dashboard/distribution/queue" /><PostComposer /></AdminShell>;
}
