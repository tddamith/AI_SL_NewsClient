import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { Highlight } from "@/components/public/Highlight";
import { PageChrome } from "@/components/public/PageChrome";
import { SearchBox } from "@/components/public/SearchBox";
import { Pagination } from "@/components/public/Pagination";
import { Media, SideNav } from "@/components/trendline";
import { countries as tracked } from "@/content/countries";
import { publicCopy as t } from "@/content/public";
import { fmtDate } from "@/lib/format";
import { searches } from "@/lib/si";
import { getTrendingGroups } from "@/lib/trending-groups";
import { runSearch, type DateKey, type SearchType } from "@/lib/search";
import { parsePage } from "@/lib/seo";

type Props = { searchParams: Promise<{ q?: string; page?: string; type?: string; country?: string; date?: string }> };

/** Search results are thin, user-specific pages: never indexed, canonical is the plain /search. */
export const metadata: Metadata = { title: t.search.title, description: t.search.description, alternates: { canonical: "/search" }, robots: { index: false, follow: true } };

const clean = (q: string | undefined) => (q ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
const TYPES: SearchType[] = ["all", "news", "trends", "countries"];
const label = { fontSize: 12, fontWeight: 600, color: "var(--tl-brand-ink)" } as const;
const tab = (on: boolean) => ({ display: "inline-flex", alignItems: "center", minHeight: 40, padding: "0 14px", borderRadius: 2, textDecoration: "none", font: "500 14px/1.4 var(--tl-font-sans)", ...(on ? { background: "var(--tl-ink)", color: "var(--tl-paper)" } : { border: "1px solid var(--tl-rule)" }) }) as const;

async function Results({ searchParams }: Props) {
  const sp = await searchParams;
  const q = clean(sp.q);
  const page = parsePage(sp.page);
  const type = (TYPES.find((x) => x === sp.type) ?? "all") as SearchType;
  const country = tracked.find((c) => c.code.toLowerCase() === (sp.country ?? "").toLowerCase())?.code;
  const date = (t.search.dates.find((d) => d.key === sp.date)?.key ?? "any") as DateKey;
  const [r, landing] = await Promise.all([q ? runSearch(q, { type, page, country, date }) : null, getTrendingGroups()]);

  const url = (o: { type?: string; country?: string | null; date?: string; page?: number } = {}) => {
    const p = new URLSearchParams({ q });
    const ty = o.type ?? type, co = o.country === undefined ? country : o.country ?? undefined, da = o.date ?? date;
    if (ty !== "all") p.set("type", ty);
    if (co) p.set("country", co.toLowerCase());
    if (da !== "any") p.set("date", da);
    if (o.page && o.page > 1) p.set("page", String(o.page));
    return `/search?${p}`;
  };

  const showStories = type === "all" || type === "news";
  const showTrends = type === "all" || type === "trends";
  const showCountries = type === "all" || type === "countries";
  const total = r ? (showStories ? r.storyTotal : 0) + (type === "trends" ? r.trends.length : 0) + (showCountries ? r.countries.length : 0) : 0;
  const count = t.search.count(total, q);
  const top = r?.trends[0];
  const relatedList = r?.related.length ? r.related : [];

  return (
    <>
      <Breadcrumbs items={[{ name: t.search.title }]} />
      <section className="tl-stack" style={{ padding: "16px 0 8px", gap: 16, maxWidth: 880 }}>
        <h1 className="tl-statement" style={{ fontSize: 56 }}>{t.search.title}</h1>
        <SearchBox defaultValue={q} label={t.search.label} placeholder={t.search.placeholder} button={t.search.button} hidden={{ ...(type !== "all" ? { type } : {}), ...(country ? { country: country.toLowerCase() } : {}), ...(date !== "any" ? { date } : {}) }} />
        {q ? <p className="tl-note" role="status"><strong style={{ color: "var(--tl-ink)" }}>{count.n}</strong>{count.rest}</p> : <p className="tl-note">{t.search.prompt}</p>}
      </section>

      {q ? (
        <>
          <nav aria-label="ප්‍රතිඵල වර්ගය" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
            {TYPES.map((x) => <Link key={x} href={url({ type: x })} aria-current={x === type ? "page" : undefined} style={tab(x === type)}>{t.search.tabs[x === "all" ? "all" : x === "news" ? "news" : x === "trends" ? "trends" : "countries"]}</Link>)}
          </nav>
          <div className="tl-split tl-split-rule" style={{ marginTop: 32 }}>
            <section className="tl-stack" aria-label="සෙවුම් ප්‍රතිඵල">
              {showTrends && top ? (
                <div style={{ padding: "18px 20px", background: "var(--tl-paper-raised)", display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={{ ...label }}>{t.search.trending}</span>
                  <Link href={top.href} style={{ font: "500 22px/1.4 var(--tl-font-display)", textDecoration: "none" }}><Highlight text={top.term} q={q} /> · {t.search.trendIn(top.country, searches(top.trafficLabel))}</Link>
                  <span className="tl-note" style={{ fontSize: 14 }}>{t.search.trendMore(top.country)}</span>
                </div>
              ) : null}
              {type === "trends" ? r!.trends.map((x) => (
                <article key={x.code + x.term} style={{ padding: "16px 0", borderTop: "1px solid var(--tl-rule-soft)", display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={label}>{x.country}</span>
                  <Link href={x.href} style={{ font: "500 22px/1.4 var(--tl-font-display)", textDecoration: "none" }}><Highlight text={x.term} q={q} /></Link>
                  <span className="tl-note" style={{ fontSize: 14 }}>{searches(x.trafficLabel)} · <Link href={`/search?q=${encodeURIComponent(x.term)}`}>“{x.term}” සොයන්න</Link></span>
                </article>
              )) : null}
              {showCountries && (type === "countries" || r!.countries.length) ? r!.countries.map((c) => (
                <article key={c.code} style={{ padding: "16px 0", borderTop: "1px solid var(--tl-rule-soft)", display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={label}>රට</span>
                  <Link href={c.href} style={{ font: "500 22px/1.4 var(--tl-font-display)", textDecoration: "none" }}><Highlight text={c.name} q={q} /></Link>
                  <span className="tl-note" style={{ fontSize: 14 }}><Link href={c.href}>පුවත්</Link> · <Link href={`/trending/${c.code.toLowerCase()}`}>සෙවුම් ප්‍රවණතා</Link></span>
                </article>
              )) : null}
              {showStories ? r!.stories.map((s) => (
                <article key={s.key} style={{ display: "grid", gridTemplateColumns: "160px minmax(0, 1fr)", gap: 20, padding: "20px 0", borderTop: "1px solid var(--tl-rule-soft)" }}>
                  <Link href={s.href} aria-label={s.title} style={{ display: "block" }}><Media src={s.image} alt="" ratio="3 / 2" /></Link>
                  <div className="tl-stack" style={{ gap: 8 }}>
                    <span style={label}>{s.kicker}</span>
                    <Link href={s.href} style={{ font: "500 22px/1.4 var(--tl-font-display)", textDecoration: "none" }}><Highlight text={s.title} q={q} /></Link>
                    <span className="tl-note" style={{ fontSize: 15 }}><Highlight text={s.excerpt} q={q} /></span>
                    {s.date ? <span className="tl-note" style={{ fontSize: 13 }}>{fmtDate(s.date)}</span> : null}
                  </div>
                </article>
              )) : null}
              {total === 0 ? <p className="tl-note" role="status">{t.search.empty(q)}</p> : null}
              {showStories ? <Pagination path={url().replace(/&?page=\d+/, "")} page={page} pages={r!.pages} /> : null}
            </section>

            <aside className="tl-stack" aria-label="ප්‍රතිඵල පෙරන්න" style={{ gap: 32 }}>
              {relatedList.length ? (
                <section className="tl-stack" style={{ gap: 12 }}>
                  <h2 className="tl-sidenav-title" style={{ margin: 0 }}>{t.search.related}</h2>
                  <ul aria-label={t.search.related} className="tl-chip-row">
                    {relatedList.map((x) => <li key={x.code + x.term}><Link className="tl-chip-link" href={`/search?q=${encodeURIComponent(x.term)}`}>{x.term}<span className="tl-chip-tag">{x.code}</span></Link></li>)}
                  </ul>
                </section>
              ) : null}
              <SideNav title={t.search.country} items={[{ label: t.search.allCountries, href: url({ country: null, page: 1 }), active: !country }, ...tracked.map((c) => ({ label: c.name, href: url({ country: c.code }), active: c.code === country }))]} />
              <SideNav title={t.search.date} items={t.search.dates.map((d) => ({ label: d.label, href: url({ date: d.key }), active: d.key === date }))} />
            </aside>
          </div>
        </>
      ) : null}

      {!q || total === 0 ? (
        <div className="tl-stack" style={{ gap: 40, marginTop: 40 }}>
          {landing.keywords.length ? (
            <section aria-labelledby="tk-h" className="tl-stack" style={{ gap: 12 }}>
              <h2 id="tk-h" className="tl-sidenav-title" style={{ margin: 0 }}>{t.search.topKeywords}</h2>
              <ul aria-label={t.search.topKeywords} className="tl-chip-row">
                {landing.keywords.map((k, i) => <li key={k.code + k.term}><Link className="tl-chip-link" href={`/search?q=${encodeURIComponent(k.term)}`}><span aria-hidden="true" style={{ color: "var(--tl-ink-muted)", fontSize: 12 }}>{i + 1}</span>{k.term}<span className="tl-chip-tag">{k.trafficLabel}</span></Link></li>)}
              </ul>
            </section>
          ) : null}
          {landing.groups.length ? (
            <section aria-labelledby="tg-h" className="tl-stack" style={{ gap: 28 }}>
              <div className="tl-section-head"><h2 id="tg-h" className="tl-section-title">{t.search.topArticles[0]} <span className="tl-em">{t.search.topArticles[1]}</span></h2></div>
              <div className="tl-grid-2" style={{ gap: 40 }}>
                {landing.groups.map((g) => (
                  <section key={g.slug} aria-label={g.name} className="tl-stack" style={{ gap: 0 }}>
                    <h3 style={{ margin: 0, paddingBottom: 10, borderBottom: "2px solid var(--tl-ink)", display: "flex", justifyContent: "space-between", alignItems: "baseline", font: "600 13px/1.4 var(--tl-font-sans)" }}>{g.name}<Link href={`/category/${g.slug}`} style={{ fontWeight: 400, fontSize: 13 }}>සියල්ල</Link></h3>
                    <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
                      {g.items.map((it) => (
                        <li key={it.href} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 96px", gap: 14, padding: "14px 0", borderBottom: "1px solid var(--tl-rule-soft)" }}>
                          <div className="tl-stack" style={{ gap: 6 }}>
                            <Link href={it.href} style={{ font: "500 17px/1.4 var(--tl-font-display)", textDecoration: "none" }}>{it.title}</Link>
                            <span className="tl-note" style={{ fontSize: 12 }}>{it.trafficLabel ? `${it.term} · ${searches(it.trafficLabel)} · ${it.country}` : it.source}</span>
                          </div>
                          <Media src={it.image} alt="" ratio="3 / 2" />
                        </li>
                      ))}
                    </ol>
                  </section>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

export default function SearchPage({ searchParams }: Props) {
  return <PageChrome><Suspense fallback={<p className="tl-note" style={{ marginTop: 24 }}>…</p>}><Results searchParams={searchParams} /></Suspense></PageChrome>;
}
