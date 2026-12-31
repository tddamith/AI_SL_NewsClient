import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageChrome } from "@/components/public/PageChrome";
import { ArticleCard, Button, Fixtures, Media, PromoPanel, ScoreCard, SideNav, Ticker, TrendingList } from "@/components/trendline";
import type { FixtureEvent } from "@/components/trendline";
import { DAYS, SPORTS, sportByKey, sportCopy as t, type DayKey } from "@/content/sport";
import { getArticles, getTrending } from "@/lib/public-api";
import { searches } from "@/lib/si";
import { breadcrumbLd, collectionLd, listMetadata } from "@/lib/seo";
import { getSportBoard, type Game } from "@/lib/sports";
import { getSportTrends } from "@/lib/sport-trends";


/** Every filter variant points at the one canonical /sport page. */
export const sportMetadata: Metadata = listMetadata({ title: t.metaTitle, description: t.description, path: "/sport" });

const ev = (g: Game): FixtureEvent => ({
  home: { name: g.home.name, short: g.home.short, tone: sportByKey(g.sport)?.tone }, away: { name: g.away.name, short: g.away.short },
  league: g.league, status: g.status, clock: g.clock, time: g.time, day: g.status === "ft" ? "අද" : "", channel: g.channel,
  homeScore: g.status === "upcoming" ? undefined : g.home.score, awayScore: g.status === "upcoming" ? undefined : g.away.score,
});
const newsPath = (slug: string) => `/news/${slug}`;
const href = (sport: string, day: string) => { const q = new URLSearchParams(); if (sport !== "all") q.set("sport", sport); if (day !== "today") q.set("day", day); const s = q.toString(); return s ? `/sport?${s}` : "/sport"; };
const pill = (on: boolean) => ({ display: "inline-flex", alignItems: "center", gap: 8, minHeight: 44, padding: "0 16px", borderRadius: 0, font: "500 15px/1.4 var(--tl-font-sans)", textDecoration: "none", border: "1px solid var(--tl-rule)", background: on ? "var(--tl-ink)" : "transparent", color: on ? "var(--tl-paper)" : "var(--tl-ink)" }) as const;

