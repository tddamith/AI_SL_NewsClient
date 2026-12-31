"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { keywords as t } from "@/content/keywords";
import type { Keyword, KeywordList, KeywordOpportunities, KeywordRun, Provider } from "@/lib/keyword-types";
import type { Report, ReportList } from "@/lib/research-types";
import { errorText, qs, useApi, useDebounced } from "@/lib/use-api";
import { AdminShell } from "./AdminShell";
import { Button } from "./Button";
import { fmtDate } from "./research-ui";

const API = "/api/dashboard";
const MAX_SEEDS = 10; // backend limit on extra_seeds
const COUNTRIES = ["LK", "IN", "US", "GB", "AU", "CA", "DE", "JP", "BR", "SG", "FR", "PK", "AE"];
const LANGUAGES = [["si", "Sinhala"], ["ta", "Tamil"], ["en", "English"], ["de", "German"], ["fr", "French"], ["ja", "Japanese"], ["pt", "Portuguese"], ["es", "Spanish"], ["it", "Italian"], ["ar", "Arabic"], ["hi", "Hindi"], ["ur", "Urdu"]];
const ISO: Record<string, string> = { usa: "US", "united states": "US", us: "US", uk: "GB", "united kingdom": "GB", "sri lanka": "LK", india: "IN", australia: "AU", canada: "CA", germany: "DE", japan: "JP", brazil: "BR", singapore: "SG", france: "FR", pakistan: "PK", uae: "AE" };
const num = new Intl.NumberFormat("en-US");
const month = (m: number) => new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(Date.UTC(2000, m - 1, 1));

type Kind = "google" | "generated" | "trends_rss";
const kindOf = (k: Keyword): Kind => (k.google_metrics ? "google" : k.origin === "google_trends_rss" ? "trends_rss" : "generated");

/** Filter tabs. `params` are the matching backend filters, so Export CSV returns what the tab shows. */
const TABS: { id: keyof typeof t.tabs; test: (k: Keyword) => boolean; params: Record<string, string> }[] = [
  { id: "all", test: () => true, params: {} },
  { id: "google", test: (k) => kindOf(k) === "google", params: { kind: "google" } },
  { id: "generated", test: (k) => kindOf(k) === "generated", params: { kind: "generated" } },
  { id: "trends_rss", test: (k) => kindOf(k) === "trends_rss", params: { kind: "trends_rss" } },
  { id: "long_tail", test: (k) => k.classification === "long_tail", params: { classification: "long_tail" } },
  { id: "question", test: (k) => k.classification === "question", params: { classification: "question" } },
  { id: "commercial", test: (k) => k.intent === "commercial", params: { intent: "commercial" } },
];

const volume = (k: Keyword) => (k.metrics?.avg_monthly_searches != null ? num.format(k.metrics.avg_monthly_searches) : t.notReturned);
const points = (k: Keyword) => (k.monthly_search_volumes ?? []).slice(-12);

function Sources({ providers }: { providers?: Provider[] }) {
  return (
    <div className="tl-adm-sources" aria-live="polite">
      <p className="tl-kw-label">{t.sources}</p>
      {providers
        ? providers.map((p) => <div key={p.name} className="tl-adm-source">{t.providerNames[p.name] ?? p.name}<small>{t.providerStatus[p.status] ?? p.status} · {p.message}</small></div>)
        : Object.values(t.providerNames).map((n) => <div key={n} className="tl-adm-source">{n}<small>{t.sourceUnknown}</small></div>)}
    </div>
  );
}

