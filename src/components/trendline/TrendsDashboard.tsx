"use client";

import { useState } from "react";
import { dashboard as t } from "@/content/dashboard";
import type { CollectStatus, CountryRow, History, Stats, Top10, TrendDetail, TrendList } from "@/lib/dashboard-types";
import { Button } from "./Button";
import { FeedHead } from "./FeedHead";
import { Flag } from "./Flag";
import { HistoryChart } from "./HistoryChart";
import { qs, useApi, useDebounced, useTick } from "@/lib/use-api";

/**
 * Local extension (client): the internal trends dashboard. Talks only to `/api/dashboard/*` (server proxy; the API key is never in the browser).
 * Data is fetched after mount, so nothing here renders dates or random values during prerender.
 */
const API = "/api/dashboard/trends";
const num = new Intl.NumberFormat("en");
const when = (iso: string | null | undefined) => (iso ? new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso)) : t.collect.never);

export function TrendsDashboard() {
  const [country, setCountry] = useState("");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("last_seen");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [activeOnly, setActiveOnly] = useState(true);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const q = useDebounced(search.trim(), 300);

  // Status polls every 5 s. A finished run changes `version`, which re-keys every data request below (the proxy drops unknown params).
  const poll = useTick(5000);
  const status = useApi<CollectStatus>(`${API}/collect/status?p=${poll}`);
  const version = status.data?.recent_runs.find((r) => r.status !== "running")?.finished_at ?? "0";
  const running = status.data?.running ?? false;

  const list = useApi<TrendList>(`${API}?${qs({ country, category, q, sort, order, active_only: activeOnly, page, page_size: 20 })}&v=${version}`);
  const top10 = useApi<Top10>(`${API}/worldwide/top10?v=${version}`);
  const stats = useApi<Stats>(`${API}/statistics?v=${version}`);
  const countries = useApi<{ items: CountryRow[] }>(`${API}/countries?v=${version}`);
  const detail = useApi<TrendDetail>(selected ? `${API}/${selected}?v=${version}` : null);
  const history = useApi<History>(selected ? `${API}/history/${selected}?hours=168&v=${version}` : null);

  const reset = () => { setCountry(""); setCategory(""); setSearch(""); setSort("last_seen"); setOrder("desc"); setActiveOnly(true); setPage(1); };
  const filtered = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(1); };

  async function collect() {
    setMessage(null);
    try {
      const r = await fetch(`${API}/collect`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      setMessage(r.status === 202 ? t.collect.started : r.status === 409 ? t.collect.busy : t.collect.failed);
    } catch {
      setMessage(t.collect.failed);
    }
  }

  const countryRows = countries.data?.items ?? [];
  const nameOf = (code: string) => countryRows.find((c) => c.code === code)?.name ?? code;

  return (
    <div className="tl-dash">
      {/* ---- Stats ---- */}
      <section aria-label="Totals" className="tl-dash-stats">
        {([[t.stats.active, stats.data?.active_topics], [t.stats.total, stats.data?.total_topics], [t.stats.snapshots, stats.data?.total_snapshots], [t.stats.countries, countryRows.filter((c) => c.enabled).length || undefined]] as const).map(([label, v]) => (
          <div key={label} className="tl-dash-stat"><span className="tl-dash-stat-num">{v === undefined ? "–" : num.format(v)}</span><span className="tl-dash-stat-label">{label}</span></div>
        ))}
      </section>

      {/* ---- Collection ---- */}
      <section className="tl-dash-block" aria-labelledby="dash-collect">
        <div className="tl-dash-row">
          <div>
            <h2 id="dash-collect" className="tl-dash-h2">{t.collect.title}</h2>
            <p className="tl-dash-muted" role="status" aria-live="polite">
              <span className={running ? "tl-dash-pill tl-dash-pill-live" : "tl-dash-pill"}>{running ? t.collect.running : t.collect.idle}</span>{" "}
              {t.collect.lastRun}: {when(status.data?.recent_runs.find((r) => r.status !== "running")?.finished_at)}
              {status.data?.recent_runs.find((r) => r.status !== "running") ? ` · ${status.data.recent_runs.find((r) => r.status !== "running")!.status}` : ""}
            </p>
          </div>
          <Button variant="solid" onClick={collect} disabled={running}>{running ? t.collect.running : t.collect.button}</Button>
        </div>
        {message ? <p className="tl-dash-muted" role="status">{message}</p> : null}
        {status.error ? <p className="tl-dash-error" role="alert">{t.errors.load} {status.error}</p> : null}
        {status.data ? (
          <div className="tl-dash-scroll">
            <table className="tl-dash-table">
              <caption className="tl-dash-sr">{t.collect.sources}</caption>
              <thead><tr><th scope="col">{t.collect.sources}</th><th scope="col">Status</th><th scope="col">{t.collect.lastRun}</th><th scope="col">{t.collect.items}</th><th scope="col">{t.collect.failures}</th></tr></thead>
              <tbody>
                {status.data.sources.map((s) => (
                  <tr key={s.key}>
                    <th scope="row">{s.name}{!s.enabled ? " (off)" : ""}</th>
                    <td><span className={s.last_status === "ok" ? "tl-dash-pill" : s.last_status ? "tl-dash-pill tl-dash-pill-warn" : "tl-dash-pill"} title={s.last_error ?? undefined}>{s.last_status ?? "–"}</span></td>
                    <td>{when(s.last_run_at)}</td><td>{s.last_items ?? "–"}</td><td>{s.consecutive_failures}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {status.data.recent_logs.some((l) => l.status === "error") ? (
              <details className="tl-dash-details">
                <summary>{t.collect.recentLogs}</summary>
                <ul className="tl-dash-loglist">{status.data.recent_logs.filter((l) => l.status === "error").slice(0, 12).map((l, i) => <li key={i}><strong>{l.source}</strong> · {l.country} · {l.error} ({l.attempts}×)</li>)}</ul>
              </details>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* ---- Top 10 ---- */}
      <section className="tl-dash-block" aria-labelledby="dash-top">
        <FeedHead title={t.top10.title} sub={t.top10.sub} short="10" tone="trend" />
        <p className="tl-dash-muted" id="dash-top">{t.notes.top10}</p>
        {top10.error ? <p className="tl-dash-error" role="alert">{t.errors.load} {top10.error}</p> : null}
        {top10.data && top10.data.items.length === 0 ? <p className="tl-dash-muted">{t.top10.empty}</p> : null}
        <ol className="tl-dash-top">
          {top10.data?.items.map((i) => (
            <li key={i.keyword} className="tl-dash-top-item">
              <span className="tl-dash-rank" aria-hidden="true">{String(i.position).padStart(2, "0")}</span>
              <div className="tl-dash-top-body">
                <button type="button" className="tl-dash-linkbtn" onClick={() => { setSearch(i.keyword); setPage(1); }}>{i.keyword}</button>
                <span className="tl-dash-muted"> · {i.country_count} {i.country_count === 1 ? t.top10.country : t.top10.countries} · {i.related_news_count} {t.top10.news}</span>
                <ul className="tl-dash-chips">
                  {i.countries.map((c) => (
                    <li key={c.topic_id}>
                      <button type="button" className="tl-dash-chip" onClick={() => setSelected(c.topic_id)} aria-label={`${nameOf(c.country)}: ${c.approx_traffic_label ?? "no traffic figure"}. ${t.table.select} ${i.keyword}`}>
                        <Flag code={c.country} size={14} inline />{c.country}{c.approx_traffic_label ? ` ${c.approx_traffic_label}` : ""}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ---- Filters + table + detail ---- */}
      <section className="tl-dash-block" aria-labelledby="dash-list">
        <h2 id="dash-list" className="tl-dash-h2">{t.table.caption}</h2>
        <form className="tl-dash-filters" onSubmit={(e) => e.preventDefault()} role="search">
          <label className="tl-dash-field">{t.filters.country}
            <select className="tl-input" value={country} onChange={(e) => filtered(setCountry)(e.target.value)}>
              <option value="">{t.filters.allCountries}</option>
              {countryRows.filter((c) => c.enabled).map((c) => <option key={c.code} value={c.code}>{c.name} ({c.active_topics})</option>)}
            </select>
          </label>
          <label className="tl-dash-field">{t.filters.category}
            <select className="tl-input" value={category} onChange={(e) => filtered(setCategory)(e.target.value)}>
              <option value="">{t.filters.allCategories}</option>
              {t.categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="tl-dash-field tl-dash-field-grow">{t.filters.search}
            <input className="tl-input" type="search" value={search} placeholder={t.filters.searchPlaceholder} maxLength={100} onChange={(e) => filtered(setSearch)(e.target.value)} />
          </label>
          <label className="tl-dash-field">{t.filters.sort}
            <select className="tl-input" value={sort} onChange={(e) => filtered(setSort)(e.target.value)}>{t.sorts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select>
          </label>
          <label className="tl-dash-field">{t.filters.order}
            <select className="tl-input" value={order} onChange={(e) => filtered(setOrder)(e.target.value as "asc" | "desc")}><option value="desc">↓</option><option value="asc">↑</option></select>
          </label>
          <label className="tl-dash-check"><input type="checkbox" checked={activeOnly} onChange={(e) => filtered(setActiveOnly)(e.target.checked)} /> {t.filters.activeOnly}</label>
          <Button variant="outline" onClick={reset}>{t.filters.reset}</Button>
        </form>

        <div className="tl-article-grid">
          <div>
            {list.error ? <p className="tl-dash-error" role="alert">{t.errors.load} {list.error}</p> : null}
            <div className="tl-dash-scroll" aria-busy={list.loading}>
              <table className="tl-dash-table">
                <caption className="tl-dash-sr">{t.table.caption}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t.table.topic}</th><th scope="col">{t.table.country}</th><th scope="col">{t.table.category}</th><th scope="col">{t.table.traffic}</th>
                    <th scope="col">{t.table.news}</th><th scope="col">{t.table.firstSeen}</th><th scope="col">{t.table.lastSeen}</th><th scope="col">{t.table.growth}</th>
                  </tr>
                </thead>
                <tbody>
                  {list.data?.items.map((i) => (
                    <tr key={i.id} aria-selected={selected === i.id} className={selected === i.id ? "tl-dash-selected" : undefined}>
                      <th scope="row"><button type="button" className="tl-dash-linkbtn" onClick={() => setSelected(i.id)} aria-label={`${t.table.select} ${i.keyword}`}>{i.keyword}</button></th>
                      <td><Flag code={i.country} size={14} inline />{i.country}</td>
                      <td>{i.category ?? "–"}{i.category_source === "inferred" ? <span className="tl-dash-muted"> ({t.table.inferred})</span> : null}</td>
                      <td title={t.notes.traffic}>{i.approx_traffic_label ?? (i.mentions ? `${i.mentions} ${t.table.articles}` : "–")}</td>
                      <td>{i.news_count}</td><td>{when(i.first_seen)}</td><td>{when(i.last_seen)}</td>
                      <td>{i.growth_pct !== null ? `${i.growth_pct > 0 ? "+" : ""}${i.growth_pct}%` : <span className="tl-dash-muted">{i.growth_status === "no_traffic_data" ? t.table.noTraffic : t.table.noGrowth}</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {list.data && list.data.items.length === 0 ? <p className="tl-dash-muted">{t.table.empty}</p> : null}
              {!list.data && list.loading ? <p className="tl-dash-muted">{t.table.loading}</p> : null}
            </div>
            {list.data ? (
              <nav className="tl-dash-pager" aria-label="Pagination">
                <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t.table.prev}</Button>
                <span className="tl-dash-muted">{t.table.page} {list.data.page} {t.table.of} {list.data.pages} · {num.format(list.data.total)} {t.table.results}</span>
                <Button variant="outline" disabled={page >= list.data.pages} onClick={() => setPage((p) => p + 1)}>{t.table.next}</Button>
              </nav>
            ) : null}
            <p className="tl-dash-muted tl-dash-notes">{t.notes.traffic} {t.notes.country} {t.notes.gdelt} {t.notes.category}</p>
          </div>

          <aside className="tl-dash-detail" aria-labelledby="dash-detail" aria-live="polite">
            <h3 id="dash-detail" className="tl-dash-h3">{t.detail.title}</h3>
            {!selected ? <p className="tl-dash-muted">{t.detail.pick}</p> : null}
            {selected && (detail.error || history.error) ? <p className="tl-dash-error" role="alert">{t.errors.load} {detail.error ?? history.error}</p> : null}
            {selected && detail.data ? (
              <>
                <p className="tl-dash-detail-title"><Flag code={detail.data.country} size={16} inline />{detail.data.keyword}</p>
                {history.data ? (
                  <>
                    <HistoryChart points={history.data.points} label={`${t.detail.chart}: ${detail.data.keyword}, ${nameOf(detail.data.country)}`} empty={t.detail.noPoints} />
                    <dl className="tl-dash-facts">
                      <div><dt>{t.detail.observations}</dt><dd>{history.data.observation_count}</dd></div>
                      <div><dt>{t.detail.frequency}</dt><dd>{history.data.metrics.frequency}</dd></div>
                      <div><dt>{t.detail.firstSeen}</dt><dd>{when(history.data.first_seen)}</dd></div>
                      <div><dt>{t.detail.lastSeen}</dt><dd>{when(history.data.last_seen)}</dd></div>
                      <div><dt>{t.detail.growth}</dt><dd>{history.data.metrics.growth_pct !== null ? `${history.data.metrics.growth_pct > 0 ? "+" : ""}${history.data.metrics.growth_pct}%` : t.table.noGrowth}</dd></div>
                    </dl>
                    {history.data.metrics.growth_pct === null ? <p className="tl-dash-muted">{t.detail.needMore.replace("{n}", String(history.data.metrics.min_observations_required))}</p> : null}
                    <p className="tl-dash-muted">{t.notes.growth} {t.detail.window}</p>
                  </>
                ) : null}
                <div className="tl-rs-actions"><Button variant="solid" href={`/dashboard/news?trend=${detail.data.id}`}>{t.detail.research}</Button></div>
                <h4 className="tl-dash-h4">{t.detail.news} ({detail.data.news.length})</h4>
                <ul className="tl-dash-news">
                  {detail.data.news.map((n, i) => <li key={`${n.url}${i}`}>{n.url ? <a href={n.url} target="_blank" rel="noopener noreferrer">{n.title || n.url}</a> : n.title}{n.source ? <span className="tl-dash-muted"> · {n.source}</span> : null}</li>)}
                </ul>
              </>
            ) : null}
          </aside>
        </div>
      </section>
    </div>
  );
}