async function Board({ q }: { q: { sport?: string; day?: string } }) {
  const sport = sportByKey(q.sport ?? "")?.key ?? "all";
  const day: DayKey = DAYS.find((d) => d.key === q.day)?.key ?? "today";
  const dayLabel = DAYS.find((d) => d.key === day)!.label;
  const [board, news, trending, st] = await Promise.all([getSportBoard(), getArticles({ category: "sports", page_size: 7 }), getTrending(), getSportTrends()]);

  const have = SPORTS.filter((s) => board.games.some((g) => g.sport === s.key));
  const sportName = sport === "all" ? "" : sportByKey(sport)?.label ?? "";
  const inSport = (g: Game) => sport === "all" || g.sport === sport;
  const live = board.games.filter((g) => g.status === "live");
  const liveShown = live.filter(inSport);
  const order = { live: 0, upcoming: 1, ft: 2 } as const;
  const groups = have.filter((s) => sport === "all" || s.key === sport).map((s) => ({ s, evs: board.games.filter((g) => g.sport === s.key && g.day === day).sort((a, b) => order[a.status] - order[b.status] || a.startsAt - b.startsAt) })).filter((x) => x.evs.length);
  const nfl = board.games.filter((g) => g.sport === "americanfootball");
  const nflUpcoming = nfl.filter((g) => g.status === "upcoming").slice(0, 8);

  const articles = news?.items ?? [];
  const lead = articles.find((a) => a.featured_image) ?? articles[0];
  const rest = articles.filter((a) => a !== lead);
  const apiTrends = (trending?.items ?? []).filter((i) => /sport|cricket|football|soccer|basketball|tennis|rugby/i.test(i.category ?? "")).slice(0, 5).map((i) => ({ title: i.keyword, meta: i.approx_traffic_label ? `${searches(i.approx_traffic_label)}` : undefined, href: `/search?q=${encodeURIComponent(i.keyword)}` }));
  const sportTrends = apiTrends.length ? apiTrends : st.trends.slice(0, 5).map((x) => ({ title: x.term, meta: `${x.sport} · ${searches(x.trafficLabel)}`, href: `/search?q=${encodeURIComponent(x.term)}` }));
  const players = st.players.slice(0, 6);
  const newsTrends = st.trends.slice(0, 8);
  const tickerLive = live.map((g) => ({ label: `${g.home.name} v ${g.away.name}`, value: `${g.home.score ?? ""}${typeof g.home.score === "number" ? `–${g.away.score}` : ""}`, suffix: ` ${g.clock}`, live: true, href: href(g.sport, "today") }));

  const ld = { "@context": "https://schema.org", "@graph": [collectionLd(t.title, "/sport", t.description, articles.map((a) => ({ name: a.headline, path: `/news/${a.slug}` }))), breadcrumbLd([{ name: "මුල් පිටුව", path: "/" }, { name: t.crumb }])] };

  return (
    <>
      <JsonLd data={ld} />
      <Breadcrumbs items={[{ name: t.crumb }]} />
      <section style={{ padding: "16px 0 8px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
        <div className="tl-stack" style={{ gap: 12 }}>
          <h1 className="tl-statement" style={{ fontSize: 64 }}>{t.heading} <span className="tl-em">{t.headingEm}</span></h1>
          <p className="tl-note" style={{ fontSize: 16 }}>{t.lede}</p>
        </div>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8, font: "600 14px/1.4 var(--tl-font-sans)" }}><span className="tl-dot" />{t.liveNow(live.length)}</span>
      </section>

      {tickerLive.length ? <div style={{ padding: "8px 0 0" }}><Ticker tone="sport" label={t.live} items={tickerLive} /></div> : null}
      {!board.ok ? <p className="tl-note" style={{ marginTop: 24 }}>{t.feedDown}</p> : null}

      <nav aria-label={t.choose} style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 28 }}>
        {[{ key: "all", label: t.all }, ...have].map((s) => {
          const n = live.filter((g) => s.key === "all" || g.sport === s.key).length;
          return (
            <Link key={s.key} href={href(s.key, day)} style={pill(s.key === sport)} aria-current={s.key === sport ? "page" : undefined} scroll={false}>
              {s.label}{n ? <span style={{ font: "600 11px/1.4 var(--tl-font-sans)", padding: "4px 6px", borderRadius: 0, background: "var(--tl-live)", color: "#fff" }}>{t.live} {n}</span> : null}
            </Link>
          );
        })}
      </nav>

      <div className="tl-split tl-split-rule" style={{ marginTop: 32 }}>
        <div className="tl-stack" style={{ gap: 48 }}>
          {lead ? (
            <section aria-labelledby="trend-sport-h" className="tl-stack">
              <div className="tl-section-head"><h2 id="trend-sport-h" className="tl-section-title">{t.trendingH} <span className="tl-em">{t.trendingEm}</span></h2><Button variant="link" href="/category/sport">{t.allNews}</Button></div>
              <article className="tl-lead-box" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) minmax(0, 1fr)", gap: 28, alignItems: "start", border: "2px solid var(--tl-ink)", padding: 24 }}>
                <Link href={newsPath(lead.slug)} aria-label={lead.headline} style={{ display: "block" }}><Media src={lead.featured_image?.url} alt={lead.featured_image?.alt ?? lead.headline} ratio="16 / 9" /></Link>
                <div className="tl-stack" style={{ gap: 12 }}>
                  <span className="tl-kicker tl-kicker-sport" style={{ alignSelf: "start" }}>{lead.category}</span>
                  <Link href={newsPath(lead.slug)} style={{ font: "600 30px/1.4 var(--tl-font-display)", textDecoration: "none" }}>{lead.headline}</Link>
                  {lead.excerpt ? <p className="tl-note">{lead.excerpt}</p> : null}
                  {rest.length ? <ul aria-label={t.moreNews} style={{ listStyle: "none", margin: "4px 0 0", padding: 0 }}>{rest.slice(0, 2).map((m) => <li key={m.slug} style={{ padding: "10px 0", borderTop: "1px solid var(--tl-rule-soft)", font: "400 15px/1.4 var(--tl-font-sans)" }}><Link href={newsPath(m.slug)} style={{ textDecoration: "none" }}>{m.headline}</Link></li>)}</ul> : null}
                </div>
              </article>
              {rest.length > 2 ? (
                <div className="tl-grid-2">
                  {rest.slice(2, 4).map((a) => (
                    <article key={a.slug} className="tl-stack" style={{ gap: 10, borderTop: "1px solid var(--tl-ink)", paddingTop: 14 }}>
                      <Link href={newsPath(a.slug)} aria-label={a.headline} style={{ display: "block" }}><Media src={a.featured_image?.url} alt={a.featured_image?.alt ?? a.headline} ratio="3 / 2" /></Link>
                      <Link href={newsPath(a.slug)} style={{ font: "600 22px/1.4 var(--tl-font-display)", textDecoration: "none" }}>{a.headline}</Link>
                    </article>
                  ))}
                </div>
              ) : null}
            </section>
          ) : null}

          {newsTrends.length ? (
            <section aria-labelledby="sn-h" className="tl-stack">
              <div className="tl-section-head"><h2 id="sn-h" className="tl-section-title">{t.newsH} <span className="tl-em">{t.newsEm}</span></h2><span className="tl-note" style={{ fontSize: 13 }}>{t.newsSub}</span></div>
              <div className="tl-stack" style={{ gap: 20 }}>
                {newsTrends.map((x) => (
                  <ArticleCard key={x.term} variant="row" mediaEnd tone="sport" kicker={`${x.sport} · ${x.term}`} title={x.news[0].title} href={x.news[0].href} image={x.image || x.news[0].image} imageAlt={x.term} date={`${x.news[0].source} · ${searches(x.trafficLabel)} · ${x.country}`} />
                ))}
              </div>
            </section>
          ) : null}

          {players.length ? (
            <section aria-labelledby="pl-h" className="tl-stack">
              <div className="tl-section-head"><h2 id="pl-h" className="tl-section-title">{t.playersH} <span className="tl-em">{t.playersEm}</span></h2><span className="tl-note" style={{ fontSize: 13 }}>{t.playersSub}</span></div>
              <ol className="tl-grid-2" style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {players.map((p, i) => (
                  <li key={p.term} className="tl-stack" style={{ gap: 10, borderTop: "1px solid var(--tl-ink)", paddingTop: 14 }}>
                    <Link href={p.news[0].href} aria-label={p.news[0].title} style={{ display: "block" }}><Media src={p.image || p.news[0].image} alt={p.term} ratio="3 / 2" /></Link>
                    <p style={{ margin: 0, font: "600 12px/1.4 var(--tl-font-sans)", color: "var(--tl-brand-ink)" }}>#{i + 1} · {p.sport} <span style={{ fontWeight: 400, color: "var(--tl-ink-muted)" }}>· {searches(p.trafficLabel)} · {p.country}</span></p>
                    <Link href={`/search?q=${encodeURIComponent(p.term)}`} style={{ font: "600 24px/1.4 var(--tl-font-display)", textDecoration: "none" }}>{p.term}</Link>
                    <Link href={p.news[0].href} style={{ font: "400 15px/1.4 var(--tl-font-sans)", textDecoration: "none" }}>{p.news[0].title} <span style={{ color: "var(--tl-ink-muted)" }}>· {p.news[0].source}</span></Link>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <section aria-labelledby="live-h" className="tl-stack">
            <div className="tl-section-head"><h2 id="live-h" className="tl-section-title">{t.liveH} <span className="tl-em">{t.liveEm}</span></h2><span className="tl-note" style={{ fontSize: 13 }}>{t.updated(board.updated)}</span></div>
            {liveShown.length ? (
              <div className="tl-score-grid">
                {liveShown.map((g) => <ScoreCard key={`${g.sport}${g.id}`} league={g.league} status="live" minute={g.clock} home={g.home} away={g.away} note={g.note} />)}
              </div>
            ) : <p className="tl-note" style={{ padding: 24, border: "1px dashed var(--tl-rule)" }}>{t.noLive(sportName)}</p>}
          </section>

          <section aria-labelledby="tt-h" className="tl-stack">
            <div className="tl-section-head">
              <h2 id="tt-h" className="tl-section-title">{t.ttH} <span className="tl-em">{t.ttEm}</span></h2>
              <div role="group" aria-label={t.chooseDay} style={{ display: "inline-flex", border: "1px solid var(--tl-rule)", borderRadius: 0, padding: 3 }}>
                {DAYS.map((d) => <Link key={d.key} href={href(sport, d.key)} scroll={false} aria-current={d.key === day ? "true" : undefined} style={{ minHeight: 38, display: "inline-flex", alignItems: "center", padding: "0 14px", borderRadius: 0, font: "500 14px/1.4 var(--tl-font-sans)", textDecoration: "none", background: d.key === day ? "var(--tl-brand)" : "transparent", color: d.key === day ? "var(--tl-on-brand)" : "var(--tl-ink)" }}>{d.label}</Link>)}
              </div>
            </div>
            {groups.map(({ s, evs }) => (
              <div key={s.key} className="tl-stack" style={{ gap: 12 }}>
                <h3 style={{ margin: 0, font: "600 13px/1.4 var(--tl-font-sans)" }}>{s.label} <span style={{ fontWeight: 400, color: "var(--tl-ink-muted)" }}>· {t.games(evs.length)}</span></h3>
                <Fixtures highlight={s.label} title={dayLabel} events={evs.map(ev)} />
              </div>
            ))}
            {!groups.length ? <p className="tl-note" style={{ padding: 24, border: "1px dashed var(--tl-rule)" }}>{t.noFixtures(sportName, dayLabel)}</p> : null}
          </section>

          {nfl.length && (sport === "all" || sport === "americanfootball") ? (
            <section aria-labelledby="nfl-h" className="tl-stack">
              <div className="tl-section-head"><h2 id="nfl-h" className="tl-section-title">{t.nflH} <span className="tl-em">{t.nflEm}</span></h2><Button variant="link" href={href("americanfootball", "today")}>{t.nflAll}</Button></div>
              <div style={{ display: "grid", gridTemplateColumns: board.standings.length ? "minmax(0, 1fr) minmax(0, 1fr)" : "minmax(0, 1fr)", gap: 28, alignItems: "start" }}>
                <div className="tl-stack">
                  <h3 style={{ margin: 0, font: "600 13px/1.4 var(--tl-font-sans)" }}>{t.nflScores}</h3>
                  {nfl.filter((g) => g.status !== "upcoming" && g.day === "today").slice(0, 4).map((g) => <ScoreCard key={g.id} league={g.league} status={g.status} minute={g.clock} home={g.home} away={g.away} note={g.note} />)}
                </div>
                {board.standings.length ? (
                  <div className="tl-stack">
                    <h3 style={{ margin: 0, font: "600 13px/1.4 var(--tl-font-sans)" }}>{t.nflStandings}</h3>
                    <table style={{ width: "100%", borderCollapse: "collapse", font: "400 15px/1.4 var(--tl-font-sans)" }}>
                      <thead><tr style={{ textAlign: "left", borderBottom: "2px solid var(--tl-ink)" }}><th scope="col" style={{ padding: "10px 0", fontSize: 12 }}>{t.team}</th><th scope="col" style={{ padding: "10px 8px", fontSize: 12, textAlign: "right" }}>{t.w}</th><th scope="col" style={{ padding: "10px 8px", fontSize: 12, textAlign: "right" }}>{t.l}</th><th scope="col" style={{ padding: "10px 0 10px 8px", fontSize: 12, textAlign: "right" }}>{t.pct}</th></tr></thead>
                      <tbody>{board.standings.map((r) => <tr key={r.team} style={{ borderBottom: "1px solid var(--tl-rule-soft)" }}><td style={{ padding: "12px 0", fontWeight: 600 }}>{r.team}</td><td style={{ padding: "12px 8px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{r.w}</td><td style={{ padding: "12px 8px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{r.l}</td><td style={{ padding: "12px 0 12px 8px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{r.pct}</td></tr>)}</tbody>
                    </table>
                  </div>
                ) : null}
              </div>
              {nflUpcoming.length ? <Fixtures highlight="NFL" title={t.nflNext} events={nflUpcoming.map((g) => ({ ...ev(g), day: g.day === "today" ? "අද" : g.day === "tomorrow" ? "හෙට" : "සති අන්තය" }))} /> : null}
            </section>
          ) : null}
        </div>

        <aside className="tl-stack" aria-label="පැති තීරුව" style={{ gap: 32 }}>
          {have.length ? <SideNav title={t.sidebar} badges items={have.map((s) => { const n = live.filter((g) => g.sport === s.key).length; return { label: s.label, short: s.short, tone: s.tone, meta: n ? `${t.live} ${n}` : "", href: href(s.key, day), active: s.key === sport }; })} /> : null}
          {sportTrends.length ? <TrendingList ranked highlight={t.searchedH[0]} title={t.searchedH[1]} items={sportTrends} /> : null}
          <PromoPanel tone="sport" title={t.promo.title} text={t.promo.text} cta={t.promo.cta} href="/#subscribe" />
        </aside>
      </div>
      <p className="tl-note" style={{ marginTop: 32, fontSize: 12 }}>{t.note}</p>
    </>
  );
}

/** /sport (P7): live scores, today/tomorrow/weekend timetable, sport news and trends. Filters are URL-driven (?sport=&day=, rewritten to sport/view/…) so every view is a link and static HTML. */
export function SportView({ sport, day }: { sport?: string; day?: string }) {
  return (
    <PageChrome active="/sport">
      <Board q={{ sport, day }} />
    </PageChrome>
  );
}
