"use client";
import Link from "next/link";
import { useState } from "react";
import { articleDist as t, articles, distribution, articleThumb, platforms } from "@/content/distribution";

/** Social distribution · Article distribution. STEP 1: UI only. Filters and row selection are local; sending, scheduling, excluding and previewing need the API, so those buttons are disabled (Schedule opens the Post composer). */

export function ArticleDistribution() {
  const [country, setCountry] = useState(t.allCountries);
  const [category, setCategory] = useState(t.allCategories);
  const [status, setStatus] = useState(t.anyStatus);
  const [sel, setSel] = useState<Set<number>>(() => new Set(t.rows.flatMap((r, i) => (r.checked ? [i] : []))));
  const toggle = (i: number) => setSel((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  const rows = t.rows.map((r, i) => ({ r, i })).filter(({ r }) => (country === t.allCountries || r.country === country) && (category === t.allCategories || r.category === category) && (status === t.anyStatus || r.status === status));
  const off = (label: string, cls = "tl-btn tl-dq-sm") => <button type="button" className={cls} disabled title={t.notBuilt}>{label}</button>;

  return (
    <>
      <header className="tl-dq-head">
        <div>
          <p className="tl-dq-kicker">{t.kicker}</p>
          <h1 className="tl-dq-title">{t.title} <em>{t.titleEm}</em></h1>
        </div>
        <div className="tl-dq-actions"><span className="tl-dq-sample">{distribution.sampleBadge}</span><span className="tl-aw-synced">{t.synced}</span>{off(t.syncNow, "tl-btn")}</div>
      </header>

      {sel.size > 0 && (
        <div className="tl-aw-bulk" role="status"><b>{t.selected(sel.size)}</b><span />{off(t.shareNow, "tl-btn tl-btn-solid")}<Link href="/dashboard/distribution/composer" className="tl-btn tl-dq-sm">{t.schedule}</Link>{off(t.exclude)}</div>
      )}

      <div className="tl-dq-filters">
        <label className="tl-dq-select" style={{ marginLeft: 0 }}>{t.country}<select className="tl-input" value={country} onChange={(e) => setCountry(e.target.value)}>{[t.allCountries, ...t.countries].map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="tl-dq-select" style={{ marginLeft: 0 }}>{t.category}<select className="tl-input" value={category} onChange={(e) => setCategory(e.target.value)}>{[t.allCategories, ...t.categories].map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="tl-dq-select" style={{ marginLeft: 0 }}>{t.status}<select className="tl-input" value={status} onChange={(e) => setStatus(e.target.value)}>{[t.anyStatus, ...t.statuses].map((c) => <option key={c}>{c}</option>)}</select></label>
      </div>

      <div className="tl-do-table">
        <table style={{ minWidth: 1180 }}>
          <thead><tr><th scope="col"><span className="tl-sr-only">Select</span></th>{t.cols.map((c) => <th key={c} scope="col">{c}</th>)}<th scope="col"><span className="tl-sr-only">Actions</span></th></tr></thead>
          <tbody>
            {rows.map(({ r, i }) => (
              <tr key={r.article}>
                <td><input type="checkbox" className="tl-aw-check" aria-label={`Select: ${articles[r.article]}`} checked={sel.has(i)} onChange={() => toggle(i)} /></td>
                <td><span className="tl-dq-article"><span className="tl-dq-thumb" aria-hidden="true" style={{ background: articleThumb(r.article), width: 64, height: 48 }} /><span className="tl-do-text"><b>{articles[r.article]}</b><span>your-domain.example/news/…</span></span></span></td>
                <td>{r.country}</td><td>{r.category}</td><td><span style={{ whiteSpace: "nowrap" }}>{r.published}</span></td>
                <td><span className="tl-do-pill" style={{ background: t.tone[r.status] }}>{r.status}</span></td>
                <td>{r.platforms.length ? <span className="tl-do-badges">{r.platforms.map((k) => <span key={k} className="tl-dq-badge" title={platforms[k].name} role="img" aria-label={platforms[k].name} style={{ width: 26, height: 26, background: platforms[k].color }}>{platforms[k].short}</span>)}</span> : <span className="tl-da-note">5 available</span>}</td>
                <td><span className="tl-aw-actions">{off(t.shareNow)}<Link href="/dashboard/distribution/composer" className="tl-btn tl-dq-sm">{t.schedule}</Link><button type="button" className="tl-dq-link" disabled title={t.notBuilt}>{t.preview}</button><button type="button" className="tl-dq-link" disabled title={t.notBuilt}>{t.exclude}</button></span></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={8} className="tl-da-note">{t.empty}</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="tl-da-note">{t.note}</p>
    </>
  );
}
