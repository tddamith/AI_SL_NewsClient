"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { inCountry } from "@/content/public";
import { before } from "@/lib/si";
import { Media } from "./Media";
import type { CountryTrend } from "./types";

/**
 * Local extension: the "more trends" rows of a country section. Shows `initial` rows, then reveals `batch` more each time
 * the reader scrolls near the end (IntersectionObserver), with a "Load more" button as the keyboard/no-observer path.
 * All rows arrive in the server render payload; nothing is fetched on scroll.
 */
export function TrendRows({ trends, name, initial, batch }: { trends: CountryTrend[]; name: string; initial: number; batch: number }) {
  const [visible, setVisible] = useState(initial);
  const sentinel = useRef<HTMLDivElement>(null);
  const hasMore = visible < trends.length;
  const more = useCallback(() => setVisible((v) => Math.min(v + batch, trends.length)), [batch, trends.length]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) more(); }, { rootMargin: "400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, more, visible]);

  return (
    <>
      <ol className="tl-trend-list" aria-label={`${inCountry(name)} තවත් ප්‍රවණතා`}>
        {trends.slice(0, visible).map((t) => {
          const top = t.news[0];
          return (
            <li key={t.term} className="tl-trend-row">
              {top ? <Link href={top.href} aria-label={t.term}><Media src={t.image || undefined} alt="" ratio="4 / 3" label={top.source} /></Link> : <a href={t.searchUrl} target="_blank" rel="noopener noreferrer" aria-label={t.term}><Media src={t.image || undefined} alt="" ratio="4 / 3" /></a>}
              <div className="tl-trend-body">
                <p className="tl-trend-term">{t.term}<span>· {before(t.ago)}</span></p>
                {top ? (
                  <>
                    <Link className="tl-trend-headline" href={top.href}>{top.title}</Link>
                    <span className="tl-trend-source">{top.source}</span>
                    {t.news.length > 1 ? (
                      <ul className="tl-trend-more" aria-label={`තවත් පුවත්: ${t.term}`}>
                        {t.news.slice(1).map((m) => <li key={m.href}><Link href={m.href}>{m.title}</Link> <span>· {m.source}</span></li>)}
                      </ul>
                    ) : null}
                  </>
                ) : (
                  <p className="tl-trend-empty">තවම පුවත් නොමැත · <a href={t.searchUrl} target="_blank" rel="noopener noreferrer">සෙවුම් ප්‍රතිඵල බලන්න</a></p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {hasMore ? (
        <div ref={sentinel} className="tl-trend-more-wrap">
          <button type="button" className="tl-btn tl-btn-outline" onClick={more}>තවත් පෙන්වන්න</button>
        </div>
      ) : null}
      <p className="sr-only" aria-live="polite">{`${inCountry(name)} ප්‍රවණතා ${trends.length + 1}න් ${Math.min(visible, trends.length) + 1}ක් පෙන්වයි`}</p>
    </>
  );
}
