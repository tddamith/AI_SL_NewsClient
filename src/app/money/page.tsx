import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { CurrencyConverter } from "@/components/public/CurrencyConverter";
import { PageChrome } from "@/components/public/PageChrome";
import { ArticleCard, Button, Media, SideNav, SubscribeForm, TrendingList } from "@/components/trendline";
import { MONEY_TOPICS, moneyCopy as t } from "@/content/money";
import { publicCopy } from "@/content/public";
import { getMarkets, getRates } from "@/lib/markets";
import { searches } from "@/lib/si";
import { getMoneyTrends } from "@/lib/money-trends";
import { getArticles } from "@/lib/public-api";
import { breadcrumbLd, collectionLd, listMetadata } from "@/lib/seo";

export const metadata: Metadata = listMetadata({ title: t.metaTitle, description: t.description, path: "/money" });

const small = { font: "400 12px/1.4 var(--tl-font-sans)", color: "var(--tl-ink-muted)" } as const;

/** /money (P7): live market prices, exchange-rate converter, trending money searches and money news. Every headline opens its own /news page. */
export default async function MoneyPage() {
  const [markets, rates, trends, api] = await Promise.all([getMarkets(), getRates(), getMoneyTrends(), getArticles({ category: "business", page_size: 8 })]);
  const lead = trends.slice(0, 2);
  const articles = api?.items ?? [];
  // Latest money news: published articles first, then the other stories behind today's money searches.
  const extra = trends.flatMap((x) => x.news.slice(lead.includes(x) ? 1 : 0, lead.includes(x) ? 3 : 1).map((n) => ({ ...n, topic: x.topic, image: n.image || x.image })));
  const latest = [
    ...articles.slice(0, 6).map((a) => ({ key: a.slug, kicker: a.category, title: a.headline, href: `/news/${a.slug}`, image: a.featured_image?.url, meta: a.excerpt })),
    ...extra.map((n) => ({ key: n.href, kicker: n.topic, title: n.title, href: n.href, image: n.image, meta: n.source })),
  ].filter((x, i, all) => all.findIndex((y) => y.title === x.title) === i).slice(0, 6);

  const ld = { "@context": "https://schema.org", "@graph": [collectionLd(t.metaTitle, "/money", t.description, latest.map((l) => ({ name: l.title, path: l.href }))), breadcrumbLd([{ name: "මුල් පිටුව", path: "/" }, { name: t.crumb }])] };

  return (
    <PageChrome active="/money">
      <JsonLd data={ld} />
      <Breadcrumbs items={[{ name: t.crumb }]} />
      <section className="tl-stack" style={{ padding: "16px 0 8px", gap: 12 }}>
        <h1 className="tl-statement" style={{ fontSize: 64 }}>{t.heading} <span className="tl-em">{t.headingEm}</span></h1>
        <p className="tl-note" style={{ maxWidth: 720, fontSize: 18 }}>{t.lede}</p>
      </section>

      <section aria-labelledby="mk-h" className="tl-stack" style={{ marginTop: 24, gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <h2 id="mk-h" style={{ margin: 0, font: "600 13px/1.4 var(--tl-font-sans)" }}>{t.marketsH}</h2>
          {markets.updated ? <span style={small}>{t.delayed(markets.updated)}</span> : null}
        </div>
        {markets.quotes.length ? (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", borderTop: "2px solid var(--tl-ink)", borderBottom: "1px solid var(--tl-rule-soft)" }}>
            {markets.quotes.map((m) => (
              <li key={m.symbol} style={{ padding: "16px 18px", borderRight: "1px solid var(--tl-rule-soft)", display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>{m.name}</span>
                <span style={{ font: "600 28px/1.4 var(--tl-font-display)", fontVariantNumeric: "tabular-nums" }}>{m.value}</span>
                <span style={{ font: "600 14px/1.4 var(--tl-font-sans)", fontVariantNumeric: "tabular-nums", color: m.up ? "var(--tl-brand-ink)" : "var(--tl-live)" }}><span aria-hidden="true">{m.up ? "▲" : "▼"}</span> <span className="tl-sr-only">{m.up ? t.up : t.down} </span>{m.changeLabel}</span>
              </li>
            ))}
          </ul>
        ) : <p className="tl-note">{t.marketsDown}</p>}
      </section>

      <div className="tl-split tl-split-rule" style={{ marginTop: 40 }}>
        <div className="tl-stack" style={{ gap: 48 }}>
          {lead.length ? (
            <section aria-labelledby="tm-h" className="tl-stack">
              <div className="tl-section-head"><h2 id="tm-h" className="tl-section-title">{t.trendH} <span className="tl-em">{t.trendEm}</span></h2></div>
              {lead.map((x, i) => (
                <article key={x.term} className="tl-lead-box" style={i === 0 ? { display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.2fr)", gap: 28, alignItems: "start", border: "2px solid var(--tl-ink)", padding: 24 } : { display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.2fr)", gap: 28, alignItems: "start", borderTop: "1px solid var(--tl-ink)", paddingTop: 20 }}>
                  <Link href={x.news[0].href} aria-label={x.news[0].title} style={{ display: "block" }}><Media src={x.image || x.news[0].image} alt={x.term} ratio="16 / 10" /></Link>
                  <div className="tl-stack" style={{ gap: 10 }}>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, font: "400 14px/1.4 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>
                      <span className="tl-kicker tl-kicker-trend">{t.rank(i + 1, x.country)}</span>
                      <strong style={{ color: "var(--tl-ink)", fontWeight: 600 }}>{searches(x.trafficLabel)}</strong>
                    </div>
                    <p style={{ margin: 0, font: "600 12px/1.4 var(--tl-font-sans)", color: "var(--tl-brand-ink)" }}>{x.term} <span style={{ fontWeight: 400, color: "var(--tl-ink-muted)" }}>· {publicCopy.trendArticle.liveDate(x.ago)}</span></p>
                    <Link href={x.news[0].href} style={{ font: "600 28px/1.4 var(--tl-font-display)", textDecoration: "none" }}>{x.news[0].title}</Link>
                    <span style={{ font: "400 13px/1.4 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>{x.news[0].source}</span>
                    {x.news.length > 1 ? (
                      <ul aria-label={`තවත් පුවත්: ${x.term}`} style={{ listStyle: "none", margin: "4px 0 0", padding: 0 }}>
                        {x.news.slice(1, 3).map((m) => <li key={m.href} style={{ padding: "10px 0", borderTop: "1px solid var(--tl-rule-soft)", font: "400 15px/1.4 var(--tl-font-sans)" }}><Link href={m.href} style={{ textDecoration: "none" }}>{m.title}</Link> <span style={{ color: "var(--tl-ink-muted)" }}>· {m.source}</span></li>)}
                      </ul>
                    ) : null}
                  </div>
                </article>
              ))}
            </section>
          ) : null}

          {rates ? (
            <section aria-labelledby="cv-h" className="tl-stack">
              <div className="tl-section-head"><h2 id="cv-h" className="tl-section-title">{t.convH} <span className="tl-em">{t.convEm}</span></h2><span style={small}>{t.convSource}{rates.updated ? ` · ${rates.updated}` : ""}</span></div>
              <CurrencyConverter rates={rates.rates} />
            </section>
          ) : null}

          {latest.length ? (
            <section aria-labelledby="lm-h" className="tl-stack">
              <div className="tl-section-head"><h2 id="lm-h" className="tl-section-title">{t.newsH} <span className="tl-em">{t.newsEm}</span></h2><Button variant="link" href="/category/money">{t.newsAll}</Button></div>
              {latest.map((l) => <ArticleCard key={l.key} variant="row" mediaEnd kicker={l.kicker} title={l.title} href={l.href} image={l.image} imageAlt={l.title} excerpt={l.meta} />)}
              <div><Button variant="outline" href="/category/money">{t.newsMore}</Button></div>
            </section>
          ) : null}
        </div>

        <aside className="tl-stack" aria-label="පැති තීරුව" style={{ gap: 32 }}>
          <SideNav title={t.topics} items={MONEY_TOPICS.map((m) => ({ label: m.label, href: `/search?q=${encodeURIComponent(m.q)}` }))} />
          {trends.length ? <TrendingList ranked highlight={t.searched[0]} title={t.searched[1]} items={trends.slice(0, 5).map((x) => ({ title: x.term, meta: `${x.topic} · ${searches(x.trafficLabel)}`, href: x.news[0].href }))} /> : null}
          <div id="subscribe"><SubscribeForm id="sub-money" title={t.subscribe.title} text={t.subscribe.text} cta={t.subscribe.cta} /></div>
        </aside>
      </div>
      <p className="tl-note" style={{ marginTop: 32, fontSize: 12 }}>{t.disclaimer}</p>
    </PageChrome>
  );
}
