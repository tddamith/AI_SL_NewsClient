"use client";
import Link from "next/link";
import { useState } from "react";
import { calendar as c, distribution, platforms } from "@/content/distribution";

/** Social distribution · Calendar. STEP 1: UI only. Month/Week switch and drag-to-reschedule work on the local sample posts; Previous/Next/Today are disabled (only December 2026 exists). */
type Post = (typeof c.posts)[number] & { id: number };
const movable = (s: string) => s === "Scheduled" || s === "Awaiting approval";

export function DistributionCalendar() {
  const [mode, setMode] = useState<"month" | "week">("month");
  const [posts, setPosts] = useState<Post[]>(() => c.posts.map((p, id) => ({ ...p, id })));
  const [drag, setDrag] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const move = (day: number) => { if (drag === null) return; setPosts((ps) => ps.map((p) => (p.id === drag && movable(p.status) ? { ...p, day } : p))); setMsg(c.moved); setDrag(null); };

  const Chip = ({ p, label }: { p: Post; label: string }) => (
    <span title={`${platforms[p.platform].name} · ${p.status}`} className="tl-cal-chip" style={{ background: c.tone[p.status], cursor: movable(p.status) ? "grab" : "default" }} draggable={movable(p.status)} onDragStart={() => setDrag(p.id)} onDragEnd={() => setDrag(null)}>
      <span className="tl-dq-badge" role="img" aria-label={platforms[p.platform].name} style={{ width: 16, height: 16, background: platforms[p.platform].color }}>{platforms[p.platform].short}</span>
      <span>{label}</span>
    </span>
  );
  const cells = [...Array(c.lead).fill(0), ...Array.from({ length: c.days }, (_, i) => i + 1), ...Array(c.trail).fill(0)] as number[];
  const weekDays = Array.from({ length: 7 }, (_, i) => c.weekStart + i);

  return (
    <>
      <header className="tl-dq-head">
        <div><p className="tl-dq-kicker">{c.kicker}</p><h1 className="tl-dq-title">{c.title} <em>{c.titleEm}</em></h1></div>
        <div className="tl-dq-actions">
          <span className="tl-dq-sample">{distribution.sampleBadge}</span>
          <div role="tablist" aria-label="Calendar view" className="tl-cal-seg">{(["month", "week"] as const).map((m) => <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}>{m === "month" ? c.month : c.week}</button>)}</div>
          <Link href="/dashboard/distribution/composer" className="tl-btn tl-btn-solid">{c.createPost}</Link>
        </div>
      </header>

      <div className="tl-cal-bar">
        <div className="tl-cal-nav">
          <button type="button" className="tl-btn tl-dq-sm" aria-label={c.prev} disabled title={c.notBuilt}>‹</button>
          <span>{mode === "month" ? c.monthTitle : c.weekTitle}</span>
          <button type="button" className="tl-btn tl-dq-sm" aria-label={c.next} disabled title={c.notBuilt}>›</button>
          <button type="button" className="tl-btn tl-dq-sm" disabled title={c.notBuilt}>{c.today}</button>
        </div>
        <ul className="tl-cal-legend">{c.legend.map((l) => <li key={l}><span aria-hidden="true" style={{ background: c.tone[l] }} />{l}</li>)}</ul>
      </div>

      {mode === "month" ? (
        <div className="tl-cal-month">
          {c.weekdays.map((d) => <span key={d} className="tl-cal-dow">{d}</span>)}
          {cells.map((d, i) => d === 0 ? <div key={i} className="tl-cal-cell" data-blank="true" /> : (
            <div key={i} className="tl-cal-cell" data-today={d === c.todayDay || undefined} onDragOver={(e) => e.preventDefault()} onDrop={() => move(d)}>
              <Link href="/dashboard/distribution/composer" aria-label={`Create a post on December ${d}`}>{d === c.todayDay ? `${d} · ${c.today}` : d}</Link>
              {posts.filter((p) => p.day === d).map((p) => <Chip key={p.id} p={p} label={p.status} />)}
            </div>
          ))}
        </div>
      ) : (
        <div className="tl-cal-week">
          {weekDays.map((d, i) => {
            const day = posts.filter((p) => p.day === d && p.time).sort((a, b) => Date.parse(`1/1/2000 ${a.time}`) - Date.parse(`1/1/2000 ${b.time}`));
            const times = [...new Set(day.map((p) => p.time))];
            return (
              <div key={d} className="tl-cal-col" onDragOver={(e) => e.preventDefault()} onDrop={() => move(d)}>
                <b>{c.weekdays[i]} {d}{d === c.todayDay ? ` · ${c.today}` : ""}</b>
                {times.map((tm) => <div key={tm}><small>{tm}</small>{day.filter((p) => p.time === tm).map((p) => <Chip key={p.id} p={p} label={p.title ?? p.status} />)}</div>)}
              </div>
            );
          })}
        </div>
      )}
      {msg && <p role="status" className="tl-dq-notice">{msg}</p>}
      <p className="tl-da-note">{c.note}</p>
    </>
  );
}
