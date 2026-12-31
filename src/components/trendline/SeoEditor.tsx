"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { seo as t } from "@/content/seo";
import { social } from "@/content/social";
import type { SeoArticle, SeoContent, SeoRevision, SeoSection } from "@/lib/seo-types";
import { errorText, useApi } from "@/lib/use-api";
import { Button } from "./Button";
import { RichText, sanitizeClient } from "./RichText";
import { SocialPostPanel } from "./SocialPostPanel";
import { StatusPill, fmtDate, safeHref } from "./research-ui";

const API = "/api/dashboard";
const CATEGORIES = ["Weather", "Politics", "Sports", "Business", "Technology", "Entertainment", "Health", "Science", "Crime", "Disaster", "World", "Other"];
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const stripTags = (h: string) => h.replace(/<\/p>\s*<p>/g, "\n").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

interface Draft {
  headline: string; seo_title: string; meta_description: string; slug: string; h1: string; intro_html: string; sections: SeoSection[]; excerpt: string; tags: string; category: string;
  search_intent: SeoContent["search_intent"]; primary_keyword: string; secondary_keywords: string[]; faqs: { question: string; answer: string }[];
  image: { description: string; alt_text: string; caption: string }; featured_url: string; featured_alt: string;
}

function toDraft(c: SeoContent): Draft {
  return {
    headline: c.headline, seo_title: c.seo_title, meta_description: c.meta_description, slug: c.slug, h1: c.h1, intro_html: sanitizeClient(c.intro_html),
    sections: c.sections.map((s) => ({ ...s, html: sanitizeClient(s.html) })), excerpt: c.excerpt, tags: c.tags.join(", "), category: c.category, search_intent: c.search_intent,
    primary_keyword: c.primary_keyword, secondary_keywords: c.secondary_keywords, faqs: c.faqs.map((f) => ({ question: f.question, answer: stripTags(f.answer_html) })),
    image: { description: c.image_brief?.description ?? "", alt_text: c.image_brief?.alt_text ?? "", caption: c.image_brief?.caption ?? "" },
    featured_url: c.featured_image?.url ?? "", featured_alt: c.featured_image?.alt ?? "",
  };
}

function Counter({ n, max }: { n: number; max: number }) {
  return <span className={n > max ? "tl-dash-error" : "tl-dash-muted"} aria-live="polite">{n}/{max} {t.editor.counters.chars}{n > max ? ` · ${t.editor.counters.tooLong}` : ""}</span>;
}

