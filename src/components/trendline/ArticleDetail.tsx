"use client";

import { useSearchParams } from "next/navigation";
import { research as t } from "@/content/research";
import type { Article } from "@/lib/research-types";
import { useApi } from "@/lib/use-api";
import { StatusPill, Tier, fmtDate, safeHref } from "./research-ui";

/** Local extension (client): one article's source details. Read-only; shows only stored metadata and the short excerpt. */
export function ArticleDetail() {
  const id = useSearchParams().get("id");
  const { data: a, error, loading } = useApi<Article>(id && /^[a-f0-9]{24}$/.test(id) ? `/api/dashboard/news/${id}` : null);
  if (!id) return <p className="tl-dash-muted">{t.article.missing}</p>;
  if (error) return <p className="tl-dash-error" role="alert">{t.errors.load} {error}</p>;
  if (!a) return <p className="tl-dash-muted">{loading ? "…" : t.article.missing}</p>;
  const href = safeHref(a.final_url ?? a.url);
  return (
    <div className="tl-dash">
      <section className="tl-dash-block" aria-labelledby="art-title">
        <p><StatusPill status={a.fetch_status} /> <span className="tl-dash-muted">{t.statusHelp[a.fetch_status] ?? ""}</span></p>
        <h2 id="art-title" className="tl-dash-h2">{a.title ?? t.article.unknown}</h2>
        {a.metadata_source === "trend_feed" ? <p className="tl-dash-muted">{t.article.feedMeta}</p> : null}
        {href ? <p><a href={href} target="_blank" rel="noopener noreferrer">{t.article.open}</a></p> : null}
        <dl className="tl-dash-facts tl-rs-facts-wide">
          <div><dt>{t.article.publisher}</dt><dd>{a.publisher ?? t.article.unknown}</dd></div>
          <div><dt>{t.article.authors}</dt><dd>{a.authors.length ? a.authors.join(", ") : t.article.unknown}</dd></div>
          <div><dt>{t.article.published}</dt><dd>{fmtDate(a.published_at)}</dd></div>
          <div><dt>{t.article.language}</dt><dd>{a.language ?? t.article.unknown}</dd></div>
          <div><dt>{t.article.domain}</dt><dd>{a.domain}</dd></div>
          <div><dt>{t.article.fetched}</dt><dd>{fmtDate(a.fetched_at)}</dd></div>
          <div><dt>{t.article.method}</dt><dd>{a.extraction_method}</dd></div>
          <div><dt>{t.article.words}</dt><dd>{a.word_count}</dd></div>
          <div><dt>{t.article.via}</dt><dd>{t.news.via[a.discovered_via as keyof typeof t.news.via] ?? a.discovered_via}</dd></div>
          {a.wire_attribution ? <div><dt>{t.article.wire}</dt><dd>{a.wire_attribution}</dd></div> : null}
        </dl>
        <p className="tl-dash-muted">{t.article.url}: {a.url}{a.canonical_url && a.canonical_url !== a.url ? ` · ${t.article.canonical}: ${a.canonical_url}` : ""}</p>
      </section>

      {a.paywalled || a.ai_restricted || a.injection_suspected ? (
        <section className="tl-dash-block" aria-labelledby="art-flags">
          <h3 id="art-flags" className="tl-dash-h3">{t.article.flags}</h3>
          <ul className="tl-rs-list">
            {a.paywalled ? <li>{a.paywall_reason ?? t.status.paywalled}</li> : null}
            {a.ai_restricted ? <li>{t.article.aiRestricted}</li> : null}
            {a.injection_suspected ? <li className="tl-dash-error">{t.article.injection}</li> : null}
          </ul>
        </section>
      ) : null}

      <section className="tl-dash-block" aria-labelledby="art-excerpt">
        <h3 id="art-excerpt" className="tl-dash-h3">{t.article.excerpt}</h3>
        {a.excerpt ? <p className="tl-rs-excerpt">{a.excerpt}</p> : <p className="tl-dash-muted">{t.article.noExcerpt}</p>}
        <p className="tl-dash-muted">{a.copyright_note}</p>
      </section>

      <section className="tl-dash-block" aria-labelledby="art-rel">
        <h3 id="art-rel" className="tl-dash-h3">{t.article.reliability}: <Tier tier={a.reliability.tier} score={a.reliability.score} /></h3>
        <ul className="tl-rs-list">{a.reliability.signals.map((s) => <li key={s.signal}><span className="tl-rs-points">{s.points > 0 ? "+" : ""}{s.points} {t.article.points}</span> {s.signal}</li>)}</ul>
        <p className="tl-dash-muted">{a.reliability.basis}</p>
      </section>
    </div>
  );
}
