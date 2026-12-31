"use client";
import { Fragment, useState, useTransition, type ReactNode } from "react";
import { savePace } from "@/app/dashboard/distribution/rules/actions";
import { distribution, platforms, rules as r, type Platform } from "@/content/distribution";
import type { QueueData } from "@/lib/distribution";

/**
 * Social distribution · Automation rules. The posting pace (minimum gap between posts, posts per hour) is LIVE: read from and saved
 * to the queue rules API. The rest is still UI only: the four publishing switches and the platform chips work locally; saving rules,
 * testing, adding steps and creating rules need the API, so they are disabled.
 */
const Badge = ({ k, size }: { k: Platform; size: number }) => <span className="tl-dq-badge" title={platforms[k].name} role="img" aria-label={platforms[k].name} style={{ width: size, height: size, background: platforms[k].color }}>{platforms[k].short}</span>;

/** Renders a step: `<b>x</b>` for emphasis and `{facebook}` for a platform badge (copy lives in the content file, never user input). */
function Step({ text }: { text: string }): ReactNode {
  return <>{text.split(/(<b>.*?<\/b>|\{\w+\})/g).map((part, i) => {
    const b = part.match(/^<b>(.*)<\/b>$/); if (b) return <strong key={i}>{b[1]}</strong>;
    const p = part.match(/^\{(\w+)\}$/); if (p) return <Badge key={i} k={p[1] as Platform} size={18} />;
    return <Fragment key={i}>{part}</Fragment>;
  })}</>;
}

type Pace = QueueData["rules"];

/** Minimum gap + posts per hour, saved to the API. Posts per hour is capped so a whole hour's posts fit inside that hour. */
function PostingPace({ initial, today: todayAtLoad }: { initial: Pace; today: number }) {
  const [saved, setSaved] = useState(initial);
  const [gap, setGap] = useState(initial.gap_minutes);
  const [perHour, setPerHour] = useState(initial.per_hour);
  const [maxPerDay, setMaxPerDay] = useState(initial.max_per_day ?? 0);
  const [today, setToday] = useState(todayAtLoad);
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [pending, startTransition] = useTransition();
  const max = Math.max(1, Math.min(12, Math.floor(60 / gap)));
  const gaps: number[] = [...r.gapOptions];
  if (!gaps.includes(saved.gap_minutes)) gaps.push(saved.gap_minutes);   // a value set elsewhere still shows
  const days: number[] = [...r.maxPerDayOptions];
  if (!days.includes(saved.max_per_day ?? 0)) days.push(saved.max_per_day);   // a value set elsewhere still shows
  const dirty = gap !== saved.gap_minutes || perHour !== saved.per_hour || maxPerDay !== (saved.max_per_day ?? 0);

  const save = () => startTransition(async () => {
    const res = await savePace(gap, perHour, maxPerDay);
    if (res.ok) { setSaved(res.rules); setToday(res.today); setMsg({ text: r.paceSaved }); } else setMsg({ text: distribution.msg.failed(res.detail), error: true });
  });

  return (
    <div className="tl-ar-pace">
      <label className="tl-pc-field">{r.gap} <span className="tl-do-live">{r.paceLive}</span>
        <select className="tl-input" value={gap} disabled={pending} onChange={(e) => { const g = Number(e.target.value); setGap(g); setPerHour((p) => Math.min(p, Math.max(1, Math.floor(60 / g)))); setMsg(null); }}>
          {gaps.sort((a, b) => a - b).map((g) => <option key={g} value={g}>{r.gapLabel(g)}</option>)}
        </select>
      </label>
      <label className="tl-pc-field">{r.perHour}
        <select className="tl-input" value={perHour} disabled={pending} onChange={(e) => { setPerHour(Number(e.target.value)); setMsg(null); }}>
          {Array.from({ length: max }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{r.perHourLabel(n)}</option>)}
        </select>
      </label>
      <label className="tl-pc-field">{r.maxPerDay}
        <select className="tl-input" value={maxPerDay} disabled={pending} aria-describedby="max-day-note" onChange={(e) => { setMaxPerDay(Number(e.target.value)); setMsg(null); }}>
          {days.sort((a, b) => a - b).map((n) => <option key={n} value={n}>{r.maxPerDayLabel(n)}</option>)}
        </select>
      </label>
      <p id="max-day-note" className="tl-ar-pace-sum">{r.paceSummary(perHour, gap)} {r.maxPerDayNote(today, maxPerDay)}</p>
      <div className="tl-dq-actions">
        <button type="button" className="tl-btn tl-btn-solid" disabled={!dirty || pending} aria-busy={pending} onClick={save}>{pending ? r.paceSaving : r.paceSave}</button>
      </div>
      {msg ? <p className={msg.error ? "tl-dq-notice tl-dq-notice-error" : "tl-dq-notice"} role={msg.error ? "alert" : "status"}>{msg.text}</p> : null}
    </div>
  );
}

