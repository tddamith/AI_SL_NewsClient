"use client";

import { useRef, useState, useTransition, type MouseEvent } from "react";
import { publishNow, rebuildQueue, setCountry, setPaused, skipItem, type QueueResult, type RowResult } from "@/app/dashboard/distribution/queue/actions";
import { distribution as t, platforms } from "@/content/distribution";
import type { QueueData } from "@/lib/distribution";
import { failure, postUrl, rowCta } from "@/lib/queue-cta";
import { Media } from "./Media";

/**
 * Publishing queue (Autopilot), live from GET /api/v1/distribution/queue. The page loads the first copy on the server; every action
 * (pause, country on/off, skip, build) is a server action that returns the refreshed queue, which replaces the local copy.
 */
// Times are shown in USA Eastern and Sri Lanka time (t.timeZones). Sri Lanka is UTC+5:30, so its hours fall on :30.
const zones = t.timeZones.map((z) => ({ ...z, fmt: new Intl.DateTimeFormat("en-US", { timeZone: z.zone, hour: "numeric", minute: "2-digit" }) }));
const at = (iso: string, i: number) => zones[i].fmt.format(new Date(iso));
/** "2:20 PM ET · 12:50 AM SL" */
const both = (iso: string) => zones.map((z, i) => `${at(iso, i)} ${z.short}`).join(" · ");
const span = (from: string, to: string) => zones.map((z, i) => `${t.hourTag(at(from, i), at(to, i))} ${z.short}`).join(" · ");

