"use client";
import Link from "next/link";
import { useState } from "react";
import { articles, distribution, failed as f, platforms } from "@/content/distribution";

/** Social distribution · Failed posts. STEP 1: UI only. Retry, Retry all and Discard change the sample list on this page; nothing is sent or deleted. */
export function FailedPosts() {
  const [retried, setRetried] = useState<string[]>([]);
  const [discarded, setDiscarded] = useState<string[]>([]);
  const [ask, setAsk] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const rows = f.rows.filter((r) => !discarded.includes(r.id));
  const retry = (ids: string[]) => { setRetried((s) => [...new Set([...s, ...ids])]); setMsg(f.retryMsg); };

  return (
    <>
      <header className="tl-dq-head">
        <div><p className="tl-dq-kicker">{f.kicker}</p><h1 className="tl-dq-title">{f.title} <em>{f.titleEm}</em></h1></div>
        <div className="tl-dq-actions"><span className="tl-dq-sample">{distribution.sampleBadge}</span><button type="button" className="tl-btn" onClick={() => retry(rows.map((r) => r.id))} disabled={rows.length === 0}>{f.retryAll}</button></div>
      </header>
      <p className="tl-ff-intro">{f.intro}</p>
      {msg && <p role="status" className="tl-dq-notice">{msg}</p>}

      <ul className="tl-ff-list">
        {rows.map((r) => {
          const isRetry = retried.includes(r.id); const status = isRetry ? "Retrying" : "Failed"; const p = platforms[r.platform];
          return (
            <li key={r.id} className="tl-ff-item">
              <div className="tl-ff-main">
                <div className="tl-ff-meta"><span className="tl-dq-badge" title={p.name} role="img" aria-label={p.name} style={{ width: 28, height: 28, background: p.color }}>{p.short}</span><b>{r.account}</b><span>{f.tried} {r.when}</span><span className="tl-do-pill" style={{ background: f.tone[status] }}>{status}</span></div>
                <h3>{articles[r.article]}</h3>
                <p className="tl-ff-why"><strong>{f.why}</strong> {r.reason}</p>
                <p className="tl-da-note">{f.fix} {r.fix}</p>
              </div>
              <div className="tl-ff-actions">
                <button type="button" className="tl-btn tl-btn-solid" onClick={() => retry([r.id])} disabled={isRetry}>{isRetry ? f.retrying : f.retry}</button>
                <Link href="/dashboard/distribution/composer" className="tl-btn">{f.edit}</Link>
                <button type="button" className="tl-dq-link tl-da-danger" onClick={() => setAsk(r.id)}>{f.discard}</button>
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length === 0 && <div className="tl-ff-empty"><p>{f.empty}</p></div>}

      {ask && (
        <div className="tl-ff-scrim" role="alertdialog" aria-modal="true" aria-labelledby="ff-t">
          <div className="tl-ff-dialog">
            <h2 id="ff-t">{f.confirm.title}</h2><p>{f.confirm.text}</p>
            <div><button type="button" className="tl-btn" onClick={() => setAsk(null)} autoFocus>{f.confirm.cancel}</button><button type="button" className="tl-btn tl-ff-danger" onClick={() => { setDiscarded((s) => [...s, ask]); setAsk(null); }}>{f.confirm.cta}</button></div>
          </div>
        </div>
      )}
    </>
  );
}
