"use client";
import Link from "next/link";
import { useState } from "react";
import { articles, articleThumb, composer as c, distribution, platforms, type Platform } from "@/content/distribution";

/** Social distribution · Post composer. STEP 1: UI only. Account choice, captions, counts and the preview work locally; nothing is saved or sent, so submit shows a "not wired" notice. */
const dest = Object.keys(c.accounts) as Platform[];
const Badge = ({ k, size }: { k: Platform; size: number }) => <span className="tl-dq-badge" title={platforms[k].name} role="img" aria-label={platforms[k].name} style={{ width: size, height: size, background: platforms[k].color }}>{platforms[k].short}</span>;

export function PostComposer() {
  const [sel, setSel] = useState<Record<string, boolean>>(() => Object.fromEntries(c.defaultDest.map((k) => [k, true])));
  const [caps, setCaps] = useState<Record<string, string>>(c.captions);
  const [tab, setTab] = useState<string>("");
  const [when, setWhen] = useState("queue");
  const [msg, setMsg] = useState("");
  const chosen = dest.filter((k) => sel[k]);
  const key = (chosen.includes(tab as Platform) ? tab : chosen[0] ?? "facebook") as Platform;
  const text = caps[key] ?? "";
  const [limit, rules] = c.limits[key];
  const over = text.length > limit;
  const n = chosen.length;
  const cta = n === 0 ? c.none : `${c.ctaFor[when]}${n} ${n === 1 ? "account" : "accounts"}`;
  const url = `https://your-domain.example/news/${c.articleSlug}?utm_source=${key}&utm_medium=${c.mediumValue}&utm_campaign=${c.campaignValue}`;

  return (
    <>
      <header className="tl-dq-head">
        <div><p className="tl-dq-kicker">{c.kicker}</p><h1 className="tl-dq-title">{c.title} <em>{c.titleEm}</em></h1></div>
        <div className="tl-dq-actions"><span className="tl-dq-sample">{distribution.sampleBadge}</span><Link href="/dashboard/distribution/queue" className="tl-btn">{c.back}</Link></div>
      </header>

      <div className="tl-pc-cols">
        <div className="tl-pc-main">
          <section className="tl-do-block">
            <div className="tl-do-blockhead"><h2>{c.s1}</h2></div>
            <label className="tl-pc-field">{c.articleLabel}<select className="tl-input" defaultValue={articles[0]}>{articles.map((a) => <option key={a}>{a}</option>)}</select></label>
            <div className="tl-pc-article"><span className="tl-dq-thumb" aria-hidden="true" style={{ width: 96, height: 64, background: articleThumb(0) }} /><span className="tl-do-text"><b>{articles[0]}</b><span>{c.articleMeta}</span></span></div>
          </section>

          <section className="tl-do-block">
            <div className="tl-do-blockhead"><h2>{c.s2}</h2></div>
            <div className="tl-pc-chips">{dest.map((k) => <button key={k} type="button" aria-pressed={!!sel[k]} className="tl-pc-chip" onClick={() => setSel((s) => ({ ...s, [k]: !s[k] }))}><Badge k={k} size={26} />{c.accounts[k]}</button>)}</div>
            <p className="tl-da-note">{c.pinterestNote}</p>
          </section>

          <section className="tl-do-block">
            <div className="tl-do-blockhead"><h2>{c.s3}</h2></div>
            <div role="tablist" aria-label="Caption platform" className="tl-pc-tabs">{chosen.map((k) => <button key={k} type="button" role="tab" aria-selected={k === key} onClick={() => setTab(k)}>{platforms[k].name}</button>)}</div>
            {n > 0 && (<>
              <label className="tl-pc-field">Caption for {platforms[key].name}<textarea className="tl-input" rows={5} value={text} onChange={(e) => setCaps((s) => ({ ...s, [key]: e.target.value }))} /></label>
              <div className="tl-pc-row"><span className="tl-pc-count" data-over={over || undefined}>{text.length.toLocaleString("en-US")} / {limit.toLocaleString("en-US")} characters{over ? ` · too long for ${platforms[key].name}` : ""}</span>
                <span className="tl-pc-links"><button type="button" className="tl-dq-link" onClick={() => setCaps(Object.fromEntries(dest.map((k) => [k, text])))}>{c.copyAll}</button><button type="button" className="tl-dq-link" onClick={() => setCaps((s) => ({ ...s, [key]: c.suggest[key] ?? c.suggest.facebook }))}>{c.suggestCap}</button></span></div>
              <ul className="tl-pc-rules">{rules.map((r) => <li key={r}>{r}</li>)}</ul>
            </>)}
            <div className="tl-pc-two">
              <label className="tl-pc-field">{c.hashtags}<input className="tl-input" defaultValue={c.hashtagsValue} /></label>
              <label className="tl-pc-field">{c.cta}<select className="tl-input">{c.ctaOptions.map((o) => <option key={o}>{o}</option>)}</select></label>
            </div>
            <div className="tl-pc-image"><span className="tl-dq-thumb" aria-hidden="true" style={{ width: 96, height: 64, background: articleThumb(0) }} /><span className="tl-do-text" style={{ flex: 1 }}><b>{c.image.title}</b><span>{c.image.note}</span></span><button type="button" className="tl-btn tl-dq-sm" disabled title={c.notBuilt}>{c.image.change}</button></div>
          </section>

          <section className="tl-do-block">
            <div className="tl-do-blockhead"><h2>{c.s4}</h2></div>
            <div className="tl-pc-three">
              <label className="tl-pc-field">{c.source}<input className="tl-input" value={key} readOnly /></label>
              <label className="tl-pc-field">{c.medium}<input className="tl-input" defaultValue={c.mediumValue} /></label>
              <label className="tl-pc-field">{c.campaign}<input className="tl-input" defaultValue={c.campaignValue} /></label>
            </div>
            <p className="tl-pc-url">{url}</p>
          </section>

          <section className="tl-do-block">
            <div className="tl-do-blockhead"><h2>{c.s5}</h2></div>
            <div role="radiogroup" aria-label={c.s5} className="tl-pc-chips">{c.when.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={when === k} className="tl-pc-when" onClick={() => setWhen(k)}>{l}</button>)}</div>
            {when === "later" && (
              <div className="tl-pc-three">
                <label className="tl-pc-field">{c.date}<input type="date" className="tl-input" defaultValue="2026-12-11" /></label>
                <label className="tl-pc-field">{c.time}<input type="time" className="tl-input" defaultValue="18:00" /></label>
                <label className="tl-pc-field">{c.zone}<select className="tl-input">{c.zones.map((z) => <option key={z}>{z}</option>)}</select></label>
              </div>
            )}
            <div className="tl-dq-actions">
              <button type="button" className="tl-btn tl-btn-solid" disabled={n === 0} onClick={() => setMsg(c.msg[when as keyof typeof c.msg])}>{cta}</button>
              <button type="button" className="tl-btn" disabled title={c.notBuilt}>{c.saveDraft}</button>
            </div>
            {msg && <p role="status" className="tl-dq-notice">{msg}</p>}
          </section>
        </div>

        <aside aria-label={c.previewTitle} className="tl-pc-aside">
          <h2 className="tl-pc-h">{c.previewTitle} · {platforms[key].name}</h2>
          <div className="tl-pc-card">
            <div className="tl-pc-who"><span aria-hidden="true">b</span><span><b>{c.accounts[key]}</b><small>Just now · {platforms[key].name}</small></span></div>
            <p className="tl-pc-text">{text}</p>
            <p className="tl-pc-tags">{c.hashtagsValue}</p>
            <div className="tl-pc-link"><span aria-hidden="true" style={{ background: articleThumb(0) }} /><div><small>your-domain.example</small><b>{articles[0]}</b></div></div>
          </div>
          <p className="tl-da-note">{c.previewNote}</p>
          <div className="tl-pc-dup"><b>{c.dup.title}</b><span>{c.dup.text}</span></div>
        </aside>
      </div>
    </>
  );
}