export function PublishingQueue({ initial }: { initial: QueueData }) {
  const [data, setData] = useState(initial);
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState("");
  const [, startTransition] = useTransition();

  // One idempotency key per Retry click: kept until that request succeeds, so a repeat of it can never post twice.
  const keys = useRef<Record<string, string>>({});
  const keyFor = (id: string) => (keys.current[id] ??= crypto.randomUUID());
  /** Row buttons: never let the click reach the row (rows may open the editor). */
  const stop = (e: MouseEvent) => e.stopPropagation();

  const runRow = (id: string, action: () => Promise<RowResult>, done: (r: Extract<RowResult, { ok: true }>) => { text: string; error?: boolean }) => {
    setBusy(id);
    startTransition(async () => {
      const r = await action();
      if (r.ok) { setData(r.data); setMsg(done(r)); delete keys.current[id]; } else setMsg({ text: t.msg.failed(r.detail), error: true });
      setBusy("");
    });
  };
  const retry = (id: string) => {
    runRow(id, () => publishNow(id, keyFor(id)), (r) => {
      if (r.repeat) return { text: t.ctaMsg.repeat };
      const row = r.data.hours.flatMap((h) => h.items).find((x) => x.id === id);
      return row?.state === "failed" ? { text: t.ctaMsg.postFailed, error: true } : { text: t.ctaMsg.posted };
    });
  };

  const run = (key: string, action: () => Promise<QueueResult>, ok: (d: QueueData) => string) => {
    setBusy(key);
    startTransition(async () => {
      const r = await action();
      if (r.ok) { setData(r.data); setMsg({ text: ok(r.data) }); } else setMsg({ text: t.msg.failed(r.detail), error: true });
      setBusy("");
    });
  };

  const { autopilot: ap, rules } = data;
  const hours = data.hours.map((h, i) => ({ ...h, label: t.hourLabels[i] ?? t.hourLabels[2], tag: [span(h.start, h.end), i === 0 ? null : i === 1 ? t.mayChange(both(ap.next_rebuild_at)) : t.mayChangeLater].filter(Boolean).join(" · ") }))
    .filter((h) => h.items.length);
  // A country that is on still needs someone to post it: its own accounts, or Worldwide accounts while Worldwide is on.
  const ww = data.countries.find((c) => c.code === "WW");
  const wwPosts = !!ww && ww.on && ww.accounts.length > 0;
  const unreachable = ap.preview ? [] : data.countries.filter((c) => c.code !== "WW" && c.on && c.accounts.length === 0 && !wwPosts);
  const queued = (d: QueueData) => d.hours.reduce((n, h) => n + h.items.filter((x) => !x.locked).length, 0);

  return (
    <>
      <header className="tl-dq-head">
        <div>
          <p className="tl-dq-kicker">{t.kicker}</p>
          <h1 className="tl-dq-title">{t.title} <em>{t.titleEm}</em></h1>
        </div>
      </header>

      <section className="tl-dq-bar-status" aria-label={t.statusLabel}>
        <span className="tl-dq-dot" data-paused={ap.paused} aria-hidden="true" />
        <span className="tl-dq-state"><strong>{ap.paused ? t.statusPaused : t.statusOn}</strong><span>{ap.paused ? t.subPaused : t.subOn(ap.published_today, ap.failed_today)}</span></span>
        <span className="tl-dq-next">{t.nextUpdate} <strong><time dateTime={ap.next_rebuild_at}>{at(ap.next_rebuild_at, 0)} {zones[0].short}</time></strong> · <time dateTime={ap.next_rebuild_at}>{at(ap.next_rebuild_at, 1)} {zones[1].short}</time></span>
        <button type="button" className="tl-dq-pause" data-paused={ap.paused} disabled={busy === "pause"} aria-busy={busy === "pause"}
          onClick={() => run("pause", () => setPaused(!ap.paused), (d) => (d.autopilot.paused ? t.msg.paused : t.msg.resumed))}>
          {busy === "pause" ? t.working : ap.paused ? t.resume : t.pause}
        </button>
      </section>

      {ap.preview ? <p className="tl-dq-notice tl-dq-notice-warn" role="status">{t.previewNotice} <a href="/dashboard/distribution/accounts">{t.connectAccount}</a></p> : null}
      {ap.site_url_set ? null : <p className="tl-dq-notice tl-dq-notice-warn" role="status">{t.siteUrlMissing}</p>}
      {ap.scheduler_running === false ? <p className="tl-dq-notice tl-dq-notice-error" role="alert">{t.schedulerStopped}</p> : null}

      <div role="group" aria-labelledby="dq-ctry" className="tl-dq-countries">
        <span id="dq-ctry" className="tl-dq-strong">{t.postFrom}</span>
        {data.countries.map((c) => (
          <button key={c.code} type="button" className="tl-dq-chip" aria-pressed={c.on} disabled={busy === `c-${c.code}`} aria-busy={busy === `c-${c.code}`}
            title={c.code === "WW" ? t.worldwideChipTitle(c.accounts.map((a) => a.name), c.on) : t.countryMeta(c.name, c.on, c.accounts.map((a) => a.name), c.trending)}
            onClick={() => run(`c-${c.code}`, () => setCountry(c.code, !c.on), () => (c.on ? t.msg.off(c.name) : t.msg.on(c.name)))}>
            <span className="tl-dq-check" aria-hidden="true">{c.on ? "✓" : ""}</span>{c.name}
          </button>
        ))}
      </div>

      {unreachable.length ? (
        <div role="alert" className="tl-do-alert">
          <span>{t.unreachable(unreachable.map((c) => c.name), ww?.on ? [] : (ww?.accounts ?? []).map((a) => a.name))}</span>
          {ww && !ww.on && ww.accounts.length ? <button type="button" className="tl-btn tl-btn-solid" disabled={busy === "c-WW"} onClick={() => run("c-WW", () => setCountry("WW", true), () => t.msg.on(ww.name))}>{busy === "c-WW" ? t.working : t.turnOnWorldwide}</button> : null}
          <a href="/dashboard/distribution/accounts" className="tl-btn">{t.setWorkspace}</a>
        </div>
      ) : null}
      {msg ? <p className={msg.error ? "tl-dq-notice tl-dq-notice-error" : "tl-dq-notice"} role={msg.error ? "alert" : "status"}>{msg.text}</p> : null}
      {ap.paused ? <p className="tl-dq-notice tl-dq-notice-warn" role="status">{t.pausedNotice}</p> : null}

      <p className="tl-dq-zones">{t.timesIn} {zones.map((z) => `${z.label} (${z.short})`).join(" and ")}</p>
      <div className="tl-dq-hours">
        {hours.map((h) => (
          <section key={h.start} className="tl-dq-hour" aria-label={`${h.label}, ${h.tag}`}>
            <h2>{h.label} <span>{h.tag}</span></h2>
            <ol className="tl-dq-rows">
              {h.items.map((q) => (
                <li key={q.id} className="tl-dq-row">
                  <time className="tl-dq-time" dateTime={q.sends[0]?.at ?? q.slot_at} title={zones.map((z, i) => `${z.label}: ${at(q.sends[0]?.at ?? q.slot_at, i)}`).join("\n")}>
                    {zones.map((z, i) => <span key={z.zone}>{at(q.sends[0]?.at ?? q.slot_at, i)} <small>{z.short}</small></span>)}
                  </time>
                  <span className="tl-dq-thumb tl-dq-img"><Media src={q.article.image_url ?? undefined} ratio="4 / 3" /></span>
                  <span className="tl-dq-what">
                    <a className="tl-dq-headline" href={`/news/${q.article.slug}`}>{q.article.headline}</a>
                    <span className="tl-dq-meta">
                      <span className="tl-dq-keyword">{q.keyword}</span>{q.article.source === "headline" ? <span className="tl-dq-source" title={t.trendingStoryTitle}>{t.trendingStory}</span> : null}{q.country_name}{q.traffic_label ? ` · ${q.traffic_label} ${t.searches}` : ""}
                      {q.not_sent.length ? <span title={q.not_sent.map((n) => `${n.account_name}: ${n.reason}`).join("\n")}> · {t.notSent(q.not_sent.length)}</span> : null}
                    </span>
                  </span>
                  <span className="tl-dq-sends">
                    {q.preview ? <span className="tl-dq-preview" title={t.previewRowTitle}>{t.previewRow}</span> : null}
                    {q.sends.map((s) => {
                      const p = platforms[s.platform];
                      const label = `${p.name} · ${s.account_name} · ${both(s.at)} · ${t.sendStatus[s.status]}${s.error ? ` · ${s.error}` : ""}`;
                      const badge = <span className="tl-dq-badge" data-status={s.status} title={label} aria-label={label} role="img" style={{ width: 26, height: 26, background: p.color }}>{p.short}</span>;
                      return s.post_url ? <a key={s.id} href={s.post_url} target="_blank" rel="noopener noreferrer">{badge}</a> : <span key={s.id}>{badge}</span>;
                    })}
                  </span>
                  <span className="tl-dq-end">
                    {(() => {
                      const cta = rowCta(q), isBusy = busy === q.id;
                      return (
                        <>
                          <span className="tl-dq-pill" data-state={q.state}>{t.state[q.state]}</span>
                          <span className="tl-dq-cta" onClick={stop}>
                            {cta === "view" ? (
                              <a className="tl-dq-link tl-dq-view" href={postUrl(q) ?? "#"} target="_blank" rel="noopener noreferrer" aria-label={t.cta.viewLabel(q.article.headline)} onClick={stop}>{t.cta.view}</a>
                            ) : cta === "retry" ? (
                              <button type="button" className="tl-dq-cta-btn" disabled={isBusy} aria-busy={isBusy} title={failure(q) ?? undefined} aria-label={t.cta.retryLabel(q.article.headline)}
                                onClick={(e) => { stop(e); retry(q.id); }}>{isBusy ? t.cta.retrying : t.cta.retry}</button>
                            ) : cta === "going" ? (
                              <span className="tl-dq-skip tl-dq-locked" title={t.locked}>{t.locked}</span>
                            ) : null}
                          </span>
                          {q.locked ? null : (
                            <button type="button" className="tl-dq-link tl-dq-skip" disabled={isBusy} aria-busy={isBusy}
                              onClick={(e) => { stop(e); run(q.id, () => skipItem(q.id), () => t.msg.skipped(q.keyword)); }}>{t.skip}</button>
                          )}
                        </>
                      );
                    })()}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ))}
        {hours.length === 0 ? (
          <div className="tl-dq-empty">
            <p>{ap.last_run_at ? t.empty : t.emptyNeverBuilt}</p>
            <button type="button" className="tl-btn" disabled={busy === "build"} aria-busy={busy === "build"} onClick={() => run("build", rebuildQueue, (d) => t.msg.rebuilt(queued(d)))}>{busy === "build" ? t.working : t.buildNow}</button>
          </div>
        ) : null}
      </div>

      <p className="tl-dq-foot">{rules.source === "trending" ? t.sourceTrending(rules.top_n, data.countries.filter((c) => c.on && c.code !== "WW").map((c) => c.name)) : t.sourceKeywords} {t.footnote(rules.per_hour, rules.gap_minutes)} {data.skipped_total ? <button type="button" className="tl-dq-link" aria-expanded={more} onClick={() => setMore((v) => !v)}>{more ? t.hideSkipped : t.seeSkipped(data.skipped_total)}</button> : null}</p>
      {more ? <ul className="tl-dq-skipped">{data.skipped.map((k) => <li key={k.keyword_id}><strong>{k.keyword}</strong><span>{k.reason}</span></li>)}</ul> : null}
    </>
  );
}
