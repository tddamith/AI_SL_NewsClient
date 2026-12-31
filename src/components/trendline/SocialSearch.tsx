"use client";

import { useState } from "react";
import { site } from "@/config/site";
import { marketing as m } from "@/content/marketing";
import type { ArticleCardData } from "@/lib/public-api";
import { searchLinks } from "@/lib/share";

const t = m.social;

function Links({ query }: { query: string }) {
  return (
    <ul className="tl-kw-chips">
      {searchLinks(query).map((l) => <li key={l.name}><a className="tl-kw-btn" href={l.href} target="_blank" rel="noopener noreferrer">{t.open} {l.name}</a></li>)}
    </ul>
  );
}

/** Local extension (client): build searches that open on each platform. */
export function SocialSearch({ articles }: { articles: ArticleCardData[] }) {
  const [slug, setSlug] = useState("");
  const [query, setQuery] = useState<string | null>(null);
  const article = articles.find((a) => a.slug === slug);
  const value = query ?? article?.headline ?? "";
  return (
    <>
      <section className="tl-kw-section" aria-label={t.title}>
        <div className="tl-kw-fields">
          <label className="tl-dash-field">{t.article}
            <select className="tl-input" value={slug} onChange={(e) => { setSlug(e.target.value); setQuery(null); }}>
              <option value="">{t.none}</option>
              {articles.map((a) => <option key={a.slug} value={a.slug}>{a.headline}</option>)}
            </select>
          </label>
          <label className="tl-dash-field">{t.query}<input className="tl-input" type="search" value={value} maxLength={200} onChange={(e) => setQuery(e.target.value)} /></label>
        </div>
        <h2 className="tl-kw-label">{t.results}</h2>
        {value.trim() ? <Links query={value.trim()} /> : <p className="tl-dash-muted">{t.empty}</p>}
        {article ? <><h2 className="tl-kw-label">{t.links}</h2><Links query={`${site.domain}/news/${article.slug}`} /></> : null}
        <p className="tl-dash-muted">{t.note}</p>
      </section>
    </>
  );
}
