"use client";

import { useRef, useState, useTransition } from "react";
import { createPost, dontPost, postLater, publishPost, savePost, saveSettings, type CreatorResult } from "@/app/dashboard/distribution/create/actions";
import { POST_CARD_DESIGN, creator as t, distribution as q, platforms } from "@/content/distribution";
import type { CreatorData, CreatorItem } from "@/lib/distribution";
import { Media } from "./Media";
import { PostCreatorSettings } from "./PostCreatorSettings";

/**
 * Post creation (Gemini): the queue's posts as a timeline, and an editor for the selected one (caption per platform, the
 * post image, tone, later / don't post). Every action is a server action that returns the refreshed page.
 */
const zones = q.timeZones.map((z) => ({ ...z, fmt: new Intl.DateTimeFormat("en-US", { timeZone: z.zone, hour: "numeric", minute: "2-digit" }) }));
const both = (iso: string) => zones.map((z) => `${z.fmt.format(new Date(iso))} ${z.short}`).join(" · ");
const timeOf = (i: CreatorItem) => i.sends[0]?.at ?? i.slot_at;
const badge = (p: keyof typeof platforms) => <span key={p} className="tl-dq-badge" title={platforms[p].name} aria-label={platforms[p].name} role="img" style={{ width: 22, height: 22, background: platforms[p].color }}>{platforms[p].short}</span>;

