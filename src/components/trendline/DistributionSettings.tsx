"use client";
import { useState } from "react";
import { distribution, dsettings as s } from "@/content/distribution";

/** Social distribution · Settings. STEP 1: UI only. The notification switches and the Danger zone dialogs work locally; fields are not saved, and Pause / Clear queue do nothing yet. */
type Ask = typeof s.danger.pause.dialog | null;

export function DistributionSettings() {
  const [on, setOn] = useState<Record<string, boolean>>(() => Object.fromEntries(s.notifications.toggles.map((t) => [t.key, t.on])));
  const [ask, setAsk] = useState<Ask>(null);
  const [msg, setMsg] = useState("");
  const off = (label: string, cls = "tl-btn") => <button type="button" className={cls} disabled title={s.notBuilt}>{label}</button>;

  return (
    <>
      <header className="tl-dq-head">
        <div><p className="tl-dq-kicker">{s.kicker}</p><h1 className="tl-dq-title">{s.title} <em>{s.titleEm}</em></h1></div>
        <div className="tl-dq-actions"><span className="tl-dq-sample">{distribution.sampleBadge}</span>{off(s.save, "tl-btn tl-btn-solid")}</div>
      </header>
      {msg && <p role="status" className="tl-dq-notice">{msg}</p>}

      <div className="tl-st-grid">
        <section className="tl-do-block">
          <div className="tl-do-blockhead"><h2>{s.workspace.title}</h2></div>
          <label className="tl-pc-field">{s.workspace.name}<input className="tl-input" defaultValue={s.workspace.nameValue} /></label>
          <label className="tl-pc-field">{s.workspace.site}<input className="tl-input" defaultValue={s.workspace.siteValue} /></label>
          <label className="tl-pc-field">{s.workspace.zone}<select className="tl-input">{s.workspace.zones.map((z) => <option key={z}>{z}</option>)}</select></label>
          <label className="tl-pc-field">{s.workspace.source}<select className="tl-input"><option>{s.workspace.sourceValue}</option></select></label>
        </section>

        <section className="tl-do-block">
          <div className="tl-do-blockhead"><h2>{s.tracking.title}</h2></div>
          <div className="tl-pc-two">
            <label className="tl-pc-field">{s.tracking.medium}<input className="tl-input" defaultValue={s.tracking.mediumValue} /></label>
            <label className="tl-pc-field">{s.tracking.campaign}<input className="tl-input" defaultValue={s.tracking.campaignValue} /></label>
          </div>
          <p className="tl-pc-url">{s.tracking.preview}</p>
          <p className="tl-da-note">{s.tracking.note}</p>
        </section>

        <section className="tl-do-block">
          <div className="tl-do-blockhead"><h2>{s.notifications.title}</h2></div>
          {s.notifications.toggles.map((t) => (
            <div key={t.key} className="tl-ar-toggle"><span><b>{t.title}</b><small>{t.text}</small></span>
              <button type="button" role="switch" aria-checked={on[t.key]} aria-label={t.title} className="tl-ar-switch" onClick={() => setOn((o) => ({ ...o, [t.key]: !o[t.key] }))}><span /></button></div>
          ))}
          <label className="tl-pc-field">{s.notifications.sendTo}<input type="email" className="tl-input" placeholder={s.notifications.sendToPlaceholder} /></label>
        </section>

        <section className="tl-do-block">
          <div className="tl-do-blockhead"><h2>{s.team.title}</h2></div>
          <div className="tl-do-table">
            <table style={{ minWidth: 300 }}>
              <thead><tr>{s.team.cols.map((c) => <th key={c} scope="col">{c}</th>)}<th scope="col"><span className="tl-sr-only">Actions</span></th></tr></thead>
              <tbody>{s.team.members.map((m) => (
                <tr key={m.name}><td><b>{m.name}</b></td><td><span className="tl-do-pill" style={{ background: s.team.tone[m.role] }}>{m.role}</span></td>
                  <td>{m.role !== "Owner" && <button type="button" className="tl-dq-link" disabled title={s.notBuilt}>{s.team.change}</button>}</td></tr>
              ))}</tbody>
            </table>
          </div>
          <div>{off(s.team.invite)}</div>
          <p className="tl-da-note">{s.team.note}</p>
        </section>

        <section className="tl-do-block">
          <div className="tl-do-blockhead"><h2>{s.defaults.title}</h2></div>
          <div className="tl-pc-two">
            <label className="tl-pc-field">{s.defaults.from}<input type="time" className="tl-input" defaultValue="07:00" /></label>
            <label className="tl-pc-field">{s.defaults.until}<input type="time" className="tl-input" defaultValue="22:00" /></label>
            <label className="tl-pc-field">{s.defaults.max}<input type="number" className="tl-input" defaultValue={24} /></label>
            <label className="tl-pc-field">{s.defaults.fail}<select className="tl-input">{s.defaults.failOptions.map((o) => <option key={o}>{o}</option>)}</select></label>
          </div>
        </section>

        <section className="tl-st-danger">
          <h2>{s.danger.title}</h2>
          {([s.danger.pause, s.danger.clear] as const).map((d, i) => (
            <div key={d.title} className="tl-st-droww" data-first={i === 0 || undefined}>
              <span><b>{d.title}</b><small>{d.text}</small></span>
              <button type="button" className="tl-btn tl-st-dbtn" onClick={() => setAsk(d.dialog)}>{d.cta}</button>
            </div>
          ))}
        </section>
      </div>

      {ask && (
        <div className="tl-ff-scrim" role="alertdialog" aria-modal="true" aria-labelledby="st-t">
          <div className="tl-ff-dialog">
            <h2 id="st-t">{ask.title}</h2><p>{ask.text}</p>
            <div><button type="button" className="tl-btn" onClick={() => setAsk(null)} autoFocus>{s.danger.cancel}</button><button type="button" className="tl-btn tl-ff-danger" onClick={() => { setAsk(null); setMsg(s.danger.done); }}>{ask.cta}</button></div>
          </div>
        </div>
      )}
    </>
  );
}