function History({ k }: { k: Keyword }) {
  const data = points(k);
  const peak = Math.max(0, ...data.map((v) => v.searches ?? 0));
  const peakAt = data.find((v) => v.searches === peak);
  const m = k.metrics;
  return (
    <div className="tl-kw-section">
      <div className="tl-dash-row">
        <h2 className="tl-kw-label">{t.history.title} · <em>{k.keyword}</em></h2>
        {m?.avg_monthly_searches != null ? <span className="tl-dash-muted">{t.history.avg}: {num.format(m.avg_monthly_searches)}{m.competition ? ` · ${t.history.competition} ${m.competition.toLowerCase()}` : ""}</span> : null}
      </div>
      {peak > 0 && peakAt ? (
        <figure className="tl-dash-chart">
          <div className="tl-kw-bars" role="img" aria-label={`${t.history.chart} ${k.keyword}: ${data.map((v) => `${month(v.month)} ${v.year} ${v.searches == null ? t.noData : num.format(v.searches)}`).join(", ")}`}>
            {data.map((v) => (
              <span key={`${v.year}-${v.month}`} className="tl-kw-bar" title={`${month(v.month)} ${v.year}: ${v.searches == null ? t.noData : num.format(v.searches)}`}>
                <i>{v.searches != null ? <b style={{ height: `${Math.max(1, (v.searches / peak) * 100)}%` }} data-peak={v.searches === peak ? "" : undefined} /> : null}</i>
                {month(v.month)}
              </span>
            ))}
          </div>
          <figcaption className="tl-dash-muted">{t.history.peak} {num.format(peak)} · {month(peakAt.month)} {peakAt.year}. {k.geo} · {k.language}. {t.history.source}</figcaption>
        </figure>
      ) : (
        <div className="tl-kw-empty"><p className="tl-kw-primary">{t.history.emptyTitle}</p><p className="tl-dash-muted">{t.history.emptyText}</p></div>
      )}
      <p className="tl-dash-muted">{t.history.relevance}: {k.relevance}{k.opportunity_score != null ? ` · ${t.history.opportunity}: ${k.opportunity_score}` : ""}</p>
      {m?.low_top_of_page_bid_micros != null && m.high_top_of_page_bid_micros != null ? <p className="tl-dash-muted">{t.history.bids}: {(m.low_top_of_page_bid_micros / 1e6).toFixed(2)}–{(m.high_top_of_page_bid_micros / 1e6).toFixed(2)}</p> : null}
      {k.seed_why ? <p className="tl-dash-muted">{t.history.why}: {k.seed_why}</p> : null}
      {k.trend_signal ? <p className="tl-dash-muted">{k.trend_signal.approx_traffic_label} · {k.trend_signal.note}</p> : null}
      {k.score_breakdown ? (
        <details><summary>{t.history.breakdown}</summary><ul className="tl-rs-list">{Object.entries(k.score_breakdown).map(([name, v]) => <li key={name}>{name === "note" ? v : `${name.replaceAll("_", " ")}: ${v}`}</li>)}</ul></details>
      ) : null}
    </div>
  );
}

