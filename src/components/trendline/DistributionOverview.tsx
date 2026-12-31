import Link from "next/link";
import { distribution, overview as o, platforms, type Platform } from "@/content/distribution";
import type { DistributionOverviewData } from "@/lib/distribution";
import { zoneLine, zoneTimes } from "@/lib/format";
import { Media } from "./Media";
import { SetupGuide, type SetupStep } from "./SetupGuide";

/** Social distribution · Overview, from GET /api/v1/distribution/overview (src/lib/distribution.ts). `data` null = API unavailable. */
const Badge = ({ k }: { k: Platform }) => <span className="tl-dq-badge" title={platforms[k].name} role="img" aria-label={platforms[k].name} style={{ width: 26, height: 26, background: platforms[k].color }}>{platforms[k].short}</span>;
const Pill = ({ s }: { s: string }) => <span className="tl-do-pill" style={{ background: o.tone[s] }}>{s}</span>;
const num = new Intl.NumberFormat("en-US");
const zones = distribution.timeZones;
/** A time in USA Eastern and Sri Lanka time: the first zone bold, the second muted underneath. */
const Both = ({ iso, className }: { iso: string; className?: string }) => (
  <time className={`tl-do-zones${className ? ` ${className}` : ""}`} dateTime={iso} title={zoneTimes(iso, zones, true).map((z) => `${z.label}: ${z.text}`).join("\n")}>
    {zoneTimes(iso, zones, true).map((z) => <span key={z.zone}>{z.text} <small>{z.short}</small></span>)}
  </time>
);

function setupSteps(d: DistributionOverviewData): SetupStep[] {
  const st = o.setup.steps, s = d.setup;
  const step = (key: keyof typeof st, done: boolean, doneText: string): SetupStep => ({ key, title: st[key].title, text: st[key].text, cta: st[key].cta, href: st[key].href, done, doneText });
  return [
    step("acc", s.accounts_connected > 0, st.acc.done(s.accounts_connected)),
    step("ctry", s.countries_chosen && s.countries_on.length > 0, st.ctry.done(s.countries_on)),
    step("route", s.routed_accounts > 0, st.route.done(s.routed_accounts)),
    step("hours", s.rules_saved, st.hours.done(s.rules.per_hour, s.rules.gap_minutes)),
    step("go", s.autopilot_on, st.go.done()),
  ];
}

function Header() {
  return (
    <header className="tl-dq-head">
      <div>
        <p className="tl-dq-kicker">{o.kicker}</p>
        <h1 className="tl-dq-title">{o.title} <em>{o.titleEm}</em></h1>
      </div>
      <div className="tl-dq-actions"><span className="tl-dq-zones">{distribution.timesIn} {zones.map((z) => `${z.label} (${z.short})`).join(" and ")}</span><Link href="/dashboard/distribution/composer" className="tl-btn tl-btn-solid">{o.createPost}</Link></div>
    </header>
  );
}

function QuickActions() {
  return (
    <section className="tl-do-block">
      <div className="tl-do-blockhead"><h2>{o.quickTitle}</h2></div>
      <div className="tl-do-quick">
        <Link href="/dashboard/distribution/accounts" className="tl-btn">{o.quick[0]}</Link><Link href="/dashboard/distribution/articles" className="tl-btn">{o.quick[1]}</Link>
        <Link href="/dashboard/distribution/composer" className="tl-btn tl-btn-solid">{o.quick[2]}</Link><Link href="/dashboard/distribution/queue" className="tl-btn">{o.quick[3]}</Link>
      </div>
    </section>
  );
}

