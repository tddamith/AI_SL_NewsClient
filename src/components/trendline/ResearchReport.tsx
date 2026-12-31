"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { research as t } from "@/content/research";
import type { Entity, Report } from "@/lib/research-types";
import { errorText, useApi } from "@/lib/use-api";
import { Button } from "./Button";
import { Flag } from "./Flag";
import { SourceRefs, StatusPill, Tier, fmtDate, safeHref } from "./research-ui";

const API = "/api/dashboard";
const ENTITY_GROUPS = [["people", t.report.people], ["organizations", t.report.organizations], ["locations", t.report.locations], ["events", t.report.events]] as const;

function Entities({ items }: { items: Entity[] }) {
  return items.length ? <ul className="tl-dash-chips">{items.map((e) => <li key={e.name}><span className="tl-dash-chip tl-rs-entity">{e.name}</span></li>)}</ul> : <p className="tl-dash-muted">{t.report.none}</p>;
}

/** Local extension (client): the consolidated research report with traceable source references. Polls while the run is in progress. */
export function ResearchReport() {
  const id = useSearchParams().get("id");
  const valid = id && /^[a-f0-9]{24}$/.test(id) ? id : null;
  const [tick, setTick] = useState(0);
  const { data: r, error, loading } = useApi<Report>(valid ? `${API}/research/${valid}?t=${tick}` : null);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);
  const active = r?.status === "queued" || r?.status === "running";

  // Poll only while the run is in progress. The interval is keyed on `active`, so it stops by itself when the run ends
  // and Retry just bumps `tick` for an immediate refetch (the backend answers `queued` right away, which re-arms polling).
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setTick((n) => n + 1), 3000);
    return () => clearInterval(id);
  }, [active]);

  async function retry() {
    if (!valid) return;
    setRetrying(true); setRetryError(null);
    const res = await fetch(`${API}/research/${valid}/retry`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    setRetrying(false);
    if (res.ok) setTick((n) => n + 1); else setRetryError(await errorText(res));
  }

  if (!valid) return <p className="tl-dash-muted">{t.report.missing}</p>;
  if (error && !r) return <p className="tl-dash-error" role="alert">{t.errors.load} {error}</p>;
  if (!r) return <p className="tl-dash-muted">{loading ? "…" : t.report.missing}</p>;

  const loc = r.event_location_detail;
  const used = r.sources.filter((s) => s.used_for_analysis);
  const canRetry = r.status === "failed" || r.status === "partial";

  return (
    <div className="tl-dash">
      {/* ---- header / status ---- */}
      <section className="tl-dash-block" aria-labelledby="rp-head" aria-live="polite">
        <div className="tl-dash-row">
          <div>
            <h2 id="rp-head" className="tl-dash-h2">{r.event ?? r.topic}</h2>
            <p className="tl-dash-muted">
              <StatusPill status={r.status} kind="report" /> {t.report.topic}: <strong>{r.topic}</strong> · {t.report.trendCountry}: <Flag code={r.trend_country} size={14} inline />{r.trend_country}
              {r.category ? ` · ${t.report.category}: ${r.category}` : ""} · {t.report.attempt} {r.attempt}
            </p>
          </div>
          {canRetry ? <Button variant="solid" onClick={retry} disabled={retrying}>{retrying ? t.report.retrying : t.report.retry}</Button> : null}
          {r.status === "completed" ? <Button variant="outline" href={`/dashboard/keywords?research=${r.id}`}>{t.report.keywordResearch}</Button> : null}
        </div>
        {active ? <p className="tl-dash-muted" role="status">{r.status === "queued" ? t.report.queued : t.report.running}</p> : null}
        {retryError ? <p className="tl-dash-error" role="alert">{retryError}</p> : null}
        {r.error ? <p className="tl-dash-error" role="alert">{r.error}</p> : null}
        {r.warnings.length ? (<div><h3 className="tl-dash-h4">{t.report.warningsTitle}</h3><ul className="tl-rs-list">{r.warnings.map((w) => <li key={w}>{w}</li>)}</ul></div>) : null}
      </section>

      {r.requires_review ? (
        <section className="tl-rs-review" aria-labelledby="rp-review" role="note">
          <h3 id="rp-review" className="tl-dash-h3">{r.review?.status === "approved" ? t.report.reviewApproved : r.review?.status === "rejected" ? t.report.reviewRejected : t.report.reviewTitle}</h3>
          {r.review?.status === "pending" || !r.review ? <p>{t.report.reviewPending}</p> : <p className="tl-dash-muted">{r.review.by ? `${r.review.by} · ` : ""}{fmtDate(r.review.at)}{r.review.note ? ` · ${r.review.note}` : ""}</p>}
          <ul className="tl-rs-list">{r.review_reasons.map((x) => <li key={x}>{t.report.reasons[x] ?? x}</li>)}</ul>
        </section>
      ) : null}

      {/* ---- event location ---- */}
      <section className="tl-dash-block" aria-labelledby="rp-loc">
        <h3 id="rp-loc" className="tl-dash-h3">{t.report.eventLocation}</h3>
        <p className="tl-rs-location">{loc.status === "grounded" ? r.event_location : loc.status === "unverified" ? t.report.locationUnverified : t.report.locationUnknown}</p>
        {loc.status === "grounded" && loc.evidence.length ? <><h4 className="tl-dash-h4">{t.report.evidence}</h4><SourceRefs refs={loc.evidence} /></> : null}
        <p className="tl-dash-muted">{t.report.locationNote}</p>
      </section>

      {/* ---- summary ---- */}
      <section className="tl-dash-block" aria-labelledby="rp-sum">
        <h3 id="rp-sum" className="tl-dash-h3">{t.report.summary}</h3>
        {r.summary ? (<><p className="tl-rs-summary">{r.summary}</p><p className="tl-dash-muted">{t.report.aiLabel}{r.model ? ` (${r.model})` : ""}</p></>) : <p className="tl-dash-muted">{t.report.noSummary}</p>}
        <p className="tl-dash-muted"><strong>{t.report.disclaimerTitle}:</strong> {r.disclaimer}</p>
      </section>

      {/* ---- verified facts ---- */}
      <section className="tl-dash-block" aria-labelledby="rp-ver">
        <h3 id="rp-ver" className="tl-dash-h3">{t.report.verified} ({r.verified_facts.length})</h3>
        <p className="tl-dash-muted">{t.report.verifiedHelp}</p>
        {r.verified_facts.length === 0 && r.status !== "queued" && r.status !== "running" ? <p className="tl-dash-muted">{t.report.noVerified}</p> : null}
        <ol className="tl-rs-facts">
          {r.verified_facts.map((f) => (
            <li key={f.statement}><p className="tl-rs-fact">{f.statement}</p><p className="tl-dash-muted">{f.independent_sources} {t.report.independent}</p><SourceRefs refs={f.sources} /></li>
          ))}
        </ol>
        {r.single_source_facts.length ? (
          <>
            <h4 className="tl-dash-h4">{t.report.single} ({r.single_source_facts.length})</h4>
            <p className="tl-dash-muted">{t.report.singleHelp}</p>
            <ol className="tl-rs-facts">{r.single_source_facts.map((f) => <li key={f.statement}><p className="tl-rs-fact">{f.statement}</p><SourceRefs refs={f.sources} /></li>)}</ol>
          </>
        ) : null}
        {r.dropped_ungrounded.facts > 0 ? <p className="tl-dash-muted">{t.report.dropped.replace("{n}", String(r.dropped_ungrounded.facts))}</p> : null}
      </section>

      {/* ---- conflicts ---- */}
      <section className="tl-dash-block" aria-labelledby="rp-con">
        <h3 id="rp-con" className="tl-dash-h3">{t.report.conflicts} ({r.conflicting_facts.length})</h3>
        <p className="tl-dash-muted">{t.report.conflictsHelp}</p>
        {r.conflicting_facts.length === 0 ? <p className="tl-dash-muted">{t.report.noConflicts}</p> : null}
        {r.conflicting_facts.map((c) => (
          <div key={c.topic} className="tl-rs-conflict">
            <h4 className="tl-dash-h4">{c.topic}</h4>
            <div className="tl-rs-positions">
              {c.positions.map((p, i) => <div key={i} className="tl-rs-card"><p className="tl-rs-fact">{p.statement}</p><SourceRefs refs={p.sources} /></div>)}
            </div>
          </div>
        ))}
      </section>

      {/* ---- entities ---- */}
      <section className="tl-dash-block" aria-labelledby="rp-ent">
        <h3 id="rp-ent" className="tl-dash-h3">{t.report.entities}</h3>
        <div className="tl-rs-entities">
          {ENTITY_GROUPS.map(([key, label]) => <div key={key}><h4 className="tl-dash-h4">{label}</h4><Entities items={r.entities[key]} /></div>)}
        </div>
      </section>

      {/* ---- related articles ---- */}
      <section className="tl-dash-block" aria-labelledby="rp-rel">
        <h3 id="rp-rel" className="tl-dash-h3">{t.report.related} ({r.sources.length})</h3>
        <p className="tl-dash-muted">{r.sources_count} {t.report.sources} · {r.independent_sources_count} {t.report.independent} · {r.syndicated_copies} {t.report.copies}. {t.report.relatedHelp}</p>
        <div className="tl-dash-scroll">
          <table className="tl-dash-table">
            <caption className="tl-dash-sr">{t.report.related}</caption>
            <thead><tr><th scope="col">{t.report.cols.article}</th><th scope="col">{t.report.cols.published}</th><th scope="col">{t.report.cols.reliability}</th><th scope="col">{t.report.cols.role}</th></tr></thead>
            <tbody>
              {[...used, ...r.sources.filter((s) => !s.used_for_analysis)].map((s) => (
                <tr key={s.article_id}>
                  <th scope="row">
                    <Link href={`/dashboard/news/article?id=${s.article_id}`}>{s.title ?? s.url}</Link><br />
                    <span className="tl-dash-muted">{s.publisher ?? s.domain}{safeHref(s.url) ? <> · <a href={safeHref(s.url)} target="_blank" rel="noopener noreferrer">{t.report.open}</a></> : null}</span>
                  </th>
                  <td>{fmtDate(s.published_at)}</td>
                  <td><Tier tier={s.reliability.tier} score={s.reliability.score} /></td>
                  <td>{s.used_for_analysis ? <><span className="tl-dash-pill">{t.report.used}</span> <span className="tl-dash-muted">{s.source_id}</span></> : <><span className="tl-dash-pill tl-rs-pill-note">{t.report.excluded}</span> <span className="tl-dash-muted">{s.excluded_reason}</span></>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="tl-dash-muted">{t.report.reliabilityNote}</p>
      </section>

      {/* ---- process ---- */}
      <section className="tl-dash-block">
        <details className="tl-dash-details">
          <summary>{t.report.steps}</summary>
          <ul className="tl-dash-loglist">{r.steps.map((s) => <li key={s.step + s.at}><strong>{s.step}</strong> · {s.status} · {s.detail}</li>)}</ul>
          <p className="tl-dash-muted">{fmtDate(r.created_at)} → {fmtDate(r.finished_at, "…")}</p>
        </details>
      </section>
    </div>
  );
}