/** Local extension (client): admin keyword research for a completed report. Real Google numbers stay visibly separate from suggestions. */
export function KeywordDashboard() {
  const params = useSearchParams();
  const [chosenReport, setReport] = useState("");
  const [geo, setGeo] = useState("");
  const [language, setLanguage] = useState("");
  const [fallback, setFallback] = useState(true);
  const [seeds, setSeeds] = useState<string[]>([]);
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [run, setRun] = useState<KeywordRun | null>(null);
  const [version, setVersion] = useState(0);
  const [tab, setTab] = useState<keyof typeof t.tabs>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("opportunity_score");
  const [active, setActive] = useState<string | null>(null);
  const [showOpp, setShowOpp] = useState(false);
  const [exporting, setExporting] = useState(false);
  const q = useDebounced(search.trim().toLowerCase(), 300);

  const reports = useApi<ReportList>(`${API}/research?status=completed&page_size=50`);
  const reportId = chosenReport || params.get("research") || reports.data?.items[0]?.id || "";
  const report = useApi<Report>(reportId ? `${API}/research/${reportId}` : null);
  const loaded = report.data?.id === reportId ? report.data : undefined; // never act on the previous report while the next one loads
  const country = loaded?.event_location_detail.country?.trim().toLowerCase();
  const eventIso = country ? ISO[country] : undefined;
  const market = geo || eventIso || loaded?.trend_country || "";
  const scope = { research_id: reportId, geo: market, language };

  const list = useApi<KeywordList>(loaded ? `${API}/keywords?${qs({ ...scope, sort, order: sort === "keyword" ? "asc" : "desc", page_size: 200 })}&v=${version}` : null);
  const opp = useApi<KeywordOpportunities>(showOpp && loaded ? `${API}/keywords/opportunities?${qs({ research_id: reportId, geo: market })}&v=${version}` : null);

  const all = loaded ? (list.data?.items ?? []) : [];
  const current = TABS.find((x) => x.id === tab) ?? TABS[0];
  const rows = all.filter((k) => current.test(k) && (!q || k.keyword.toLowerCase().includes(q)));
  const primary = all.find((k) => k.selection === "primary");
  const secondary = all.filter((k) => k.selection === "secondary");
  const recommended = all.find((k) => k.classification === "primary");
  const detail = all.find((k) => k.id === active) ?? primary ?? recommended ?? all[0];
  const google = all.filter((k) => k.google_metrics);
  const top = google.filter((k) => k.opportunity_score != null).sort((a, b) => (b.opportunity_score ?? 0) - (a.opportunity_score ?? 0))[0];
  const ads = run?.providers.find((p) => p.name === "google_ads_keyword_planner");

  function pickReport(id: string) {
    setReport(id); setRun(null); setGeo(""); setSeeds([]); setDraft(null); setActive(null); setMessage(null); setTab("all");
  }

  function addSeed() {
    const s = draft?.trim();
    if (s && !seeds.includes(s) && seeds.length < MAX_SEEDS) setSeeds([...seeds, s]);
    setDraft(null);
  }

  async function post(path: string, body: object): Promise<Response | null> {
    setMessage(null);
    try {
      const r = await fetch(`${API}/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (r.ok) return r;
      setMessage(await errorText(r));
    } catch { setMessage(t.errors.load); }
    return null;
  }

  async function runResearch() {
    setBusy(true);
    const r = await post("keywords/research", { research_id: reportId, geo: market, language: language || undefined, include_rss_fallback: fallback, extra_seeds: seeds });
    setBusy(false);
    if (!r) return;
    const data = (await r.json()) as KeywordRun;
    setRun(data); setGeo(data.geo); setVersion((v) => v + 1); setActive(null); setTab("all");
  }

  async function choose(k: Keyword, role: "primary" | "secondary" | "none") {
    if (await post(`keywords/${k.id}/selection`, { role })) setVersion((v) => v + 1);
  }

  async function exportCsv() {
    setExporting(true);
    const r = await fetch(`${API}/keywords/export?${qs({ ...scope, ...current.params, q })}`, { cache: "no-store" });
    setExporting(false);
    if (!r.ok) { setMessage(await errorText(r)); return; }
    const url = URL.createObjectURL(await r.blob());
    const a = document.createElement("a");
    a.href = url; a.download = `keywords-${reportId}-${market}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  const lastRun = run?.research_date ?? all[0]?.research_date;
  const error = reports.error ?? report.error ?? list.error;

  return (
    <AdminShell current="/dashboard/keywords" aside={<Sources providers={run?.providers} />}>
        <header className="tl-dash-row">
          <div>
            <p className="tl-kw-label"><em>{t.kicker}</em></p>
            <h1 className="tl-kw-title">{t.title} <em>{t.titleEm}</em></h1>
          </div>
          <div className="tl-rs-actions">
            <button type="button" className="tl-kw-btn" aria-pressed={showOpp} onClick={() => setShowOpp((v) => !v)} disabled={!loaded}>{t.opportunities}</button>
            {reportId ? <Button variant="outline" href={`/dashboard/research?id=${reportId}`}>{t.openReport}</Button> : null}
          </div>
        </header>

        {error ? <p className="tl-dash-error" role="alert">{t.errors.load} {error}</p> : null}

        {showOpp && opp.data ? (
          <section className="tl-kw-section" aria-label={t.opportunities}>
            <h2 className="tl-kw-label">{t.opportunities} · <em>{opp.data.metrics_available ? t.oppByScore : t.oppByRelevance}</em></h2>
            {opp.data.items.length === 0 ? <p className="tl-dash-muted">{t.oppEmpty}</p> : (
              <ol className="tl-rs-list">{opp.data.items.map((k) => <li key={k.id}><button type="button" className="tl-dash-linkbtn" onClick={() => { setActive(k.id); setTab("all"); }}>{k.keyword}</button> <span className="tl-dash-muted">{volume(k)} · {k.opportunity_score ?? k.relevance}</span></li>)}</ol>
            )}
          </section>
        ) : null}

        <section className="tl-kw-section" aria-labelledby="kw-run">
          <h2 id="kw-run" className="tl-kw-label">{t.runTitle}</h2>
          <div className="tl-kw-fields">
            <label className="tl-dash-field tl-kw-wide">{t.report}
              <select className="tl-input" value={reportId} onChange={(e) => pickReport(e.target.value)}>
                {reports.data?.items.map((r) => <option key={r.id} value={r.id}>{r.event ?? r.topic} · {r.trend_country}{r.finished_at ? ` · ${fmtDate(r.finished_at)}` : ""}</option>)}
                {reportId && !reports.data?.items.some((r) => r.id === reportId) ? <option value={reportId}>{loaded?.event ?? reportId}</option> : null}
              </select>
            </label>
            <label className="tl-dash-field">{t.country}
              <select className="tl-input" value={market} onChange={(e) => { setGeo(e.target.value); setRun(null); }}>
                {(market && !COUNTRIES.includes(market) ? [market, ...COUNTRIES] : COUNTRIES).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="tl-dash-field">{t.language}
              <select className="tl-input" value={language} onChange={(e) => setLanguage(e.target.value)}>
                <option value="">{t.auto}</option>
                {LANGUAGES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
              </select>
            </label>
          </div>
          {reports.data && reports.data.items.length === 0 ? <p className="tl-dash-muted">{t.none}</p> : null}
          {eventIso && loaded?.event_location ? <p className="tl-dash-muted">{t.locationHint.replace("{place}", loaded.event_location)}</p> : null}

          <p className="tl-dash-muted"><strong>{t.seeds}</strong> · {t.seedsSub}. {run ? "" : t.seedsPending}</p>
          <ul className="tl-kw-chips" aria-label={t.seeds}>
            {run?.seeds.filter((s) => !seeds.includes(s.keyword)).map((s) => <li key={s.keyword} className="tl-kw-chip" title={s.why}>{s.keyword}<small>{s.origin.replaceAll("_", " ")}</small></li>)}
            {seeds.map((s) => (
              <li key={s} className="tl-kw-chip">{s}<small>{t.yourSeed}</small>
                <button type="button" className="tl-kw-btn" aria-label={`${t.remove} ${s}`} onClick={() => setSeeds(seeds.filter((x) => x !== s))}>×</button>
              </li>
            ))}
            <li>
              {draft === null ? <button type="button" className="tl-kw-btn tl-kw-btn-dashed" onClick={() => setDraft("")} disabled={seeds.length >= MAX_SEEDS}>{t.addSeed}</button> : (
                <form className="tl-kw-chips" onSubmit={(e) => { e.preventDefault(); addSeed(); }}>
                  <input className="tl-input" autoFocus aria-label={t.seedInput} value={draft} maxLength={80} onChange={(e) => setDraft(e.target.value)} />
                  <button type="submit" className="tl-kw-btn">{t.add}</button>
                </form>
              )}
            </li>
          </ul>

          <label className="tl-dash-check"><input type="checkbox" checked={fallback} onChange={(e) => setFallback(e.target.checked)} /> {t.fallback}</label>
          <div className="tl-dash-row">
            <Button variant="solid" onClick={runResearch} disabled={busy || !loaded}>{busy ? t.running : t.runButton}</Button>
            {lastRun ? <span className="tl-dash-muted">{t.lastRun} {fmtDate(lastRun)}</span> : null}
          </div>
          {message ? <p className="tl-dash-error" role="alert">{message}</p> : null}
          {ads && ads.status !== "ok" ? <p className="tl-rs-review">{t.noMetrics}</p> : null}
        </section>

        <section className="tl-kw-stats" aria-label={t.tableTitle}>
          <div className="tl-kw-stat"><span className="tl-kw-label">{t.stats.found}</span><strong>{all.length}</strong>{t.stats.foundNote}</div>
          <div className="tl-kw-stat tl-kw-stat-google"><span className="tl-kw-label">{t.stats.google}</span><strong>{google.length}</strong>{t.stats.googleNote}</div>
          <div className="tl-kw-stat tl-kw-stat-generated"><span className="tl-kw-label">{t.stats.suggestions}</span><strong>{all.length - google.length}</strong>{t.stats.suggestionsNote}</div>
          <div className="tl-kw-stat tl-kw-stat-top"><span className="tl-kw-label">{t.stats.top}</span><strong>{top ? volume(top) : "—"}</strong>{top ? top.keyword : t.stats.topNone}</div>
        </section>

        <section className="tl-kw-section" aria-labelledby="kw-table">
          <div className="tl-dash-row">
            <h2 id="kw-table" className="tl-kw-label">{t.tableTitle} <em>{t.tableEm}</em></h2>
            <div className="tl-kw-chips" role="group" aria-label={t.filterLabel}>
              {TABS.map((x) => {
                const count = all.filter(x.test).length;
                return x.id === "trends_rss" && !count ? null : <button key={x.id} type="button" className="tl-kw-btn" aria-pressed={tab === x.id} onClick={() => setTab(x.id)}>{t.tabs[x.id]} {count}</button>;
              })}
            </div>
          </div>
          <div className="tl-dash-filters">
            <label className="tl-dash-field tl-dash-field-grow">{t.search}<input className="tl-input" type="search" value={search} maxLength={100} onChange={(e) => setSearch(e.target.value)} /></label>
            <label className="tl-dash-field">{t.sort}<select className="tl-input" value={sort} onChange={(e) => setSort(e.target.value)}>{t.sorts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
          </div>
          <p className="tl-dash-muted"><span className="tl-kw-badge tl-kw-badge-google">{t.badges.google}</span> {t.legend.google} · <span className="tl-kw-badge tl-kw-badge-generated">{t.badges.generated}</span> {t.legend.generated}</p>

          <div className="tl-dash-scroll" aria-busy={list.loading}>
            <table className="tl-dash-table tl-kw-table">
              <caption className="tl-dash-sr">{t.tableTitle} {t.tableEm}</caption>
              <thead><tr>{Object.values(t.cols).map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
              <tbody>
                {rows.map((k) => {
                  const data = points(k);
                  const peak = Math.max(0, ...data.map((v) => v.searches ?? 0));
                  return (
                    <tr key={k.id} className={detail?.id === k.id ? "tl-dash-selected" : undefined}>
                      <td><input type="radio" name="kw-primary" aria-label={`${t.makePrimary}: ${k.keyword}`} checked={k.selection === "primary"} disabled={k.classification === "question"} onChange={() => { setActive(k.id); choose(k, "primary"); }} /></td>
                      <td><input type="checkbox" aria-label={`${t.useSecondary}: ${k.keyword}`} checked={k.selection === "secondary"} disabled={k.selection === "primary"} onChange={() => choose(k, k.selection === "secondary" ? "none" : "secondary")} /></td>
                      <th scope="row">
                        <button type="button" className="tl-dash-linkbtn" aria-label={`${t.showHistory} ${k.keyword}`} onClick={() => setActive(k.id)}>{k.keyword}</button>{" "}
                        <span className={`tl-kw-badge tl-kw-badge-${kindOf(k)}`}>{t.badges[kindOf(k)]}</span>
                      </th>
                      <td>{k.selection === "primary" ? t.cols.primary : k.selection === "secondary" ? t.cols.secondary : t.types[k.classification]}{k.recommended ? <span title={t.selection.recommended}> ★</span> : null}</td>
                      <td><span className={`tl-kw-badge tl-kw-badge-${k.intent}`}>{t.intents[k.intent]}</span></td>
                      <td>{volume(k)}</td>
                      <td>{k.metrics?.competition ? `${k.metrics.competition.toLowerCase()}${k.metrics.competition_index != null ? ` · ${k.metrics.competition_index}` : ""}` : "—"}</td>
                      <td>
                        {peak > 0 ? (
                          <span className="tl-kw-spark" role="img" aria-label={`${t.history.peak} ${num.format(peak)}`}>
                            {data.map((v) => <span key={`${v.year}-${v.month}`} style={{ height: `${v.searches ? Math.max(8, (v.searches / peak) * 100) : 0}%` }} />)}
                          </span>
                        ) : <span className="tl-dash-muted">{t.noData}</span>}
                      </td>
                      <td>{k.geo} · {k.language}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {list.loading && !all.length ? <p className="tl-dash-muted">{t.loading}</p> : null}
            {list.data && !rows.length ? <p className="tl-dash-muted">{t.empty}</p> : null}
          </div>
          {list.data && list.data.total > all.length && loaded ? <p className="tl-dash-muted">{t.truncated}</p> : null}
          <p className="tl-dash-muted tl-dash-notes">{t.notes}</p>
        </section>

        <div className="tl-kw-bottom">
          {detail ? <History k={detail} /> : <div className="tl-kw-section"><h2 className="tl-kw-label">{t.history.title}</h2><p className="tl-dash-muted">{t.history.pick}</p></div>}
          <aside className="tl-kw-aside" aria-label={t.selection.title} aria-live="polite">
            <h2 className="tl-kw-label">{t.selection.title}</h2>
            <div>
              <p className="tl-dash-muted">{t.selection.primary}</p>
              {primary ? (
                <>
                  <p className="tl-kw-primary">{primary.keyword}</p>
                  <p className="tl-dash-muted">{volume(primary)} · {t.intents[primary.intent]}</p>
                  <button type="button" className="tl-kw-btn" onClick={() => choose(primary, "none")}>{t.selection.clear}</button>
                </>
              ) : <p className="tl-dash-muted">{t.selection.none}{recommended ? ` ${t.selection.recommended}: ${recommended.keyword}` : ""}</p>}
            </div>
            <div>
              <p className="tl-dash-muted">{t.selection.secondary} · {secondary.length}</p>
              <ul className="tl-rs-list">{secondary.map((k) => <li key={k.id}>{k.keyword} <span className="tl-dash-muted">{volume(k)}</span></li>)}</ul>
            </div>
            <p className="tl-dash-muted">{t.selection.saved}</p>
            {reportId ? <Button variant="solid" full href={`/dashboard/seo?research=${reportId}`}>{t.selection.article}</Button> : null}
            <Button variant="outline" full onClick={exportCsv} disabled={exporting || !all.length}>{exporting ? t.selection.exporting : t.selection.export}</Button>
          </aside>
        </div>
    </AdminShell>
  );
}
