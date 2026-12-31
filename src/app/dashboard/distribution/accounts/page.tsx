import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminShell } from "@/components/trendline/AdminShell";
import { ConnectedAccounts } from "@/components/trendline/ConnectedAccounts";
import { DistributionNav } from "@/components/trendline/DistributionNav";
import { accounts as t } from "@/content/distribution";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { getAccounts } from "@/lib/distribution";

export const metadata: Metadata = { title: t.metaTitle, robots: { index: false, follow: false } };

type Search = { connect?: string; n?: string; reconnected?: string; detail?: string };

/** The OAuth callback route sends the admin back with ?connect=<status>; turn it into one notice. Unknown values are ignored. */
function notice(q: Search) {
  const c = q.connect ?? "";
  const copy = t.callback[c];
  if (!copy) return null;
  if (c === "ok") return q.reconnected === "no" ? { text: t.callback.notReconnected as string, error: true } : { text: (copy as (n: number) => string)(Number(q.n) || 0) };
  const detail = (q.detail ?? "").slice(0, 200);
  return { text: `${copy as string}${detail ? ` (${detail})` : ""}`, error: true };
}

async function Accounts({ searchParams }: { searchParams: Promise<Search> }) {
  await connection(); // private, per-request data: never rendered at build time
  // Renders private data on the server, so it checks the session itself too (as well as src/proxy.ts).
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) redirect("/admin/login");
  const data = await getAccounts();
  if (!data) return <div role="alert" className="tl-do-alert"><b>{t.unavailable.title}</b><span>{t.unavailable.text}</span></div>;
  return <ConnectedAccounts initial={data} notice={notice(await searchParams)} />;
}

/** Social distribution · Connected accounts, live from /api/v1/distribution/accounts; actions in ./actions.ts, OAuth return in ./callback (docs/distribution.md). */
export default function Page({ searchParams }: PageProps<"/dashboard/distribution/accounts">) {
  // Internal: hidden in production unless ENABLE_DASHBOARD is set (docs/dashboard.md).
  if (!dashboardEnabled()) notFound();
  return (
    <AdminShell current="/dashboard/distribution">
      <DistributionNav current="/dashboard/distribution/accounts" />
      <Suspense fallback={<p className="tl-dash-muted">{t.loading}</p>}><Accounts searchParams={searchParams as Promise<Search>} /></Suspense>
    </AdminShell>
  );
}
