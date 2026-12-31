import Link from "next/link";
import { research as t } from "@/content/research";
import { seo as seoCopy } from "@/content/seo";
import type { SourceRef } from "@/lib/research-types";

/** Shared helpers for the news/research screens (local extension). */
export const fmtDate = (iso: string | null | undefined, fallback: string = t.article.unknown) =>
  iso ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)) : fallback;

/** Only ever link to http(s). URLs come from validated fetches, but never trust a scheme in the UI. */
export const safeHref = (url: string | null | undefined) => (url && /^https?:\/\//i.test(url) ? url : undefined);

/** `kind` matters: article retrieval statuses and report statuses share some keys (e.g. "failed") but mean different things. */
export function StatusPill({ status, kind = "fetch" }: { status: string; kind?: "fetch" | "report" | "article" }) {
  const tone = status === "approved" || status === "published" ? "" : status === "pending_review" || status === "draft" ? " tl-rs-pill-note" : status === "ok" || status === "completed" || status === "approved" ? "" : status === "failed" || status === "rejected" || status === "blocked_ssrf" || status === "invalid_url" ? " tl-dash-pill-warn" : status === "running" || status === "queued" ? " tl-dash-pill-live" : " tl-rs-pill-note";
  const label = kind === "article" ? seoCopy.status[status] : kind === "report" ? t.report.statusLabels[status] : t.status[status];
  return <span className={`tl-dash-pill${tone}`}>{label ?? status}</span>;
}

export function Tier({ tier, score }: { tier: string; score?: number }) {
  return <span className={`tl-rs-tier tl-rs-tier-${tier}`} title={t.report.reliabilityNote}>{tier}{score !== undefined ? ` · ${score}` : ""}</span>;
}

/** Traceable citations: publisher, date, verbatim quote, link out, link to our source page. */
export function SourceRefs({ refs }: { refs: SourceRef[] }) {
  return (
    <ul className="tl-rs-refs">
      {refs.map((r, i) => (
        <li key={`${r.article_id}${i}`}>
          <blockquote className="tl-rs-quote">“{r.quote}”</blockquote>
          <span className="tl-dash-muted">
            {safeHref(r.url) ? <a href={safeHref(r.url)} target="_blank" rel="noopener noreferrer">{r.publisher ?? r.url}</a> : (r.publisher ?? r.url)} · {fmtDate(r.published_at)} ·{" "}
            <Link href={`/dashboard/news/article?id=${r.article_id}`}>{t.news.details}</Link>
          </span>
        </li>
      ))}
    </ul>
  );
}

