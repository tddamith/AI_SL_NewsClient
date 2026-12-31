import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/trendline/AdminShell";
import { searchConsole as t } from "@/content/search-console";
import { site } from "@/config/site";
import { SESSION_COOKIE, accessAllowed, adminSample } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { sampleSearchReport } from "@/lib/sample-admin";
import { getSearchReport } from "@/lib/search-console";
import type { Row } from "@/lib/seo-report";

export const metadata: Metadata = { title: t.metaTitle, robots: { index: false, follow: false } };

const num = new Intl.NumberFormat("en-US");
const metrics = (r: Row) => [num.format(r.impressions), `${(r.ctr * 100).toFixed(1)}%`, r.position.toFixed(1)];
const metricHeads = [t.columns.impressions, t.columns.ctr, t.columns.position];

function Section({ id, title, sub, heads, rows }: { id: string; title: string; sub: string; heads: string[]; rows: ReactNode[][] }) {
  return (
    <section className="tl-dash-block" aria-labelledby={id}>
      <h2 className="tl-dash-h2" id={id}>{title}</h2>
      <p className="tl-dash-muted">{sub}</p>
      {rows.length === 0 ? <p className="tl-dash-muted">{t.empty}</p> : (
        <div className="tl-dash-scroll">
          <table className="tl-dash-table">
            <thead><tr>{heads.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{rows.map((cells, i) => <tr key={i}>{cells.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

async function Report() {
  await connection(); // credentials are read per request, never at build time
  // This page renders private data on the server, so it checks the session itself too.
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) redirect("/admin/login");
  const found = await getSearchReport();
  const report = found.status === "not_configured" && adminSample() ? sampleSearchReport(site.url) : found;
  if (report.status === "not_configured") return <p className="tl-dash-muted">{t.notConfigured}</p>;
  if (report.status === "error") return <p className="tl-dash-error" role="alert">{t.error} {report.message}</p>;
  const path = (url: string) => <a href={url}>{url.replace(/^https?:\/\/[^/]+/, "") || "/"}</a>;
  return (
    <div className="tl-dash">
      <p className="tl-dash-muted">{t.period(report.from, report.to)}</p>
      <Section id="sc-striking" {...t.striking} heads={[t.columns.query, t.columns.page, ...metricHeads]} rows={report.striking.map((r) => [r.keys[0], path(r.keys[1]), ...metrics(r)])} />
      <Section id="sc-lowctr" {...t.lowCtr} heads={[t.columns.page, ...metricHeads]} rows={report.lowCtr.map((r) => [path(r.keys[0]), ...metrics(r)])} />
      <Section id="sc-queries" {...t.queries} heads={[t.columns.query, t.columns.clicks, t.columns.change, ...metricHeads]} rows={report.queries.map((r) => {
        const change = r.clicks - r.previousClicks;
        return [r.keys[0], num.format(r.clicks), `${change > 0 ? "+" : ""}${num.format(change)}`, ...metrics(r)];
      })} />
    </div>
  );
}

export default function Page() {
  // Internal: hidden in production unless ENABLE_DASHBOARD is set (docs/dashboard.md).
  if (!dashboardEnabled()) notFound();
  return (
    <AdminShell current="/dashboard/search-console">
      <header className="tl-dash-head">
        <h1 className="tl-dash-title">{t.title}</h1>
        <p className="tl-dash-lede">{t.lede}</p>
      </header>
      <Suspense fallback={<p className="tl-dash-muted">{t.loading}</p>}><Report /></Suspense>
    </AdminShell>
  );
}
