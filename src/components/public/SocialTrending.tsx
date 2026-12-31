"use client";

import Link from "next/link";
import { useState } from "react";
import Image from "next/image";
import type { SocialCard, YouTubeVideo } from "@/lib/social";

interface Copy { videos: string; moreVideos: string; watch: string; read: string; rank: string; views: string; title: string; em: string; lede: string; posts: string; postsEm: string; why: string; open: string; all: string; empty: string; source: string }

const PER = 8;

/** "Trending on social": platform tabs + most-shared cards (Phase 7 home artboard). Tabs exist only for platforms that returned posts. */
export function SocialTrending({ cards, videos = [], copy }: { cards: SocialCard[]; videos?: YouTubeVideo[]; copy: Copy }) {
  const platforms = [...(videos.length ? ["YouTube"] : []), ...new Set(cards.map((c) => c.platform))];
  const [plat, setPlat] = useState("All");
  const by = (p: string) => cards.filter((c) => c.platform === p);
  const showVideos = videos.length > 0 && (plat === "All" || plat === "YouTube");
  const showPosts = plat !== "YouTube";
  const shown = !showPosts ? [] : plat === "All"
    ? Array.from({ length: PER }, (_, r) => platforms.filter((p) => p !== "YouTube").map((p) => by(p)[r])).flat().filter((c): c is SocialCard => !!c).slice(0, PER)
    : by(plat).slice(0, PER);
  const tabs = ["All", ...platforms];

  return (
    <section className="tl-section" aria-labelledby="social-h">
      <div className="tl-section-head tl-social-head">
        <h2 id="social-h" className="tl-section-title">{copy.title} <span className="tl-em">{copy.em}</span></h2>
        <div role="group" aria-label="Platform" className="tl-social-tabs">
          {tabs.map((t) => <button key={t} type="button" aria-pressed={t === plat} onClick={() => setPlat(t)}>{t === "All" ? copy.all : t}</button>)}
        </div>
      </div>
      <p className="tl-note">{copy.lede}</p>
      {showVideos ? <Videos videos={videos} copy={copy} /> : null}
      {showPosts ? (
        <>
      <h3 className="tl-social-sub">{copy.posts} <span className="tl-em">{copy.postsEm}</span></h3>
      {shown.length ? (
        <ul className="tl-social-grid" aria-label={`${copy.posts} ${copy.postsEm}`}>
          {shown.map((p) => (
            <li key={p.id} className="tl-social-card" style={{ borderTopColor: p.color }}>
              <div className="tl-social-top"><span className="tl-social-badge" style={{ background: p.color }}>{p.platform}</span>{p.age ? <span>{p.age}</span> : null}</div>
              <strong>{p.author}</strong>
              <p>{p.text}</p>
              <span className="tl-social-stats">{p.stats}</span>
              <div className="tl-social-links">
                {p.story ? <Link href={p.story.href}><strong>{copy.why}</strong>{p.story.term}</Link> : null}
                <a href={p.url} target="_blank" rel="noopener noreferrer nofollow ugc">{copy.open}</a>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="tl-note">{copy.empty}</p>}
        </>
      ) : null}
      <p className="tl-note" style={{ fontSize: 13 }}>{copy.source}</p>
    </section>
  );
}

function Thumb({ v, big }: { v: YouTubeVideo; big?: boolean }) {
  return (
    <a href={v.url} target="_blank" rel="noopener noreferrer" aria-label={`Watch: ${v.title}`} className="tl-yt-thumb">
      {v.thumb ? <Image src={v.thumb} alt="" fill sizes={big ? "(max-width: 900px) 100vw, 60vw" : "170px"} /> : null}
      {big ? <span className="tl-yt-play tl-yt-play-lg"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg></span> : null}
      <span className={big ? "tl-yt-dur tl-yt-dur-lg" : "tl-yt-dur"}>{v.duration}</span>
    </a>
  );
}

function Videos({ videos, copy }: { videos: YouTubeVideo[]; copy: Copy }) {
  const [lead, ...rest] = videos;
  return (
    <div className="tl-yt">
      <h3 className="tl-yt-head"><span className="tl-yt-badge">YouTube</span>{copy.videos}</h3>
      <div className="tl-yt-grid">
        <article className="tl-yt-lead">
          <Thumb v={lead} big />
          <span className="tl-yt-rank">{copy.rank}</span>
          <h4><a href={lead.url} target="_blank" rel="noopener noreferrer">{lead.title}</a></h4>
          <span className="tl-social-stats">{lead.channel} · {lead.views} {copy.views}{lead.age ? ` · ${lead.age}` : ""}</span>
          {lead.story ? <Link href={lead.story.href} className="tl-yt-why"><strong>{copy.why}</strong>{lead.story.term}</Link> : null}
        </article>
        <ol className="tl-yt-list">
          {rest.map((v) => (
            <li key={v.id}>
              <Thumb v={v} />
              <span className="tl-yt-meta">
                <a href={v.url} target="_blank" rel="noopener noreferrer">{v.title}</a>
                <span className="tl-social-stats">{v.channel} · {v.views} {copy.views}</span>
                {v.story ? <Link href={v.story.href} className="tl-yt-read">{copy.read}</Link> : null}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
