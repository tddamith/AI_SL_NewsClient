import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminShell } from "@/components/trendline/AdminShell";
import { DistributionNav } from "@/components/trendline/DistributionNav";
import { PostCreator } from "@/components/trendline/PostCreator";
import { creator as t } from "@/content/distribution";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { getCreator } from "@/lib/distribution";

export const metadata: Metadata = { title: t.metaTitle, robots: { index: false, follow: false } };

async function Posts({ searchParams }: { searchParams: Promise<{ item?: string | string[] }> }) {
  await connection(); // private, per-request data: never rendered at build time
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) redirect("/admin/login");
  const data = await getCreator();
  if (!data) return <div role="alert" className="tl-do-alert"><b>{t.unavailable.title}</b><span>{t.unavailable.text}</span></div>;
  // ?item=<queue item id>: the Publishing queue's "Edit" opens this post in the editor
  const item = (await searchParams).item;
  return <PostCreator initial={data} select={typeof item === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(item) ? item : undefined} />;
}

/** Social distribution · Post creation (Gemini), live from GET /api/v1/distribution/creator (docs/distribution.md). */
export default function Page({ searchParams }: PageProps<"/dashboard/distribution/create">) {
  if (!dashboardEnabled()) notFound();
  return (
    <AdminShell current="/dashboard/distribution">
      <DistributionNav current="/dashboard/distribution/create" />
      <Suspense fallback={<p className="tl-dash-muted">{t.loading}</p>}><Posts searchParams={searchParams as Promise<{ item?: string | string[] }>} /></Suspense>
    </AdminShell>
  );
}
