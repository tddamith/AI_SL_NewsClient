"use client";

import { useState, useTransition } from "react";
import { connectAccount, disconnectAccount, reconnectAccount, setWorkspace, syncAccount } from "@/app/dashboard/distribution/accounts/actions";
import { site } from "@/config/site";
import { accounts as a, platforms, type Platform } from "@/content/distribution";
import type { Account, AccountsData, ConnectResult } from "@/lib/distribution";

/**
 * Social distribution · Connected accounts, live from GET /api/v1/distribution/accounts. Every button is a server action
 * (./actions.ts) that returns the refreshed list. Connect / Reconnect send the browser to the platform's own sign-in page;
 * it comes back through /dashboard/distribution/accounts/callback, which reports the result as `notice`.
 */
const when = new Intl.DateTimeFormat("en-US", { timeZone: site.timeZone, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const day = new Intl.DateTimeFormat("en-US", { timeZone: site.timeZone, month: "short", day: "numeric" });
const Badge = ({ k, size }: { k: Platform; size: number }) => <span className="tl-dq-badge" title={platforms[k].name} role="img" aria-label={platforms[k].name} style={{ width: size, height: size, background: platforms[k].color }}>{platforms[k].short}</span>;
const statusLabel = (x: Account) => (x.status === "expiring" ? a.status.expiring(x.expires_in_days) : a.status[x.status]);

type Msg = { text: string; error?: boolean } | null;

export function ConnectedAccounts({ initial, notice }: { initial: AccountsData; notice: Msg }) {
  const [data, setData] = useState(initial);
  const [msg, setMsg] = useState<Msg>(notice);
  const [busy, setBusy] = useState("");
  const [editing, setEditing] = useState<{ id: string; value: string } | null>(null);
  const [ask, setAsk] = useState<Account | null>(null);
  const [, startTransition] = useTransition();

  const go = (key: string, work: () => Promise<void>) => { setBusy(key); startTransition(async () => { await work(); setBusy(""); }); };
  const failed = (detail: string) => setMsg({ text: a.msg.failed(detail), error: true });
  const toPlatform = (r: ConnectResult, platform: Platform) => {
    if (r.status === "ok" && r.authorize_url) { setMsg({ text: a.msg.redirecting(platforms[platform].name) }); window.location.assign(r.authorize_url); return; }
    if (r.status === "ok") { setMsg({ text: a.msg.connected(platforms[platform].name) }); return; }
    setMsg({ text: a.msg.notConfigured(r.detail ?? null), error: true });
  };

  const connect = (k: Platform) => go(`add-${k}`, async () => { const r = await connectAccount(k, "Worldwide"); if (!r.ok) return failed(r.detail); setData(r.data); toPlatform(r.result, k); });
  const reconnect = (x: Account) => go(x.id, async () => { const r = await reconnectAccount(x.id); if (!r.ok) return failed(r.detail); setData(r.data); toPlatform(r.result, x.platform); });
  const sync = (x: Account) => go(x.id, async () => {
    const r = await syncAccount(x.id);
    if (!r.ok) return failed(r.detail);
    setData(r.data);
    const res = r.result.result;
    setMsg(res === "ok" ? { text: a.msg.synced(x.name) } : res === "reconnect_needed" ? { text: a.msg.syncRevoked(x.name), error: true } : { text: a.msg.syncPlatform(x.name, r.result.account.last_error), error: true });
  });
  const saveWorkspace = (x: Account, value: string) => go(x.id, async () => {
    const r = await setWorkspace(x.id, value);
    if (!r.ok) return failed(r.detail);
    setData(r.data); setEditing(null); setMsg({ text: a.msg.workspace(x.name, r.result.workspace) });
  });
  const disconnect = (x: Account) => go(x.id, async () => {
    setAsk(null);
    const r = await disconnectAccount(x.id);
    if (!r.ok) return failed(r.detail);
    setData(r.data); setMsg({ text: a.msg.disconnected(x.name, r.result.revoked_at_platform) });
  });

  const attention = data.accounts.filter((x) => x.status !== "connected");
  const anyConfigured = data.platforms.some((p) => p.configured);

  return (
    <>
      <header className="tl-dq-head">
        <div>
          <p className="tl-dq-kicker">{a.kicker}</p>
          <h1 className="tl-dq-title">{a.title} <em>{a.titleEm}</em></h1>
        </div>
        <div className="tl-dq-actions"><a href="#connect-h" className="tl-btn tl-btn-solid">{a.connect}</a></div>
      </header>

      {msg ? <p className={msg.error ? "tl-dq-notice tl-dq-notice-error" : "tl-dq-notice"} role={msg.error ? "alert" : "status"}>{msg.text}</p> : null}
      {attention.length ? (
        <div role="status" className="tl-do-alert"><b>{a.alert.label}</b><span>{attention.map((x) => a.alert.item(x.name, platforms[x.platform].name, x.status, x.expires_in_days)).join(", and ")}.</span></div>
      ) : null}

      {data.accounts.length === 0 ? <p className="tl-dq-empty">{a.empty}</p> : (
        <div className="tl-da-grid">
          {data.accounts.map((x) => {
            const warn = x.status === "expiring" ? a.warnExpiring(x.access_until ? day.format(new Date(x.access_until)) : "soon") : x.status === "reconnect_needed" ? (x.last_error ?? a.warnRevoked) : null;
            const isBusy = busy === x.id, isEditing = editing?.id === x.id;
            return (
              <article key={x.id} className="tl-da-card" data-warn={warn ? "true" : undefined} aria-busy={isBusy}>
                <div className="tl-da-top">
                  <div className="tl-da-who">
                    <span className="tl-da-avatar"><span aria-hidden="true">{x.name.replace(/^[@u/]+/, "").charAt(0).toLowerCase() || "b"}</span><span className="tl-da-plat"><Badge k={x.platform} size={22} /></span></span>
                    <div><b>{x.name}</b><span>{x.kind}</span></div>
                  </div>
                  <span className="tl-do-pill" style={{ background: a.tone[x.status] }}>{statusLabel(x)}</span>
                </div>
                <dl className="tl-da-meta">
                  <div><dt>{a.lastSync}</dt><dd>{x.last_sync_at ? <time dateTime={x.last_sync_at}>{when.format(new Date(x.last_sync_at))}</time> : a.never}</dd></div>
                  <div>
                    <dt>{a.workspace}</dt>
                    <dd>
                      {isEditing ? (
                        <form className="tl-da-ws" onSubmit={(e) => { e.preventDefault(); saveWorkspace(x, editing.value); }}>
                          <label className="tl-sr-only" htmlFor={`ws-${x.id}`}>{a.workspace}</label>
                          <input id={`ws-${x.id}`} className="tl-input" list="ws-options" value={editing.value} maxLength={60} required autoFocus aria-describedby="ws-hint"
                            onChange={(e) => setEditing({ id: x.id, value: e.target.value })} />
                          <button type="submit" className="tl-btn tl-dq-sm" disabled={isBusy}>{a.save}</button>
                          <button type="button" className="tl-dq-link" onClick={() => setEditing(null)}>{a.cancel}</button>
                        </form>
                      ) : (
                        <>{x.workspace || "Worldwide"} <button type="button" className="tl-dq-link" onClick={() => setEditing({ id: x.id, value: x.workspace })}>{a.change}</button></>
                      )}
                    </dd>
                  </div>
                </dl>
                {isEditing ? <p id="ws-hint" className="tl-da-note">{a.workspaceHint}</p> : null}
                {warn ? <p className="tl-da-warn">{warn}</p> : null}
                <div className="tl-da-foot">
                  {x.status === "connected"
                    ? <button type="button" className="tl-btn tl-dq-sm" disabled={isBusy} onClick={() => sync(x)}>{isBusy ? a.working : a.syncNow}</button>
                    : <button type="button" className="tl-btn tl-btn-solid" disabled={isBusy} onClick={() => reconnect(x)}>{isBusy ? a.working : a.reconnect}</button>}
                  <button type="button" className="tl-dq-link tl-da-danger" disabled={isBusy} onClick={() => setAsk(x)}>{a.disconnect}</button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <datalist id="ws-options">{a.workspaceSuggestions.map((w) => <option key={w} value={w} />)}</datalist>

      <section className="tl-do-block" aria-labelledby="connect-h">
        <div className="tl-do-blockhead"><h2 id="connect-h">{a.addTitle}</h2></div>
        {anyConfigured ? null : <p className="tl-dq-notice tl-dq-notice-warn">{a.notConfigured}</p>}
        <div className="tl-da-add">
          {data.platforms.map((p) => (
            <button key={p.platform} type="button" disabled={!p.configured || busy === `add-${p.platform}`} title={p.configured ? undefined : a.platformOff(p.name)} onClick={() => connect(p.platform)}>
              <Badge k={p.platform} size={30} /><span>{busy === `add-${p.platform}` ? a.working : p.kind}</span>
            </button>
          ))}
        </div>
        <p className="tl-da-note">{a.addNote}</p>
      </section>

      {ask ? (
        <div className="tl-ff-scrim" role="alertdialog" aria-modal="true" aria-labelledby="da-t" aria-describedby="da-d" onKeyDown={(e) => { if (e.key === "Escape") setAsk(null); }}>
          <div className="tl-ff-dialog">
            <h2 id="da-t">{a.confirm.title(ask.name)}</h2><p id="da-d">{a.confirm.text}</p>
            <div><button type="button" className="tl-btn" onClick={() => setAsk(null)} autoFocus>{a.confirm.cancel}</button><button type="button" className="tl-btn tl-ff-danger" onClick={() => disconnect(ask)}>{a.confirm.cta}</button></div>
          </div>
        </div>
      ) : null}
    </>
  );
}
