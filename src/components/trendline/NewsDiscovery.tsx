"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { research as t } from "@/content/research";
import type { TrendDetail, TrendList } from "@/lib/dashboard-types";
import type { ArticleList, Discovery, DiscoveredArticle, ExtractionPreview, ReportList } from "@/lib/research-types";
import { errorText, qs, useApi, useDebounced } from "@/lib/use-api";
import { Button } from "./Button";
import { FeedHead } from "./FeedHead";
import { Flag } from "./Flag";
import { StatusPill, Tier, fmtDate, safeHref } from "./research-ui";

const API = "/api/dashboard";

async function post<T>(path: string, body: unknown): Promise<{ ok: boolean; status: number; data?: T; error?: string; raw?: unknown }> {
  const r = await fetch(`${API}/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) {
    const j = await r.clone().json().catch(() => null);
    return { ok: false, status: r.status, error: await errorText(r), raw: j };
  }
  return { ok: true, status: r.status, data: (await r.json()) as T };
}

/** Local extension (client): choose a trend, discover its articles, launch research, preview extraction for any URL. */
export function NewsDiscovery() {
  const router = useRouter();
  const params = useSearchParams();
  const [selected, setSelected] = useState<string | null>(params.get("trend"));
  const [country, setCountry] = useState("");
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim(), 300);
  const [busy, setBusy] = useState<"discover" | "research" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [discovery, setDiscovery] = useState<Discovery | null>(null);

  const trends = useApi<TrendList>(`${API}/trends?${qs({ country, q, sort: "approx_traffic", order: "desc", page_size: 10 })}`);
  const countries = useApi<{ items: { code: string; name: string; enabled: boolean }[] }>(`${API}/trends/countries`);
  const trend = useApi<TrendDetail>(selected ? `${API}/trends/${selected}` : null);
  const stored = useApi<ArticleList>(selected ? `${API}/news?trend_id=${selected}&page_size=100&v=${discovery?.counts.articles ?? 0}` : null);
  const reports = useApi<ReportList>(selected ? `${API}/research?trend_id=${selected}` : null);

  const articles: DiscoveredArticle[] | undefined = discovery && discovery.trend_id === selected
    ? discovery.articles
    : stored.data?.items.map((a) => ({ ...a, in_story: true, similarity: null, syndication_of: null, duplicate_kind: null }));

  async function discover() {
    if (!selected) return;
    setBusy("discover"); setMessage(null);
    const r = await post<Discovery>("news/discover", { trend_id: selected, use_gdelt: true });
    setBusy(null);
    if (r.ok && r.data) setDiscovery(r.data); else setMessage(r.error ?? t.errors.start);
  }

  async function startResearch() {
    if (!selected) return;
    setBusy("research"); setMessage(null);
    const r = await post<{ research_id: string }>(`research/${selected}`, {});
    setBusy(null);
    if (r.ok && r.data) { router.push(`/dashboard/research?id=${r.data.research_id}`); return; }
    const existing = (r.raw as { detail?: { research_id?: string } } | null)?.detail?.research_id;
    if (r.status === 409 && existing) { router.push(`/dashboard/research?id=${existing}`); return; }
    setMessage(r.error ?? t.errors.start);
  }

  // ---- extraction preview
  const [url, setUrl] = useState("");
  const [previewBusy, setPreviewBusy] = useState(false);
  const [preview, setPreview] = useState<ExtractionPreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  async function runPreview(e: React.FormEvent) {
    e.preventDefault();
    setPreviewBusy(true); setPreviewError(null); setPreview(null);
    const r = await post<ExtractionPreview>("news/extract", { url: url.trim() });
    setPreviewBusy(false);
    if (r.ok && r.data) setPreview(r.data); else setPreviewError(r.error ?? t.errors.start);
  }

  const countryRows = countries.data?.items ?? [];
  const tr = trend.data;

  return (
    <div className="tl-dash">
      {/* ---- 1. choose a trend ---- */}
      <section className="tl-dash-block" aria-labelledby="rs-pick">
        <h2 id="rs-pick" className="tl-dash-h2">{t.news.pick}</h2>
        <form className="tl-dash-filters" onSubmit={(e) => e.preventDefault()} role="search">
          <label className="tl-dash-field">{t.news.country}
            <select className="tl-input" value={country} onChange={(e) => setCountry(e.target.value)}>
              <option value="">{t.news.all}</option>
              {countryRows.filter((c) => c.enabled).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
            </select>
          </label>
          <label className="tl-dash-field tl-dash-field-grow">{t.news.search}
            <input className="tl-input" type="search" value={search} placeholder={t.news.searchPlaceholder} maxLength={100} onChange={(e) => setSearch(e.target.value)} />
          </label>
        </form>
        {trends.error ? <p className="tl-dash-error" role="alert">{t.errors.load} {trends.error}</p> : null}
        <ul className="tl-rs-picklist">
          {trends.data?.items.map((i) => (
            <li key={i.id} className={selected === i.id ? "tl-rs-pick tl-dash-selected" : "tl-rs-pick"}>
              <span><Flag code={i.country} size={14} inline />{i.country} · <strong>{i.keyword}</strong> <span className="tl-dash-muted">{i.approx_traffic_label ? `${i.approx_traffic_label} · ` : ""}{i.news_count} news</span></span>
              <Button variant="outline" onClick={() => { setSelected(i.id); setDiscovery(null); setMessage(null); }}>{selected === i.id ? t.news.selected : t.news.select}</Button>
            </li>
          ))}
        </ul>
        {trends.data && trends.data.items.length === 0 ? <p className="tl-dash-muted">{t.news.noTrends}</p> : null}
        <p className="tl-dash-muted">{t.news.trafficNote}</p>
      </section>

      {/* ---- selected trend: actions + reports ---- */}
      {selected ? (
        <section className="tl-dash-block" aria-labelledby="rs-selected" aria-live="polite">
          <FeedHead title={tr ? tr.keyword : "…"} sub={tr ? `${t.news.selected}: ${tr.country}${tr.approx_traffic_label ? ` · ${tr.approx_traffic_label} searches` : ""}` : undefined} short="★" tone="trend" />
          <h2 id="rs-selected" className="tl-dash-sr">{t.news.selected}</h2>
          <div className="tl-dash-row">
            <div className="tl-rs-actions">
              <Button variant="outline" onClick={discover} disabled={busy !== null}>{busy === "discover" ? t.news.discovering : t.news.discover}</Button>
              <Button variant="solid" onClick={startResearch} disabled={busy !== null}>{busy === "research" ? t.news.starting : t.news.research}</Button>
            </div>
          </div>
          {message ? <p className="tl-dash-error" role="alert">{message}</p> : null}
          <h3 className="tl-dash-h4">{t.news.reports}</h3>
          {reports.data && reports.data.items.length === 0 ? <p className="tl-dash-muted">{t.news.noReports}</p> : null}
          <ul className="tl-rs-list">
            {reports.data?.items.map((r) => (
              <li key={r.id}><StatusPill status={r.status} kind="report" /> <Link href={`/dashboard/research?id=${r.id}`}>{r.event ?? r.topic}</Link> <span className="tl-dash-muted">· {fmtDate(r.created_at)} · {t.news.viewReport}</span></li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* ---- 2. articles ---- */}
      {selected ? (
        <section className="tl-dash-block" aria-labelledby="rs-articles">
          <h2 id="rs-articles" className="tl-dash-h2">{t.news.articles}</h2>
          {discovery && discovery.trend_id === selected ? (
            <p className="tl-dash-muted" role="status">
              {discovery.counts.articles} {t.news.counts} · {discovery.counts.readable} {t.news.readable} · {discovery.counts.in_story} {t.news.inStory} · {discovery.counts.duplicates} {t.news.duplicates}
              {discovery.gdelt_status === "failed" ? ` · ${t.news.gdeltFailed}` : ""}
            </p>
          ) : null}
          {articles && articles.length === 0 ? <p className="tl-dash-muted">{t.news.noArticles}</p> : null}
          {articles && articles.length > 0 ? (
            <div className="tl-dash-scroll">
              <table className="tl-dash-table">
                <caption className="tl-dash-sr">{t.news.articles}</caption>
                <thead><tr><th scope="col">{t.news.cols.article}</th><th scope="col">{t.news.cols.published}</th><th scope="col">{t.news.cols.status}</th><th scope="col">{t.news.cols.story}</th><th scope="col">{t.news.cols.reliability}</th><th scope="col">{t.news.cols.details}</th></tr></thead>
                <tbody>
                  {articles.map((a) => (
                    <tr key={a.id}>
                      <th scope="row">{a.title ?? a.url}<br /><span className="tl-dash-muted">{a.publisher ?? a.domain} · {t.news.via[a.discovered_via as keyof typeof t.news.via] ?? a.discovered_via}</span></th>
                      <td>{fmtDate(a.published_at)}</td>
                      <td><StatusPill status={a.fetch_status} /></td>
                      <td>{a.syndication_of ? <span className="tl-dash-pill tl-rs-pill-note">{t.news.copyOf}</span> : a.in_story ? t.news.inStoryYes : <span className="tl-dash-muted">{t.news.inStoryNo}</span>}{a.similarity !== null ? <span className="tl-dash-muted"> ({a.similarity})</span> : null}</td>
                      <td><Tier tier={a.reliability.tier} score={a.reliability.score} /></td>
                      <td><Link href={`/dashboard/news/article?id=${a.id}`}>{t.news.details}</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* ---- 3. extraction preview ---- */}
      <section className="tl-dash-block" aria-labelledby="rs-preview">
        <h2 id="rs-preview" className="tl-dash-h2">{t.news.preview}</h2>
        <p className="tl-dash-muted">{t.news.previewLede}</p>
        <form className="tl-dash-filters" onSubmit={runPreview}>
          <label className="tl-dash-field tl-dash-field-grow">{t.news.url}
            <input className="tl-input" type="url" required value={url} placeholder={t.news.urlPlaceholder} maxLength={2048} onChange={(e) => setUrl(e.target.value)} />
          </label>
          <Button type="submit" variant="solid" disabled={previewBusy || !url.trim()}>{previewBusy ? t.news.running : t.news.run}</Button>
        </form>
        {previewError ? <p className="tl-dash-error" role="alert">{previewError}</p> : null}
        {preview ? (
          <article className="tl-rs-card" aria-label={preview.title ?? preview.url}>
            <p><StatusPill status={preview.fetch_status} /> <span className="tl-dash-muted">{t.statusHelp[preview.fetch_status] ?? ""}</span></p>
            <h3 className="tl-dash-h3">{preview.title ?? t.article.unknown}</h3>
            <dl className="tl-dash-facts">
              <div><dt>{t.article.publisher}</dt><dd>{preview.publisher ?? t.article.unknown}</dd></div>
              <div><dt>{t.article.authors}</dt><dd>{preview.authors.length ? preview.authors.join(", ") : t.article.unknown}</dd></div>
              <div><dt>{t.article.published}</dt><dd>{fmtDate(preview.published_at)}</dd></div>
              <div><dt>{t.article.words}</dt><dd>{preview.word_count}</dd></div>
            </dl>
            {preview.paywall_reason ? <p className="tl-dash-muted">{preview.paywall_reason}</p> : null}
            {preview.injection_suspected ? <p className="tl-dash-error">{t.article.injection}</p> : null}
            {preview.ai_restricted ? <p className="tl-dash-muted">{t.article.aiRestricted}</p> : null}
            {preview.preview ? (<><h4 className="tl-dash-h4">{t.news.previewText}</h4><p className="tl-rs-excerpt">{preview.preview}</p>{preview.preview_truncated ? <p className="tl-dash-muted">{t.news.previewTruncated}</p> : null}</>) : null}
            <p className="tl-dash-muted"><Tier tier={preview.reliability.tier} score={preview.reliability.score} /> · {safeHref(preview.final_url ?? preview.url) ? <a href={safeHref(preview.final_url ?? preview.url)} target="_blank" rel="noopener noreferrer">{t.article.open}</a> : preview.url}</p>
          </article>
        ) : null}
      </section>
    </div>
  );
}
