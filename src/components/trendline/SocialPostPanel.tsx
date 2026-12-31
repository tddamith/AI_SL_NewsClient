"use client";

import { useEffect, useState, useTransition } from "react";
import { generateSocial, loadSocial, postSocial, saveSocial } from "@/app/dashboard/distribution/social/actions";
import { social as t } from "@/content/social";
import type { CallResult } from "@/lib/distribution";
import type { SocialState } from "@/lib/social-types";

/** Claude's caption and news card for one article or story: generate, edit, copy, post (docs/social-posts.md). */
export function SocialPostPanel({ articleId }: { articleId: string }) {
  const [state, setState] = useState<SocialState | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [instructions, setInstructions] = useState("");
  const [draft, setDraft] = useState<{ caption: string; hashtags: string } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, start] = useTransition();

  const take = (r: CallResult<SocialState>) => {
    if (r.ok) setState(r.data);
    setError(r.ok ? "" : r.detail);
    return r.ok;
  };
  const run = (action: () => Promise<CallResult<SocialState>>, after?: () => void) => start(async () => {
    setNote("");
    if (take(await action())) after?.();
  });

  useEffect(() => {
    let live = true;
    void loadSocial(articleId).then((r) => { if (live) take(r); });
    return () => { live = false; };
  }, [articleId]);

  const post = state?.post ?? null;
  const working = post?.status === "pending" || post?.status === "generating";
  useEffect(() => {
    if (!working) return;
    const timer = setInterval(() => { void loadSocial(articleId).then((r) => { if (r.ok) setState(r.data); }); }, 3000);
    return () => clearInterval(timer);
  }, [articleId, working]);

  const tags = post?.hashtags.join(" ") ?? "";
  const copy = () => navigator.clipboard.writeText([post?.caption, tags].filter(Boolean).join("\n\n")).then(() => setNote(t.copied), () => setNote(t.copyFailed));

  if (!state) return <p className="tl-dash-muted" role="status">{error ? `${t.unavailable} ${error}` : t.loading}</p>;
  return (
    <div className="tl-sp">
      {!state.configured ? <p className="tl-dash-error" role="alert">{t.notConfigured}</p> : null}
      <p className="tl-dash-muted" role="status">{post ? t.status[post.status] : t.none}{post?.input_tokens ? ` · ${post.model} · ${post.input_tokens} + ${post.output_tokens} tokens` : ""}</p>
      {error ? <p className="tl-dash-error" role="alert">{error}</p> : null}
      {post?.error ? <p className="tl-dash-error" role="alert">{post.error}</p> : null}
      {post?.warning ? <p className="tl-dash-error" role="alert">{post.warning}</p> : null}

      {post?.post_card_url
        // eslint-disable-next-line @next/next/no-img-element -- the 1080×1080 JPEG that is posted to Facebook, served by this site
        ? <img className="tl-sp-card" src={post.post_card_url} alt={post.card_headline ?? t.cardAlt} width={1080} height={1080} />
        : post?.card_url
        // eslint-disable-next-line @next/next/no-img-element -- older posts: the 1200×630 link card, until the post image is drawn
        ? <img className="tl-sp-card" src={post.card_url} alt={post.card_headline ?? t.cardAlt} width={1200} height={630} />
        : post ? <p className="tl-dash-muted">{t.noCard}</p> : null}

      {draft ? (
        <div className="tl-sp">
          <label className="tl-sp-field">{t.caption}<textarea className="tl-input" rows={5} maxLength={2000} value={draft.caption} onChange={(e) => setDraft({ ...draft, caption: e.target.value })} /></label>
          <label className="tl-sp-field">{t.hashtags}<input className="tl-input" value={draft.hashtags} onChange={(e) => setDraft({ ...draft, hashtags: e.target.value })} /></label>
          <div className="tl-sp-row">
            <button type="button" className="tl-kw-btn" disabled={busy} onClick={() => run(() => saveSocial(articleId, draft.caption, draft.hashtags), () => setDraft(null))}>{t.save}</button>
            <button type="button" className="tl-kw-btn" onClick={() => setDraft(null)}>{t.cancel}</button>
          </div>
        </div>
      ) : post?.caption ? (
        <>
          <p className="tl-sp-caption">{post.caption}</p>
          <p className="tl-sp-tags">{tags}</p>
          <div className="tl-sp-row">
            {!post.fb_post_id ? <button type="button" className="tl-kw-btn" onClick={() => setDraft({ caption: post.caption ?? "", hashtags: tags })}>{t.edit}</button> : null}
            <button type="button" className="tl-kw-btn" onClick={copy}>{t.copy}</button>
          </div>
        </>
      ) : null}
      {note ? <p className="tl-dash-muted" role="status">{note}</p> : null}

      <label className="tl-sp-field">{t.instructions}<input className="tl-input" maxLength={500} placeholder={t.instructionsHint} value={instructions} onChange={(e) => setInstructions(e.target.value)} /></label>
      <div className="tl-sp-row">
        <button type="button" className="tl-kw-btn" disabled={busy || working || !state.configured} onClick={() => run(() => generateSocial(articleId, instructions), () => setDraft(null))}>{post?.caption ? t.regenerate : t.generate}</button>
        {post?.caption && !post.fb_post_id && state.article.published && !confirming
          ? <button type="button" className="tl-kw-btn" disabled={busy || working} onClick={() => setConfirming(true)}>{t.post}</button> : null}
        {post?.fb_post_url ? <a href={post.fb_post_url} target="_blank" rel="noopener noreferrer">{t.viewPost}</a> : null}
      </div>
      {post?.caption && !state.article.published ? <p className="tl-dash-muted">{t.publishFirst}</p> : null}
      {confirming && post && !post.fb_post_id ? (
        <div className="tl-sp" role="group" aria-label={t.post}>
          <p className="tl-dash-muted">{t.confirm}</p>
          <div className="tl-sp-row">
            <button type="button" className="tl-kw-btn" disabled={busy} onClick={() => run(() => postSocial(articleId, post.fb_uncertain), () => setConfirming(false))}>{post.fb_uncertain ? t.checkedPage : t.confirmYes}</button>
            <button type="button" className="tl-kw-btn" onClick={() => setConfirming(false)}>{t.cancel}</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
