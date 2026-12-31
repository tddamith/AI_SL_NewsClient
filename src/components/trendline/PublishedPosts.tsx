import Link from "next/link";
import { articles, distribution, articleThumb, platforms, published as p } from "@/content/distribution";

/** Social distribution · Published posts. STEP 1: UI only, sample data from src/content/distribution.ts. The period picker, Export CSV and View post need the API, so they are disabled. */

export function PublishedPosts() {
  return (
    <>
      <header className="tl-dq-head">
        <div><p className="tl-dq-kicker">{p.kicker}</p><h1 className="tl-dq-title">{p.title} <em>{p.titleEm}</em></h1></div>
        <div className="tl-dq-actions">
          <span className="tl-dq-sample">{distribution.sampleBadge}</span>
          <label className="tl-dq-select" style={{ marginLeft: 0 }}>{p.period}<select className="tl-input" disabled title={p.notBuilt}>{p.periods.map((o) => <option key={o}>{o}</option>)}</select></label>
          <button type="button" className="tl-btn" disabled title={p.notBuilt}>{p.exportCsv}</button>
        </div>
      </header>

      <section aria-label="Key numbers" className="tl-do-kpis">
        {p.kpis.map((k) => <div key={k.label} data-tone={k.tone}><span>{k.label}</span><strong>{k.value}</strong><em>{k.note}</em></div>)}
      </section>

      <div className="tl-do-table">
        <table style={{ minWidth: 1120 }}>
          <thead><tr>{p.cols.map((c) => <th key={c} scope="col">{c}</th>)}{p.numCols.map((c) => <th key={c} scope="col" data-num="true">{c}</th>)}<th scope="col"><span className="tl-sr-only">Actions</span></th></tr></thead>
          <tbody>
            {p.rows.map((r) => (
              <tr key={r.article + r.platform + r.at}>
                <td><span className="tl-dq-article"><span className="tl-dq-thumb" aria-hidden="true" style={{ background: articleThumb(r.article), width: 64, height: 48 }} /><span className="tl-do-text"><b>{articles[r.article]}</b><span>your-domain.example/news/…</span></span></span></td>
                <td><span className="tl-do-plat"><span className="tl-dq-badge" title={platforms[r.platform].name} role="img" aria-label={platforms[r.platform].name} style={{ width: 26, height: 26, background: platforms[r.platform].color }}>{platforms[r.platform].short}</span>{platforms[r.platform].name}</span></td>
                <td>{r.account}</td>
                <td><span className="tl-pp-confirm"><span className="tl-do-pill" style={{ background: p.pill }}>{p.status}</span><small>{r.at}</small></span></td>
                <td data-num="true">{r.reach}</td><td data-num="true">{r.engagement}</td><td data-num="true">{r.clicks}</td>
                <td><span className="tl-pp-links"><button type="button" className="tl-dq-link" disabled title={p.notBuilt}>{p.viewPost}</button><Link href="/dashboard/distribution/composer" className="tl-dq-link">{p.duplicate}</Link></span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="tl-da-note">{p.note}</p>
    </>
  );
}
