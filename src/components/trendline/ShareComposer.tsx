"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { site } from "@/config/site";
import { marketing as m } from "@/content/marketing";
import type { ArticleCardData } from "@/lib/public-api";
import { SHARE_PLATFORMS, intentUrl, trackedUrl, xLength, type SharePlatform } from "@/lib/share";

const t = m.share;

/** Local extension (client): pick a published article, write the post, hand it to each platform's own composer. */
export function ShareComposer({ articles }: { articles: ArticleCardData[] }) {
  const wanted = useSearchParams().get("article");
  const [slug, setSlug] = useState("");
  const [draft, setDraft] = useState<string | null>(null);
  const [status, setStatus] = useState<{ platform: SharePlatform; ok: boolean } | null>(null);
  const article = articles.find((a) => a.slug === (slug || wanted)) ?? articles[0];
  if (!article) return <p className="tl-dash-muted">{m.noArticles}</p>;

  const url = `${site.url}/news/${article.slug}`;
  const text = draft ?? t.defaultText(article.headline.replace(/[.!?]+$/, ""));

  async function copy(platform: SharePlatform) {
    try {
      await navigator.clipboard.writeText(`${text}\n${trackedUrl(url, platform)}`);
      setStatus({ platform, ok: true });
    } catch { setStatus({ platform, ok: false }); }
  }

  return (
    <div className="tl-mk-layout">
      <section className="tl-kw-section" aria-labelledby="mk-ready">
        <h2 id="mk-ready" className="tl-kw-label">{t.ready}</h2>
        <p className="tl-dash-muted">{t.only}</p>
        <ul className="tl-mk-list">
          {articles.map((a) => (
            <li key={a.slug}>
              <button type="button" className="tl-mk-pick" aria-pressed={a.slug === article.slug} onClick={() => { setSlug(a.slug); setDraft(null); setStatus(null); }}>
                <span className="tl-kw-label"><em>{a.category}</em> · {a.published_at.slice(0, 10)}</span>
                <span>{a.headline}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="tl-kw-section" aria-labelledby="mk-compose">
        <h2 id="mk-compose" className="tl-kw-label">{t.compose} · <em>{article.headline}</em></h2>
        <label className="tl-dash-field">{t.text}<textarea className="tl-input" rows={4} value={text} onChange={(e) => setDraft(e.target.value)} /></label>
        <p className={xLength(text) > 280 ? "tl-dash-error" : "tl-dash-muted"}>{t.count(xLength(text))}</p>
        <div>
          <p className="tl-kw-label">{t.link}</p>
          <p className="tl-mk-link">{url}</p>
          <p className="tl-dash-muted">{t.linkNote}</p>
        </div>
        <h3 className="tl-kw-label">{t.post}</h3>
        <ul className="tl-mk-list" aria-live="polite">
          {SHARE_PLATFORMS.map((p) => {
            const href = intentUrl(p.id, url, text);
            return (
              <li key={p.id}>
                <span><strong>{p.name}</strong><br /><span className="tl-dash-muted">{t.textHint[p.id]}</span></span>
                <span className="tl-mk-actions">
                  <button type="button" className="tl-kw-btn" onClick={() => copy(p.id)}>{status?.platform === p.id && status.ok ? t.copied : t.copy}</button>
                  {href ? <a className="tl-kw-btn" href={href} target="_blank" rel="noopener noreferrer">{t.open}<span className="tl-dash-sr"> {p.name}</span></a> : null}
                </span>
              </li>
            );
          })}
        </ul>
        {status && !status.ok ? <p className="tl-dash-error" role="alert">{t.copyFailed}</p> : null}
        <p className="tl-dash-muted">{t.note}</p>
      </section>
    </div>
  );
}