function EditorBody({ article, reload }: { article: SeoArticle; reload: () => void }) {
  const base = article.content as SeoContent;
  const [d, setD] = useState<Draft>(() => toDraft(base));
  const [baseline] = useState(() => JSON.stringify(toDraft(base)));
  const dirty = JSON.stringify(d) !== baseline;
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [instructions, setInstructions] = useState("");
  const [showRevs, setShowRevs] = useState(false);
  const revs = useApi<{ items: SeoRevision[] }>(showRevs ? `${API}/seo/${article.id}/revisions?v=${article.revision}` : null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  async function call(name: string, url: string, method: "POST" | "PUT", body: unknown, ok: string) {
    setBusy(name); setMsg(null);
    const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    setBusy(null);
    if (!r.ok) { const text = await errorText(r); setMsg({ ok: false, text: r.status === 409 && /changed since/.test(text) ? t.editor.conflict : text }); return false; }
    setMsg({ ok: true, text: ok }); reload();
    return true;
  }

  const save = () => call("save", `${API}/seo/${article.id}`, "PUT", {
    expected_revision: article.revision, headline: d.headline, seo_title: d.seo_title, meta_description: d.meta_description, slug: d.slug, h1: d.h1, intro_html: d.intro_html, excerpt: d.excerpt,
    sections: d.sections.map((s) => ({ id: s.id, heading: s.heading, level: s.level, html: s.html, fact_ids: s.fact_ids })), tags: d.tags.split(",").map((x) => x.trim()).filter(Boolean), category: d.category,
    search_intent: d.search_intent, primary_keyword: d.primary_keyword, secondary_keywords: d.secondary_keywords,
    faqs: d.faqs.filter((f) => f.question.trim() && f.answer.trim()).map((f) => ({ question: f.question, answer_html: f.answer.split(/\n+/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("") })),
    image_brief: { description: d.image.description, alt_text: d.image.alt_text, style: base.image_brief?.style ?? "", caption: d.image.caption },
    ...(d.featured_url ? { featured_image: { url: d.featured_url, alt: d.featured_alt || d.image.alt_text } } : { featured_image: null }),
  }, t.editor.saved);
  const regenerate = () => { if (window.confirm(t.editor.regenerateConfirm)) void call("regen", `${API}/seo/${article.id}/regenerate`, "POST", { instructions: instructions.trim() || null }, t.editor.regenerating); };

  const moveSection = (i: number, dir: -1 | 1) => setD((x) => { const s = [...x.sections]; const j = i + dir; if (j < 0 || j >= s.length) return x; [s[i], s[j]] = [s[j], s[i]]; return { ...x, sections: s }; });
  const setSection = (i: number, patch: Partial<SeoSection>) => setD((x) => ({ ...x, sections: x.sections.map((s, k) => (k === i ? { ...s, ...patch } : s)) }));
  const q = article.quality;
  const stale = !q || q.revision !== article.revision;
  const primaryOptions = article.keyword_options.filter((k) => k.classification !== "question");

  return (
    <div className="tl-dash">
      {/* ---- status bar ---- */}
      <section className="tl-dash-block" aria-labelledby="se-head" aria-live="polite">
        <div className="tl-dash-row">
          <div>
            <h2 id="se-head" className="tl-dash-h2">{base.headline}</h2>
            <p className="tl-dash-muted">
              <StatusPill status={article.status} kind="article" /> <span className={article.publication.state === "published" ? "tl-dash-pill tl-dash-pill-live" : "tl-dash-pill"}>{t.publication[article.publication.state]}</span>{" "}
              {t.editor.generationMode[article.generation.mode ?? "ai"] ?? article.generation.mode} · revision {article.revision} · {base.word_count} {t.editor.words}
            </p>
          </div>
          <div className="tl-rs-actions" style={{ marginTop: 0 }}>
            <Button variant="solid" onClick={save} disabled={!dirty || busy !== null}>{busy === "save" ? t.editor.saving : t.editor.saveDraft}</Button>
            <Button variant="outline" onClick={() => call("quality", `${API}/seo/${article.id}/quality-check`, "POST", {}, "Quality check complete.")} disabled={busy !== null || dirty}>{busy === "quality" ? t.editor.checking : t.editor.checkQuality}</Button>
            {article.status === "draft" ? <Button variant="outline" onClick={() => call("submit", `${API}/seo/${article.id}/status`, "POST", { status: "pending_review" }, t.editor.submitted)} disabled={busy !== null || dirty}>{t.editor.submit}</Button> : null}
          </div>
        </div>
        {dirty ? <p className="tl-dash-muted" role="status">Unsaved changes.</p> : null}
        {msg ? <p className={msg.ok ? "tl-dash-muted" : "tl-dash-error"} role={msg.ok ? "status" : "alert"}>{msg.text}</p> : null}
        {article.has_unpublished_changes ? <p className="tl-rs-review">{t.editor.unpublishedChanges}</p> : null}
        {article.generation.warnings.length ? <ul className="tl-rs-list">{article.generation.warnings.map((w) => <li key={w}>{w}</li>)}</ul> : null}
        {article.review?.status === "rejected" && article.review.note ? <p className="tl-dash-error">Rejected: {article.review.note}</p> : null}
        <p className="tl-dash-muted">{t.editor.reviewNote}</p>
      </section>

      <div className="tl-se-layout">
        {/* ---- editing column ---- */}
        <div className="tl-dash-block">
          <label className="tl-dash-field">{t.editor.fields.headline}<input className="tl-input" value={d.headline} maxLength={200} onChange={(e) => set("headline", e.target.value)} /></label>
          <label className="tl-dash-field">{t.editor.fields.seoTitle}<input className="tl-input" value={d.seo_title} onChange={(e) => set("seo_title", e.target.value)} /><Counter n={d.seo_title.length} max={60} /></label>
          <label className="tl-dash-field">{t.editor.fields.meta}<textarea className="tl-input" rows={3} value={d.meta_description} onChange={(e) => set("meta_description", e.target.value)} /><Counter n={d.meta_description.length} max={155} /></label>
          <label className="tl-dash-field">{t.editor.fields.slug}<input className="tl-input" value={d.slug} maxLength={100} onChange={(e) => set("slug", e.target.value)} /><span className="tl-dash-muted">/news/{d.slug}</span>{article.publication.state === "published" && d.slug !== base.slug ? <span className="tl-dash-error" role="alert">{t.editor.fields.slugLive}</span> : null}</label>

          <fieldset className="tl-se-fieldset">
            <legend>{t.editor.fields.primary}</legend>
            <select className="tl-input" aria-label={t.editor.fields.primary} value={d.primary_keyword} onChange={(e) => set("primary_keyword", e.target.value)}>
              {!primaryOptions.some((k) => k.keyword === d.primary_keyword) ? <option value={d.primary_keyword}>{d.primary_keyword}</option> : null}
              {primaryOptions.map((k) => <option key={k.id} value={k.keyword}>{k.keyword}{k.avg_monthly_searches ? ` · ${k.avg_monthly_searches.toLocaleString("en")}/mo (Google)` : " · no volume"}</option>)}
            </select>
            <p className="tl-dash-muted">{t.editor.fields.secondary}</p>
            <ul className="tl-se-checks">
              {article.keyword_options.filter((k) => k.keyword !== d.primary_keyword).map((k) => (
                <li key={k.id}><label className="tl-dash-check"><input type="checkbox" checked={d.secondary_keywords.includes(k.keyword)} onChange={(e) => set("secondary_keywords", e.target.checked ? [...d.secondary_keywords, k.keyword] : d.secondary_keywords.filter((x) => x !== k.keyword))} /> {k.keyword}</label></li>
              ))}
            </ul>
          </fieldset>
          <div className="tl-dash-filters">
            <label className="tl-dash-field">{t.editor.fields.intent}<select className="tl-input" value={d.search_intent} onChange={(e) => set("search_intent", e.target.value as Draft["search_intent"])}>{["informational", "navigational", "commercial"].map((x) => <option key={x}>{x}</option>)}</select></label>
            <label className="tl-dash-field">{t.editor.fields.category}<select className="tl-input" value={d.category} onChange={(e) => set("category", e.target.value)}>{CATEGORIES.map((x) => <option key={x}>{x}</option>)}</select></label>
          </div>

          <label className="tl-dash-field">{t.editor.fields.h1}<input className="tl-input" value={d.h1} maxLength={200} onChange={(e) => set("h1", e.target.value)} /></label>
          <div className="tl-dash-field">{t.editor.fields.intro}<RichText key={`intro-${article.revision}`} label={t.editor.fields.intro} value={d.intro_html} onChange={(h) => set("intro_html", h)} /></div>

          <fieldset className="tl-se-fieldset">
            <legend>{t.editor.fields.sections}</legend>
            {d.sections.map((s, i) => (
              <div key={`${s.id}-${i}`} className="tl-rs-card">
                <div className="tl-dash-filters">
                  <label className="tl-dash-field tl-dash-field-grow">{t.editor.fields.heading}<input className="tl-input" value={s.heading} maxLength={160} onChange={(e) => setSection(i, { heading: e.target.value })} /></label>
                  <label className="tl-dash-field">{t.editor.fields.level}<select className="tl-input" value={s.level} onChange={(e) => setSection(i, { level: Number(e.target.value) as 2 | 3 })}><option value={2}>H2</option><option value={3}>H3</option></select></label>
                  <button type="button" className="tl-kw-btn" onClick={() => moveSection(i, -1)} disabled={i === 0} aria-label={`${t.editor.actions.up}: ${s.heading}`}>↑</button>
                  <button type="button" className="tl-kw-btn" onClick={() => moveSection(i, 1)} disabled={i === d.sections.length - 1} aria-label={`${t.editor.actions.down}: ${s.heading}`}>↓</button>
                  <button type="button" className="tl-kw-btn" onClick={() => setD((x) => ({ ...x, sections: x.sections.filter((_, k) => k !== i) }))} aria-label={`${t.editor.actions.remove}: ${s.heading}`}>✕</button>
                </div>
                <RichText key={`sec-${article.revision}-${s.id}`} label={`${t.editor.fields.body}: ${s.heading}`} value={s.html} onChange={(h) => setSection(i, { html: h })} />
              </div>
            ))}
            <Button variant="outline" onClick={() => setD((x) => ({ ...x, sections: [...x.sections, { id: `n${x.sections.length + 1}`, heading: "New section", level: 2, html: "<p></p>", fact_ids: [] }] }))}>{t.editor.actions.addSection}</Button>
          </fieldset>

          <label className="tl-dash-field">{t.editor.fields.excerpt}<textarea className="tl-input" rows={2} value={d.excerpt} onChange={(e) => set("excerpt", e.target.value)} /></label>
          <label className="tl-dash-field">{t.editor.fields.tags}<input className="tl-input" value={d.tags} onChange={(e) => set("tags", e.target.value)} /></label>

          <fieldset className="tl-se-fieldset">
            <legend>{t.editor.fields.faqs}</legend>
            {d.faqs.map((f, i) => (
              <div key={i} className="tl-rs-card">
                <label className="tl-dash-field">{t.editor.actions.question}<input className="tl-input" value={f.question} maxLength={200} onChange={(e) => set("faqs", d.faqs.map((x, k) => (k === i ? { ...x, question: e.target.value } : x)))} /></label>
                <label className="tl-dash-field">{t.editor.actions.answer}<textarea className="tl-input" rows={3} value={f.answer} onChange={(e) => set("faqs", d.faqs.map((x, k) => (k === i ? { ...x, answer: e.target.value } : x)))} /></label>
                <button type="button" className="tl-kw-btn" onClick={() => set("faqs", d.faqs.filter((_, k) => k !== i))}>{t.editor.actions.remove}</button>
              </div>
            ))}
            <Button variant="outline" onClick={() => set("faqs", [...d.faqs, { question: "", answer: "" }])}>{t.editor.actions.addFaq}</Button>
          </fieldset>

          <fieldset className="tl-se-fieldset">
            <legend>{t.editor.fields.imageBrief}</legend>
            <label className="tl-dash-field">{t.editor.fields.imageDescription}<textarea className="tl-input" rows={2} value={d.image.description} onChange={(e) => set("image", { ...d.image, description: e.target.value })} /></label>
            <label className="tl-dash-field">{t.editor.fields.imageAlt}<input className="tl-input" value={d.image.alt_text} onChange={(e) => set("image", { ...d.image, alt_text: e.target.value })} /></label>
            <label className="tl-dash-field">{t.editor.fields.imageCaption}<input className="tl-input" value={d.image.caption} onChange={(e) => set("image", { ...d.image, caption: e.target.value })} /></label>
            <label className="tl-dash-field">{t.editor.fields.featuredImage}<input className="tl-input" type="url" value={d.featured_url} placeholder="https://…" onChange={(e) => set("featured_url", e.target.value)} /></label>
          </fieldset>

          <fieldset className="tl-se-fieldset">
            <legend>{t.editor.regenerate}</legend>
            <label className="tl-dash-field">{t.editor.instructions}<input className="tl-input" value={instructions} maxLength={600} onChange={(e) => setInstructions(e.target.value)} /></label>
            <Button variant="outline" onClick={regenerate} disabled={busy !== null}>{busy === "regen" ? t.editor.regenerating : t.editor.regenerate}</Button>
          </fieldset>
        </div>

        {/* ---- side column ---- */}
        <aside className="tl-dash-block tl-se-side" aria-label="Checks, sources and preview">
          <section aria-labelledby="se-social">
            <h3 id="se-social" className="tl-dash-h3">{social.panel}</h3>
            <SocialPostPanel key={article.id} articleId={article.id} />
          </section>

          <section aria-labelledby="se-check">
            <h3 id="se-check" className="tl-dash-h3">{t.editor.checklist} {q ? <span className="tl-dash-pill">{t.editor.score} {q.score}</span> : null}</h3>
            <p className="tl-dash-muted">{t.editor.checklistHint}</p>
            {stale ? <p className="tl-dash-error" role="status">{q ? t.editor.stale : t.editor.noQuality}</p> : null}
            {q ? (
              <ul className="tl-se-checklist">
                {q.checks.map((c) => <li key={c.id} className={`tl-se-check tl-se-${c.status}`}><span aria-hidden="true">{c.status === "pass" ? "✓" : c.status === "warn" ? "!" : "✕"}</span><span><span className="tl-dash-sr">{c.status}: </span>{c.label}{c.detail && c.status !== "pass" ? <span className="tl-dash-muted"> · {c.detail}</span> : null}</span></li>)}
              </ul>
            ) : null}
          </section>

          <section aria-labelledby="se-serp">
            <h3 id="se-serp" className="tl-dash-h3">{t.editor.serp}</h3>
            <div className="tl-se-serp"><span className="tl-se-serp-url">/news/{d.slug}</span><span className="tl-se-serp-title">{d.seo_title}</span><span className="tl-se-serp-desc">{d.meta_description}</span></div>
          </section>

          <section aria-labelledby="se-src">
            <h3 id="se-src" className="tl-dash-h3">{t.editor.sources}</h3>
            <p className="tl-dash-muted">{t.editor.sourcesHint}</p>
            <ul className="tl-rs-list">{base.sources.map((s) => <li key={s.url}>{safeHref(s.url) ? <a href={safeHref(s.url)} target="_blank" rel="noopener noreferrer">{s.publisher}: {s.title}</a> : s.publisher} <span className="tl-dash-muted">· {fmtDate(s.published_at)}</span></li>)}</ul>
            <h4 className="tl-dash-h4">{t.editor.facts}</h4>
            <ul className="tl-rs-list">{base.facts.map((f) => <li key={f.id}><strong>{f.id}</strong> <span className="tl-dash-pill">{f.tier === "verified" ? t.editor.verified : t.editor.single}</span> {f.statement}</li>)}</ul>
            {base.conflicts.map((c) => <p key={c.topic} className="tl-dash-muted"><strong>{t.editor.conflicts}:</strong> {c.topic} ({c.positions.map((p) => p.statement).join(" / ")})</p>)}
          </section>

          <section aria-labelledby="se-prev">
            <h3 id="se-prev" className="tl-dash-h3">{t.editor.preview}</h3>
            <p className="tl-dash-muted">{t.editor.previewHint}</p>
            <article className="tl-prose tl-se-preview">
              <p className="tl-se-preview-title" role="presentation">{d.h1}</p>
              <div dangerouslySetInnerHTML={{ __html: d.intro_html }} />
              {d.sections.flatMap((s, i) => [s.level === 3 ? <h3 key={`h${i}`}>{s.heading}</h3> : <h2 key={`h${i}`}>{s.heading}</h2>, <div key={`b${i}`} dangerouslySetInnerHTML={{ __html: s.html }} />])}
            </article>
          </section>

          {base.internal_links.length ? (
            <section aria-labelledby="se-links"><h3 id="se-links" className="tl-dash-h3">{t.editor.links}</h3>
              <ul className="tl-rs-list">{base.internal_links.map((l) => <li key={l.kind + l.slug}><strong>{l.anchor}</strong> <span className="tl-dash-muted">→ /{l.kind === "article" ? "news" : l.kind}/{l.slug.toLowerCase()} · {l.reason}</span></li>)}</ul>
            </section>
          ) : null}

          <section aria-labelledby="se-outline"><h3 id="se-outline" className="tl-dash-h3">{t.editor.outline}</h3>
            <ol className="tl-rs-list">{[{ l: 1, x: d.h1 }, ...d.sections.map((s) => ({ l: s.level, x: s.heading }))].map((o, i) => <li key={i} style={{ paddingLeft: `${(o.l - 1) * 16}px` }}>H{o.l} · {o.x}</li>)}</ol>
          </section>

          <section aria-labelledby="se-revs">
            <h3 id="se-revs" className="tl-dash-h3">{t.editor.revisions}</h3>
            <button type="button" className="tl-kw-btn" aria-expanded={showRevs} onClick={() => setShowRevs((v) => !v)}>{showRevs ? "Hide" : "Show"}</button>
            {showRevs && revs.data ? (
              <ul className="tl-rs-list">{revs.data.items.map((r) => (
                <li key={r.rev}>#{r.rev} · {r.reason} · {fmtDate(r.saved_at)} · {r.saved_by}
                  {r.rev !== article.revision ? <> <button type="button" className="tl-kw-btn" onClick={() => call("restore", `${API}/seo/${article.id}/revisions/${r.rev}/restore`, "POST", {}, `Restored revision ${r.rev}.`)}>{t.editor.restore}</button></> : <span className="tl-dash-muted"> (current)</span>}</li>
              ))}</ul>
            ) : null}
          </section>
        </aside>
      </div>
    </div>
  );
}

/** Local extension (client): the AI SEO editor. Loads the article, polls while it is being generated, and mounts the editor keyed by revision. */
export function SeoEditor() {
  const id = useSearchParams().get("id");
  const valid = id && /^[a-f0-9]{24}$/.test(id) ? id : null;
  const [tick, setTick] = useState(0);
  const { data: a, error, loading } = useApi<SeoArticle>(valid ? `${API}/seo/${valid}?t=${tick}` : null);
  const generating = a?.generation.state === "queued" || a?.generation.state === "running";
  useEffect(() => {
    if (!generating) return;
    const timer = setInterval(() => setTick((n) => n + 1), 3000);
    return () => clearInterval(timer);
  }, [generating]);

  if (!valid) return <p className="tl-dash-muted">{t.editor.missing}</p>;
  if (error && !a) return <p className="tl-dash-error" role="alert">{t.errors.load} {error}</p>;
  if (!a) return <p className="tl-dash-muted">{loading ? "…" : t.editor.missing}</p>;
  if (generating && !a.content) return <p className="tl-dash-muted" role="status">{t.editor.generating}</p>;
  if (!a.content) {
    return (
      <div className="tl-dash-block">
        <p className="tl-dash-error" role="alert">{t.editor.generationFailed}: {a.generation.error}</p>
        <Button variant="solid" onClick={async () => { await fetch(`${API}/seo/${a.id}/regenerate`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }); setTick((n) => n + 1); }}>{t.editor.regenerate}</Button>
        <p><Link href="/dashboard/seo">{t.editor.back}</Link></p>
      </div>
    );
  }
  return (
    <>
      {generating ? <p className="tl-dash-muted" role="status">{t.editor.generating}</p> : null}
      <EditorBody key={`${a.revision}-${a.generation.attempt}-${a.status}`} article={a} reload={() => setTick((n) => n + 1)} />
    </>
  );
}
