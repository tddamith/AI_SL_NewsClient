import { analytics as a, distribution, articleThumb, platforms } from "@/content/distribution";

/** Social distribution · Analytics. STEP 1: UI only, sample data from src/content/distribution.ts. The date range and Export are disabled. */

function Bars({ values, label }: { values: number[]; label: string }) {
  const max = Math.max(...values);
  return (
    <figure className="tl-an-fig">
      <div role="img" aria-label={label} className="tl-an-bars">
        {values.map((v, i) => <span key={i} title={`${a.days[i]}: ${v.toLocaleString("en-US")}`} style={{ height: Math.round((150 * v) / max), background: v === max ? "#c40a4b" : "#f0a9c1" }} />)}
      </div>
      <div aria-hidden="true" className="tl-an-days">{a.days.map((d) => <span key={d}>{d}</span>)}</div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
const Rows = ({ rows, color }: { rows: { label: React.ReactNode; value: string; pct: number; color: string }[]; color?: string }) => (
  <ul className="tl-an-rows">{rows.map((r, i) => <li key={i}><span>{r.label}</span><span aria-hidden="true" className="tl-an-track"><span style={{ width: `${r.pct}%`, background: r.color || color }} /></span><span data-num="true">{r.value}</span></li>)}</ul>
);

export function DistributionAnalytics() {
  return (
    <>
      <header className="tl-dq-head">
        <div><p className="tl-dq-kicker">{a.kicker}</p><h1 className="tl-dq-title">{a.title} <em>{a.titleEm}</em></h1></div>
        <div className="tl-dq-actions">
          <span className="tl-dq-sample">{distribution.sampleBadge}</span>
          <label className="tl-dq-select" style={{ marginLeft: 0 }}>{a.range}<select className="tl-input" disabled title={a.notBuilt}>{a.ranges.map((o) => <option key={o}>{o}</option>)}</select></label>
          <button type="button" className="tl-btn" disabled title={a.notBuilt}>{a.exportLabel}</button>
        </div>
      </header>

      <section aria-label="Key numbers" className="tl-do-kpis">{a.kpis.map((k) => <div key={k.label} data-tone={k.tone}><span>{k.label}</span><strong>{k.value}</strong><em>{k.note}</em></div>)}</section>

      <div className="tl-an-two">
        {[a.social, a.traffic].map((b) => (
          <section key={b.title} className="tl-do-block">
            <div className="tl-an-head"><h2>{b.title}</h2><span>{b.sub}</span></div>
            <Bars values={b.values} label={b.chart} />
            <Rows color={b.color} rows={b.metrics.map(([label, value, pct]) => ({ label, value, pct, color: b.color }))} />
          </section>
        ))}
      </div>

      <div className="tl-an-cols">
        <section className="tl-do-block">
          <div className="tl-do-blockhead"><h2>{a.topArticles.title}</h2></div>
          <div className="tl-do-table">
            <table style={{ minWidth: 560 }}>
              <thead><tr>{a.topArticles.cols.map((c) => <th key={c} scope="col">{c}</th>)}{a.topArticles.numCols.map((c) => <th key={c} scope="col" data-num="true">{c}</th>)}</tr></thead>
              <tbody>{a.topArticles.rows.map((r) => (
                <tr key={r.title}>
                  <td><span className="tl-dq-article"><span className="tl-dq-thumb" aria-hidden="true" style={{ background: articleThumb(r.article), width: 64, height: 48 }} /><span className="tl-do-text"><b>{r.title}</b><span>{r.meta}</span></span></span></td>
                  <td data-num="true">{r.posts}</td><td data-num="true">{r.clicks}</td><td data-num="true">{r.sessions}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
        <div className="tl-do-stack">
          <section className="tl-do-block">
            <div className="tl-do-blockhead"><h2>{a.platformsTitle}</h2></div>
            <Rows rows={a.platformRows.map(([k, value, pct]) => ({ label: <span className="tl-do-plat"><span className="tl-dq-badge" title={platforms[k].name} role="img" aria-label={platforms[k].name} style={{ width: 20, height: 20, background: platforms[k].color }}>{platforms[k].short}</span>{platforms[k].name}</span>, value, pct, color: platforms[k].color }))} />
          </section>
          <section className="tl-do-block">
            <div className="tl-do-blockhead"><h2>{a.countriesTitle}</h2></div>
            <Rows color="#c40a4b" rows={a.countryRows.map(([label, value, pct]) => ({ label, value, pct, color: "#c40a4b" }))} />
          </section>
        </div>
      </div>
    </>
  );
}
