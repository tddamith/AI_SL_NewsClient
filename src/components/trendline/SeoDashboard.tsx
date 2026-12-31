"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { seo as t } from "@/content/seo";
import type { ReportList } from "@/lib/research-types";
import type { SeoList } from "@/lib/seo-types";
import { errorText, useApi } from "@/lib/use-api";
import { Button } from "./Button";
import { StatusPill, fmtDate } from "./research-ui";

const API = "/api/dashboard";

/** Local extension (client): list of SEO articles + "generate from a completed report". */
export function SeoDashboard() {
  const router = useRouter();
  const [reportId, setReportId] = useState(useSearchParams().get("research") ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; keywords?: boolean } | null>(null);
  const [page, setPage] = useState(1);
  const reports = useApi<ReportList>(`${API}/research?status=completed&page_size=50`);
  const list = useApi<SeoList>(`${API}/seo?page=${page}&page_size=20`);

  async function generate() {
    if (!reportId) return;
    setBusy(true); setMessage(null);
    const r = await fetch(`${API}/seo/generate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ research_id: reportId }) });
    setBusy(false);
    if (!r.ok) { const text = await errorText(r); setMessage({ text, keywords: /keyword research/i.test(text) }); return; }
    const { id } = (await r.json()) as { id: string };
    router.push(`/dashboard/seo/editor?id=${id}`);
  }

  return (
    <div className="tl-dash">
      <section className="tl-dash-block" aria-labelledby="sd-gen">
        <h2 id="sd-gen" className="tl-dash-h2">{t.list.generate}</h2>
        <div className="tl-dash-filters">
          <label className="tl-dash-field tl-dash-field-grow">{t.list.report}
            <select className="tl-input" value={reportId} onChange={(e) => setReportId(e.target.value)}>
              <option value="">—</option>
              {reports.data?.items.map((r) => <option key={r.id} value={r.id}>{r.event ?? r.topic} · {r.trend_country}</option>)}
            </select>
          </label>
          <Button variant="solid" onClick={generate} disabled={busy || !reportId}>{busy ? t.list.running : t.list.button}</Button>
        </div>
        {reports.data && reports.data.items.length === 0 ? <p className="tl-dash-muted">{t.list.none}</p> : null}
        {message ? <p className="tl-dash-error" role="alert">{message.text} {message.keywords && reportId ? <Link href={`/dashboard/keywords?research=${reportId}`}>{t.list.openKeywords}</Link> : null}</p> : null}
      </section>

      <section className="tl-dash-block" aria-labelledby="sd-list">
        <h2 id="sd-list" className="tl-dash-h2">{t.list.articles}</h2>
        {list.error ? <p className="tl-dash-error" role="alert">{t.errors.load} {list.error}</p> : null}
        {list.data && list.data.items.length === 0 ? <p className="tl-dash-muted">{t.list.empty}</p> : null}
        {list.data?.items.length ? (
          <div className="tl-dash-scroll">
            <table className="tl-dash-table">
              <caption className="tl-dash-sr">{t.list.articles}</caption>
              <thead><tr><th scope="col">{t.list.cols.headline}</th><th scope="col">{t.list.cols.status}</th><th scope="col">{t.list.cols.quality}</th><th scope="col">{t.list.cols.publication}</th><th scope="col">{t.list.cols.updated}</th></tr></thead>
              <tbody>
                {list.data.items.map((a) => (
                  <tr key={a.id}>
                    <th scope="row"><Link href={`/dashboard/seo/editor?id=${a.id}`}>{a.headline ?? (a.generation_state === "failed" ? "Generation failed" : "Writing…")}</Link><br /><span className="tl-dash-muted">{a.primary_keyword} · {a.geo} · {a.word_count ?? 0} words</span></th>
                    <td><StatusPill status={a.status} kind="article" /></td>
                    <td>{a.quality_score ?? <span className="tl-dash-muted">no data</span>}</td>
                    <td>{t.publication[a.publication_state]}</td>
                    <td>{fmtDate(a.updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {list.data && list.data.pages > 1 ? (
          <nav className="tl-dash-pager" aria-label="Pagination">
            <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <span className="tl-dash-muted">Page {list.data.page} of {list.data.pages}</span>
            <Button variant="outline" disabled={page >= list.data.pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </nav>
        ) : null}
      </section>
    </div>
  );
}