export function DistributionOverview({ data }: { data: DistributionOverviewData | null }) {
  if (!data) {
    return (
      <>
        <Header />
        <div role="alert" className="tl-do-alert"><b>{o.unavailable.title}</b><span>{o.unavailable.text}</span></div>
        <QuickActions />
      </>
    );
  }

  const { accounts: acc, kpis: k } = data;
  const attention = acc.attention.map((a) => o.alert.account(a.name, platforms[a.platform].name, a.status, a.expires_in_days)).join(", and ");
  const delta = k.articles_7d - k.articles_prev_7d;
  const kpis = [
    { label: o.kpi.accounts, value: o.kpi.accountsValue(acc.summary.connected, acc.summary.total), note: o.kpi.accountsNote(acc.attention.length), tone: "solid" },
    { label: o.kpi.articles, value: num.format(k.articles_7d), note: o.kpi.articlesNote(delta), tone: delta >= 0 ? "up" : "muted" },
    { label: o.kpi.scheduled, value: num.format(k.scheduled), note: o.kpi.scheduledNote(k.next_at ? zoneLine(k.next_at, zones) : null), tone: "muted" },
    { label: o.kpi.published, value: num.format(k.published_7d), note: o.kpi.publishedNote(k.success_rate), tone: "up" },
    { label: o.kpi.failed, value: num.format(k.failed_7d), note: o.kpi.failedNote(k.missed_7d), tone: k.failed_7d ? "alert" : "muted" },
  ];

  return (
    <>
      <Header />

      <SetupGuide steps={setupSteps(data)} />

      {acc.attention.length ? (
        <div role="status" className="tl-do-alert"><b>{o.alert.label}</b><span>{attention}.{o.alert.affected(acc.queued_affected)}</span><Link href="/dashboard/distribution/accounts" className="tl-btn">{o.alert.cta}</Link></div>
      ) : null}
      {data.autopilot.paused && data.setup.accounts_connected > 0 ? <p className="tl-dq-notice tl-dq-notice-warn" role="status">{o.autopilotPaused}</p> : null}

      <section aria-label="Key numbers" className="tl-do-kpis">
        {kpis.map((x) => <div key={x.label} data-tone={x.tone}><span>{x.label}</span><strong>{x.value}</strong><em>{x.note}</em></div>)}
      </section>

      <div className="tl-do-cols">
        <section className="tl-do-block">
          <div className="tl-do-blockhead"><h2>{o.upcomingTitle}</h2><Link href="/dashboard/distribution/queue" className="tl-dq-link">{o.viewQueue}</Link></div>
          {data.upcoming.length === 0 ? <p className="tl-dash-muted">{o.noUpcoming}</p> : (
            <ol className="tl-do-queue">
              {data.upcoming.map((q, i) => (
                <li key={q.id}>
                  <span className="tl-do-num">{i + 1}</span>
                  <div className="tl-do-main">
                    <span className="tl-dq-article">
                      <span className="tl-do-thumb"><Media src={q.article.image_url ?? undefined} ratio="4 / 3" /></span>
                      <span className="tl-do-text"><Link href={`/news/${q.article.slug}`}><b>{q.article.headline}</b></Link><span>{q.keyword} · {q.country_name}</span></span>
                    </span>
                    <div className="tl-do-line">
                      <span className="tl-do-badges">{q.platforms.map((p) => <Badge key={p} k={p} />)}</span>
                      <Both iso={q.slot_at} />
                      <Pill s={o.state[q.state]} />
                    </div>
                  </div>
                  <div className="tl-do-row"><Link href="/dashboard/distribution/composer" className="tl-btn tl-dq-sm">{o.edit}</Link><Link href="/dashboard/distribution/queue" className="tl-btn tl-dq-sm">{o.reschedule}</Link></div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="tl-do-stack">
          <QuickActions />
          <section className="tl-do-block">
            <div className="tl-do-blockhead"><h2>{o.activityTitle}</h2><Link href="/dashboard/distribution/published" className="tl-dq-link">{o.allPosts}</Link></div>
            {data.activity.length === 0 ? <p className="tl-dash-muted">{o.noActivity}</p> : (
              <ul className="tl-do-activity">
                {data.activity.map((a) => (
                  <li key={a.id}>
                    <Badge k={a.platform} />
                    <span title={a.error ?? a.account_name}>{a.post_url ? <a href={a.post_url} target="_blank" rel="noopener noreferrer">{a.headline ?? o.untitled}</a> : a.headline ?? o.untitled}</span>
                    <span className="tl-do-end"><Pill s={o.sendStatus[a.status]} /><Both iso={a.at} /></span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section className="tl-do-block">
        <div className="tl-do-blockhead"><h2>{o.perfTitle}</h2><Link href="/dashboard/distribution/analytics" className="tl-dq-link">{o.openAnalytics}</Link></div>
        <div className="tl-do-table">
          <table>
            <thead><tr>{o.perfHead.map((h, i) => <th key={h} scope="col" data-num={i > 0}>{h}</th>)}</tr></thead>
            <tbody>
              {data.platforms.map((p) => (
                <tr key={p.platform}><td><span className="tl-do-plat"><Badge k={p.platform} />{platforms[p.platform].name}</span></td><td data-num="true">{p.accounts}</td><td data-num="true">{num.format(p.published_7d)}</td><td data-num="true">{num.format(p.failed_7d)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="tl-dash-muted">{o.perfNote}</p>
      </section>
    </>
  );
}
