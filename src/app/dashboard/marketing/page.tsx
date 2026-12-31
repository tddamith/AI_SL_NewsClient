import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/trendline/AdminShell";
import { MarketingHeader } from "@/components/trendline/MarketingHeader";
import { marketing as m } from "@/content/marketing";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { getArticles, getRecentArticles } from "@/lib/public-api";

const t = m.overview;
export const metadata: Metadata = { title: t.metaTitle, robots: { index: false, follow: false } };

export default async function Page() {
  // Internal: hidden in production unless ENABLE_DASHBOARD is set (docs/dashboard.md).
  if (!dashboardEnabled()) notFound();
  const [latest, week] = await Promise.all([getArticles({ page_size: 5 }), getRecentArticles(7 * 24)]);
  return (
    <AdminShell current="/dashboard/marketing">
      <MarketingHeader current="/dashboard/marketing" kicker={t.kicker} title={t.title} titleEm={t.titleEm} />
      <section className="tl-kw-stats" aria-label={t.title}>
        <div className="tl-kw-stat tl-kw-stat-google"><span className="tl-kw-label">{t.published}</span><strong>{latest ? `${week.length}${week.length === 50 ? "+" : ""}` : "—"}</strong>{t.publishedNote}</div>
        {t.kpis.map((k) => <div key={k} className="tl-kw-stat tl-kw-stat-generated"><span className="tl-kw-label">{k}</span><strong>—</strong>{t.notConnected}</div>)}
      </section>
      <section className="tl-kw-section" aria-labelledby="mk-latest">
        <h2 id="mk-latest" className="tl-kw-label">{t.latest}</h2>
        {!latest ? <p className="tl-dash-error">{m.unreachable}</p> : latest.items.length === 0 ? <p className="tl-dash-muted">{m.noArticles}</p> : (
          <ul className="tl-mk-list">
            {latest.items.map((a) => <li key={a.slug}><span>{a.headline} <span className="tl-dash-muted">{a.category}</span></span><Link href={`/dashboard/marketing/share?article=${a.slug}`}>{t.share}</Link></li>)}
          </ul>
        )}
      </section>
      <section className="tl-kw-section" aria-labelledby="mk-missing">
        <h2 id="mk-missing" className="tl-kw-label">{t.missing}</h2>
        <p className="tl-dash-muted">{t.missingNote}</p>
        <ul className="tl-mk-list">{t.sources.map((s) => <li key={s.name}><span><strong>{s.name}</strong><br /><span className="tl-dash-muted">{s.needs}</span></span></li>)}</ul>
      </section>
    </AdminShell>
  );
}
