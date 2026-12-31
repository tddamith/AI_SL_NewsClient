"use client";

import Link from "next/link";
import { useState } from "react";
import { publicCopy } from "@/content/public";
import { topicHref } from "@/lib/topic-link";
import type { RangeKey, WorldRow } from "@/lib/worldwide-trends";

const t = publicCopy.trendingWorld;
const PER_PAGE = 8;

/** Ranked list with category and time filters. The default view (all, past 24 hours, page 1) is server rendered. */
export function WorldRanking({ rows }: { rows: WorldRow[] }) {
  const [category, setCategory] = useState("");
  const [range, setRange] = useState<RangeKey>("24h");
  const [page, setPage] = useState(1);

  const inRange = rows.filter((r) => r.ranges.includes(range));
  const categories = [...new Map(rows.map((r) => [r.category.slug, r.category.name]))].sort((a, b) => a[1].localeCompare(b[1]));
  const list = category ? inRange.filter((r) => r.category.slug === category) : inRange;
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PER_PAGE;
  const shown = list.slice(start, start + PER_PAGE);
  const go = (n: number) => { setPage(n); document.getElementById("world-filters")?.scrollIntoView({ block: "start" }); };

  return (
    <>
      <div id="world-filters" className="tl-world-filters">
        <div role="group" aria-label={t.filterCategory} className="tl-world-cats">
          {[["", t.all], ...categories].map(([slug, name]) => (
            <button key={slug} type="button" aria-pressed={slug === category} onClick={() => { setCategory(slug); setPage(1); }}>{name}</button>
          ))}
        </div>
        <div role="group" aria-label={t.filterTime} className="tl-world-times">
          {t.ranges.map((x) => <button key={x.key} type="button" aria-pressed={x.key === range} onClick={() => { setRange(x.key); setPage(1); }}>{x.label}</button>)}
        </div>
      </div>

      <section aria-label={t.listLabel}>
        <div className="tl-world-row tl-world-head" aria-hidden="true"><span>{t.columns.rank}</span><span>{t.columns.story}</span><span>{t.columns.where}</span><span>{t.columns.searches}</span></div>
        <ol className="tl-world-list" start={start + 1}>
          {shown.map((r, i) => (
            <li key={r.term} className="tl-world-row">
              <span className="tl-world-rank">{String(start + i + 1).padStart(2, "0")}</span>
              <div className="tl-world-story">
                <div className="tl-world-term"><Link href={topicHref(r.term)}>{r.term}</Link><span className="tl-kicker">{r.category.name}</span></div>
                <Link className="tl-world-why" href={r.href}><strong>{t.why}</strong> {r.why}</Link>
                <span className="tl-world-meta">{r.source} · {t.started(r.ago)} · <Link href={r.href} aria-label={`${t.read}: ${r.why}`}>{t.read}</Link></span>
              </div>
              <div className="tl-world-where">
                <ul>{r.countries.map((c) => <li key={c}><Link href={`/trending/${c.toLowerCase()}`}>{c}</Link></li>)}</ul>
                <span className="tl-world-meta">{t.countryCount(r.countries.length)}</span>
              </div>
              <span className="tl-world-searches">{r.trafficLabel}</span>
            </li>
          ))}
        </ol>
        {!list.length ? <p className="tl-note" role="status">{t.empty(categories.find(([slug]) => slug === category)?.[1] ?? "")}</p> : null}
        {list.length ? (
          <div className="tl-world-foot">
            <span className="tl-world-meta" role="status">{t.showing(start + 1, start + shown.length, list.length)}</span>
            {pages > 1 ? (
              <nav className="tl-world-pager" aria-label={publicCopy.pagination.label}>
                <button type="button" disabled={current === 1} onClick={() => go(current - 1)}>{publicCopy.pagination.previous}</button>
                {Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - current) <= 1).map((n) => <button key={n} type="button" aria-current={n === current ? "page" : undefined} aria-label={publicCopy.pagination.page(n)} onClick={() => go(n)}>{n}</button>)}
                <button type="button" disabled={current === pages} onClick={() => go(current + 1)}>{publicCopy.pagination.next}</button>
              </nav>
            ) : null}
          </div>
        ) : null}
      </section>
    </>
  );
}
