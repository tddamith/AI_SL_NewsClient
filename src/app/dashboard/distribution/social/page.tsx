import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminShell } from "@/components/trendline/AdminShell";
import { DistributionNav } from "@/components/trendline/DistributionNav";
import { SocialPostPanel } from "@/components/trendline/SocialPostPanel";
import { social as t } from "@/content/social";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { distributionApi } from "@/lib/distribution";
import type { SocialList } from "@/lib/social-types";

export const metadata: Metadata = { title: t.metaTitle, robots: { index: false, follow: false } };

const PATH = "/dashboard/distribution/social";
/** An article id, or a story link ending in one. */
const idFrom = (v: string) => v.trim().split(/[?#]/)[0].replace(/\/$/, "").match(/[a-f0-9]{24}$/)?.[0] ?? null;

async function Posts({ searchParams }: { searchParams: Promise<{ id?: string | string[] }> }) {
  await connection(); // private, per-request data: never rendered at build time
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) redirect("/admin/login");
  const raw = (await searchParams).id;
  const id = typeof raw === "string" ? idFrom(raw) : null;
  const data = await distributionApi<SocialList>("social-posts");
  if (!data) return <p className="tl-dash-error" role="alert">{t.unavailable}</p>;
  return (
    <div className="tl-dash-block tl-sp-page">
      <form action={PATH} className="tl-sp-row">
        <label className="tl-sp-field tl-sp-grow">{t.find.label}<input className="tl-input" name="id" placeholder={t.find.placeholder} defaultValue={typeof raw === "string" ? raw : ""} required /></label>
        <button type="submit" className="tl-kw-btn">{t.find.button}</button>
      </form>
      {typeof raw === "string" && !id ? <p className="tl-dash-error" role="alert">{t.find.bad}</p> : null}
      {id ? <section aria-label={t.panel}><SocialPostPanel key={id} articleId={id} /></section> : null}

      <section aria-labelledby="sp-recent">
        <h2 id="sp-recent" className="tl-dash-h3">{t.recent.title}</h2>
        {data.items.length ? (
          <ul className="tl-rs-list">{data.items.map((p) => <li key={p.article_id}><Link href={`${PATH}?id=${p.article_id}`}>{p.title ?? p.article_id}</Link> <span className="tl-dash-pill">{t.status[p.status]}</span></li>)}</ul>
        ) : <p className="tl-dash-muted">{t.recent.empty}</p>}
      </section>

      <section aria-labelledby="sp-usage">
        <h2 id="sp-usage" className="tl-dash-h3">{t.usage.title}</h2>
        {data.usage.length ? (
          <table className="tl-sp-usage">
            <thead><tr><th scope="col">{t.usage.day}</th><th scope="col">{t.usage.calls}</th><th scope="col">{t.usage.input}</th><th scope="col">{t.usage.output}</th></tr></thead>
            <tbody>{data.usage.map((u) => <tr key={u.day}><th scope="row">{u.day}</th><td>{u.calls}</td><td>{u.input_tokens}</td><td>{u.output_tokens}</td></tr>)}</tbody>
          </table>
        ) : <p className="tl-dash-muted">{t.usage.empty}</p>}
      </section>
    </div>
  );
}

/** Social distribution · Social posts (Claude), live from GET /api/v1/distribution/social-posts (docs/social-posts.md). */
export default function Page({ searchParams }: PageProps<"/dashboard/distribution/social">) {
  if (!dashboardEnabled()) notFound();
  return (
    <AdminShell current="/dashboard/distribution">
      <DistributionNav current={PATH} />
      <h1 className="tl-dash-h3">{t.title}</h1>
      <p className="tl-dash-muted">{t.intro}</p>
      <Suspense fallback={<p className="tl-dash-muted">{t.loading}</p>}><Posts searchParams={searchParams as Promise<{ id?: string | string[] }>} /></Suspense>
    </AdminShell>
  );
}