export function PostCreator({ initial, select }: { initial: CreatorData; select?: string }) {
  const [data, setData] = useState(initial);
  const items = data.hours.flatMap((h) => h.items);
  const [selected, setSelected] = useState<string | null>((select && items.some((i) => i.id === select) ? select : items[0]?.id) ?? null);
  const [tab, setTab] = useState("");
  // unsaved typing, keyed so switching posts or tabs never mixes drafts
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ text: string; error?: boolean; settings?: boolean } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [, startTransition] = useTransition();
  // One idempotency key per post: kept until the request succeeds, so a repeat of it can never publish twice.
  const keys = useRef<Record<string, string>>({});

  const item = items.find((i) => i.id === selected) ?? null;
  const post = item ? item.posts.find((p) => p.platform === tab) ?? item.posts[0] : undefined;
  const made = item?.creation;
  const editable = !!item && item.state !== "posted" && item.state !== "posting";
  const captionKey = item && post ? `${item.article.id}:${post.platform}` : "";
  const headlineKey = item ? `${item.article.id}:headline` : "";
  const caption = drafts[captionKey] ?? post?.caption ?? post?.text ?? "";
  const headline = drafts[headlineKey] ?? made?.headline ?? item?.article.headline.slice(0, 70) ?? "";

  const run = (key: string, action: () => Promise<CreatorResult>, ok: string | ((d: CreatorData) => string), clear: string[] = []) => {
    setBusy(key);
    startTransition(async () => {
      const r = await action();
      if (r.ok) {
        setData(r.data);
        setDrafts((d) => Object.fromEntries(Object.entries(d).filter(([k]) => !clear.some((c) => k.startsWith(c)))));
        setMsg({ text: typeof ok === "function" ? ok(r.data) : ok, settings: key === "settings" });
      } else setMsg({ text: q.msg.failed(r.detail), error: true, settings: key === "settings" });
      setBusy("");
    });
  };
  const [confirmRun, setConfirmRun] = useState(false);
  const setAuto = (auto: boolean) => {
    setConfirmRun(false);
    run("settings", () => saveSettings({ ...data.settings, auto }), (d) => (d.settings.auto ? t.autoControl.started : d.autopilot.paused ? t.autoControl.stoppedAll : t.autoControl.stopped));
  };
  const create = (tone?: string) => item && run("create", () => createPost(item.id, tone), t.msg.created, [`${item.article.id}:`]);
  const save = () => {
    if (!item || !post) return;
    const edit = {
      ...(drafts[captionKey] !== undefined ? { captions: { [post.platform]: drafts[captionKey] } } : {}),
      ...(drafts[headlineKey] !== undefined ? { headline: drafts[headlineKey] } : {}),
    };
    run("save", () => savePost(item.id, edit), t.msg.saved, [captionKey, headlineKey]);
  };
  const dirty = drafts[captionKey] !== undefined || drafts[headlineKey] !== undefined;
  const publish = () => {
    if (!item) return;
    const id = item.id;
    setConfirm(false);
    run("publish", () => publishPost(id, (keys.current[id] ??= crypto.randomUUID())), (d) => {
      delete keys.current[id];
      return d.hours.flatMap((h) => h.items).find((i) => i.id === id)?.state === "failed" ? t.msg.postFailed : t.msg.posted;
    });
  };

  return (
    <>
      <header className="tl-dq-head">
        <div>
          <p className="tl-dq-kicker">{t.kicker}</p>
          <h1 className="tl-dq-title">{t.title} <em>{t.titleEm}</em></h1>
        </div>
        <span className="tl-pg-status" data-on={data.gemini.configured}>{data.settings.auto ? t.statusAuto : data.gemini.configured ? t.statusManual : t.statusOff}</span>
        {data.settings.auto ? (
          <button type="button" className="tl-btn tl-btn-solid" disabled={busy === "settings"} onClick={() => setAuto(false)}>{busy === "settings" ? t.autoControl.working : t.autoControl.stop}</button>
        ) : (
          <button type="button" className="tl-btn tl-btn-solid" disabled={!data.gemini.configured || confirmRun || busy === "settings"} onClick={() => setConfirmRun(true)}>{busy === "settings" ? t.autoControl.working : t.autoControl.run}</button>
        )}
        <button type="button" className="tl-btn tl-pg-secondary" aria-expanded={settingsOpen} onClick={() => setSettingsOpen((v) => !v)}>{t.settings.open}</button>
      </header>
      {confirmRun && !data.settings.auto ? (
        <div className="tl-dq-notice tl-dq-notice-warn tl-pg-confirm" role="alertdialog" aria-label={t.autoControl.run}>
          <span>{t.autoControl.confirm}</span>
          <button type="button" className="tl-btn tl-btn-solid" onClick={() => setAuto(true)}>{t.autoControl.confirmYes}</button>
          <button type="button" className="tl-btn tl-pg-secondary" onClick={() => setConfirmRun(false)}>{t.cancel}</button>
        </div>
      ) : null}
      {settingsOpen ? (
        <PostCreatorSettings key={JSON.stringify(data.settings)} saved={data.settings} gemini={data.gemini.configured} busy={busy === "settings"}
          onSave={(next) => run("settings", () => saveSettings(next), t.settings.saved)} />
      ) : null}
      {msg?.settings ? <p className={msg.error ? "tl-dq-notice tl-dq-notice-error" : "tl-dq-notice"} role={msg.error ? "alert" : "status"}>{msg.text}</p> : null}
      {data.gemini.configured ? null : <p className="tl-dq-notice tl-dq-notice-warn" role="status">{t.noKey}</p>}
      {data.autopilot.paused ? <p className="tl-dq-notice tl-dq-notice-warn" role="status">{data.settings.auto ? t.autoControl.held : t.paused} <a href="/dashboard/distribution/queue">{t.toQueue}</a></p> : null}
      {data.autopilot.preview ? <p className="tl-dq-notice tl-dq-notice-warn" role="status">{q.previewNotice} <a href="/dashboard/distribution/accounts">{q.connectAccount}</a></p> : null}

      <div className="tl-pg">
        <section className="tl-pg-list" aria-label={t.listLabel}>
          <p className="tl-dash-muted">{data.settings.auto ? t.introAuto : t.intro}</p>
          {items.length === 0 ? <div className="tl-dq-empty"><p>{t.empty}</p><a className="tl-btn" href="/dashboard/distribution/queue">{t.toQueue}</a></div> : null}
          {data.hours.map((h, n) => h.items.length ? (
            <div key={h.start}>
              <h2 className="tl-pg-hour">{q.hourLabels[n] ?? q.hourLabels[2]}</h2>
              <ol className="tl-pg-items">
                {h.items.map((i) => (
                  <li key={i.id}>
                    <button type="button" className="tl-pg-card" aria-pressed={i.id === item?.id} onClick={() => { setSelected(i.id); setTab(""); setMsg(null); setConfirm(false); }}>
                      <span className="tl-pg-thumb"><Media src={i.article.image_url ?? undefined} ratio="1 / 1" /></span>
                      <span className="tl-pg-what">
                        <span className="tl-pg-when">{both(timeOf(i))} <span className="tl-dq-pill" data-state={i.state}>{i.creation?.generated_at || i.state !== "waiting" ? q.state[i.state] : t.notWritten}</span></span>
                        <span className="tl-dq-headline">{i.article.headline}</span>
                        <span className="tl-pg-caption">{i.posts[0]?.text}</span>
                      </span>
                      <span className="tl-dq-sends">{[...new Set(i.sends.map((s) => s.platform))].map(badge)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          ) : null)}
        </section>

        <aside className="tl-pg-edit" aria-label={t.editLabel}>
          {!item || !post ? (
            <div className="tl-pg-none"><b>{t.pick}</b><span className="tl-dash-muted">{t.pickText}</span></div>
          ) : (
            <>
              <div className="tl-pg-top">
                <span><span className="tl-pg-when">{both(timeOf(item))} · {q.state[item.state]}{item.moved ? ` · ${t.moved}` : ""}</span><strong>{item.article.headline}</strong></span>
                <button type="button" className="tl-pg-close" aria-label={t.close} onClick={() => setSelected(null)}>×</button>
              </div>

              <div className="tl-pg-image">
                {data.settings.format === "link" ? (
                  <><Media src={item.article.image_url ?? undefined} ratio="1 / 1" label={t.noPhoto} /><p className="tl-dash-muted">{t.linkFormat}</p></>
                ) : made?.version ? (
                  // eslint-disable-next-line @next/next/no-img-element -- the exact JPEG that gets posted
                  <img src={`/post-image/${item.article.id}?v=${made.version}&t=${data.settings.template ?? "classic"}&d=${POST_CARD_DESIGN}`} alt={t.imageAlt(made.headline ?? item.article.headline)} width={1080} height={1080} />
                ) : (
                  <><Media src={item.article.image_url ?? undefined} ratio="1 / 1" label={t.noPhoto} /><p className="tl-dash-muted">{t.noCard}</p></>
                )}
              </div>

              <div role="tablist" aria-label={t.platformLabel} className="tl-pg-tabs">
                {item.posts.map((p) => <button key={p.platform} type="button" role="tab" aria-selected={p.platform === post.platform} onClick={() => setTab(p.platform)}>{p.name}</button>)}
              </div>
              <textarea className="tl-pg-text" rows={6} aria-label={t.captionLabel(post.name)} value={caption} readOnly={!editable} maxLength={post.limit}
                onChange={(e) => setDrafts((d) => ({ ...d, [captionKey]: e.target.value }))} />
              <p className="tl-pg-hint">{t.count(caption.length, post.limit)} · {post.caption || drafts[captionKey] !== undefined ? (made?.edited.includes(post.platform) || drafts[captionKey] !== undefined ? t.byYou : t.byGemini) : t.byDefault}</p>

              <div className="tl-pg-actions">
                <button type="button" className="tl-btn tl-btn-solid" disabled={!editable || !dirty || !!busy} aria-busy={busy === "save"} onClick={save}>{busy === "save" ? q.working : t.save}</button>
                <button type="button" className="tl-btn tl-pg-secondary" disabled={!editable || !data.gemini.configured || !!busy} aria-busy={busy === "create"} onClick={() => create()}>{busy === "create" ? t.creating : made?.generated_at ? t.newVersion : t.create}</button>
              </div>
              {confirm ? (
                <div className="tl-pg-actions" role="group" aria-label={t.confirm}>
                  <span>{t.confirm} {item.targets.join(", ")}</span>
                  <button type="button" className="tl-btn tl-btn-solid" disabled={!!busy} onClick={publish}>{t.confirmYes}</button>
                  <button type="button" className="tl-btn tl-pg-secondary" onClick={() => setConfirm(false)}>{t.cancel}</button>
                </div>
              ) : (
                <button type="button" className="tl-btn tl-pg-secondary" disabled={!editable || item.locked || dirty || !item.targets.length || !!busy} aria-busy={busy === "publish"} onClick={() => setConfirm(true)}>{busy === "publish" ? t.posting : t.postNow}</button>
              )}
              {msg && !msg.settings ? <p className={msg.error ? "tl-dq-notice tl-dq-notice-error" : "tl-dq-notice"} role={msg.error ? "alert" : "status"}>{msg.text}</p> : null}
              {made?.error && !msg ? <p className="tl-dq-notice tl-dq-notice-error" role="alert">{made.error}</p> : null}

              <button type="button" className="tl-pg-more" aria-expanded={more} onClick={() => setMore((v) => !v)}>{t.more}<span aria-hidden="true">{more ? "▴" : "▾"}</span></button>
              {more ? (
                <div className="tl-pg-options">
                  <div role="radiogroup" aria-label={t.styleLabel} className="tl-pg-chips"><b>{t.styleLabel}</b>
                    {t.styles.map(([key, label]) => <button key={key} type="button" role="radio" className="tl-pg-chip" aria-checked={(made?.style ?? "photo") === key} disabled={!editable || !!busy} onClick={() => run("style", () => savePost(item.id, { style: key }), t.msg.style)}>{label}</button>)}
                  </div>
                  <div role="radiogroup" aria-label={t.toneLabel} className="tl-pg-chips"><b>{t.toneLabel}</b>
                    {t.tones.map(([key, label]) => <button key={key} type="button" role="radio" className="tl-pg-chip" aria-checked={(made?.tone ?? "calm") === key} disabled={!editable || !data.gemini.configured || !!busy} onClick={() => create(key)}>{label}</button>)}
                  </div>
                  <label className="tl-pg-field">{t.headlineLabel}<input value={headline} maxLength={70} readOnly={!editable} onChange={(e) => setDrafts((d) => ({ ...d, [headlineKey]: e.target.value }))} /></label>
                  <div className="tl-pg-actions">
                    <button type="button" className="tl-btn tl-pg-secondary" disabled={!editable || item.locked || !!busy} onClick={() => run("later", () => postLater(item.id), t.msg.later)}>{t.later}</button>
                    <button type="button" className="tl-btn tl-pg-danger" disabled={!editable || item.locked || !!busy} onClick={() => run("skip", () => dontPost(item.id), t.msg.skipped(item.keyword))}>{t.dontPost}</button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </aside>
      </div>
      <p className="tl-dq-foot">{t.footnote}</p>
    </>
  );
}