export function AutomationRules({ pace, today = 0 }: { pace: Pace | null; today?: number }) {
  const [on, setOn] = useState<Record<string, boolean>>(() => Object.fromEntries(r.toggles.map((t) => [t.key, t.on])));
  const [plats, setPlats] = useState<Platform[]>(r.platformsOn);
  const off = (label: string, cls = "tl-btn") => <button type="button" className={cls} disabled title={r.notBuilt}>{label}</button>;

  return (
    <>
      <header className="tl-dq-head">
        <div><p className="tl-dq-kicker">{r.kicker}</p><h1 className="tl-dq-title">{r.title} <em>{r.titleEm}</em></h1></div>
        <div className="tl-dq-actions"><span className="tl-dq-sample">{distribution.sampleBadge}</span>{off(r.newRule, "tl-btn tl-btn-solid")}</div>
      </header>

      <div className="tl-ar-cols">
        <section className="tl-do-block">
          <div className="tl-do-blockhead"><h2>{r.listTitle}</h2></div>
          <ul className="tl-ar-list">{r.list.map((x, i) => (
            <li key={x.name} data-current={i === 0 || undefined}>
              <span><b>{x.name}</b><span className="tl-do-pill" style={{ background: r.tone[x.status] }}>{x.status}</span></span>
              <small>{x.note}</small>
            </li>
          ))}</ul>
        </section>

        <div className="tl-ar-main">
          <section className="tl-do-block">
            <label className="tl-pc-field">{r.ruleName}<input className="tl-input" defaultValue={r.list[0].name} /></label>
            <div className="tl-ar-flow">
              {r.flow.map((f, i) => (
                <Fragment key={f.label}>
                  {i > 0 && <span aria-hidden="true" className="tl-ar-arrow">→</span>}
                  <div className="tl-ar-step" style={{ borderTopColor: f.color }}>
                    <h3>{f.label}</h3>
                    <ul>{f.items.map((it) => <li key={it}><Step text={it} /></li>)}</ul>
                    <button type="button" className="tl-dq-link" disabled title={r.notBuilt}>{r.add}</button>
                  </div>
                </Fragment>
              ))}
            </div>
            <p className="tl-ar-plain"><strong>{r.plainLead}</strong> {r.plain}</p>
          </section>

          <div className="tl-an-two">
            <section className="tl-do-block">
              <div className="tl-do-blockhead"><h2>{r.limitsTitle}</h2></div>
              {pace ? <PostingPace initial={pace} today={today} /> : <p className="tl-dq-notice tl-dq-notice-warn" role="status">{r.paceUnavailable}</p>}
              <div className="tl-pc-two">
                <label className="tl-pc-field">{r.from}<input type="time" className="tl-input" defaultValue="07:00" /></label>
                <label className="tl-pc-field">{r.until}<input type="time" className="tl-input" defaultValue="22:00" /></label>
              </div>
              <div className="tl-pc-field">{r.platforms}
                <div className="tl-pc-chips">{r.platformsAll.map((k) => <button key={k} type="button" className="tl-pc-chip" aria-pressed={plats.includes(k)} onClick={() => setPlats((s) => s.includes(k) ? s.filter((x) => x !== k) : [...s, k])}><Badge k={k} size={26} />{platforms[k].name}</button>)}</div>
              </div>
              <label className="tl-pc-field">{r.never}<input className="tl-input" defaultValue={r.neverValue} /></label>
              <label className="tl-pc-field">{r.country}<select className="tl-input">{r.countries.map((c) => <option key={c}>{c}</option>)}</select></label>
            </section>

            <section className="tl-do-block">
              <div className="tl-do-blockhead"><h2>{r.controlTitle}</h2></div>
              {r.toggles.map((t) => (
                <div key={t.key} className="tl-ar-toggle"><span><b>{t.title}</b><small>{t.text}</small></span>
                  <button type="button" role="switch" aria-checked={on[t.key]} aria-label={t.title} className="tl-ar-switch" onClick={() => setOn((s) => ({ ...s, [t.key]: !s[t.key] }))}><span /></button></div>
              ))}
              {on.auto && on.approve && <p role="status" className="tl-ar-conflict">{r.conflict}</p>}
              <div className="tl-dq-actions">{off(r.save, "tl-btn tl-btn-solid")}{off(r.test)}</div>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
