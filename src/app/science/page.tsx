import type { Metadata } from "next";
import Link from "next/link";
import { PageChrome } from "@/components/public/PageChrome";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArticleCard, HeroCard, SubscribeForm, TrendingList } from "@/components/trendline";
import { site } from "@/config/site";
import { publicCopy } from "@/content/public";
import { listMetadata, withTrending } from "@/lib/seo";
import { scienceFaqs } from "@/content/science";
import { getCategoryFeed } from "@/lib/category-feed";

const hub = publicCopy.hubs.science;
const crumb = "විද්‍යාව";

export async function generateMetadata(): Promise<Metadata> {
  const f = await getCategoryFeed("science");
  return listMetadata({ title: hub.title, description: withTrending(hub.description, f.trends.slice(0, 3).map((t) => t.term)), path: "/science" });
}

/** /science (Phase 7). Data: lib/category-feed.ts (collector API, category "science"); Quick answers: content/science.ts. */
export default async function SciencePage() {
  const f = await getCategoryFeed("science");
  const side = [...f.left, ...f.right].slice(0, 4).map((s) => ({ ...s, variant: "compact" as const }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", "@id": `${site.url}/science`, url: `${site.url}/science`, name: hub.title, dateModified: f.updatedAt, isPartOf: { "@id": `${site.url}/#website` },
        mainEntity: { "@type": "ItemList", itemListElement: f.trends.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.term })) } },
      { "@type": "FAQPage", mainEntity: scienceFaqs.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "මුල් පිටුව", item: site.url }, { "@type": "ListItem", position: 2, name: crumb }] },
    ],
  };

  return (
    <PageChrome active="/science">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ name: crumb }]} />
          <section style={{ padding: "16px 0 8px", display: "flex", flexDirection: "column", gap: 12 }}>
            <h1 className="tl-statement" style={{ fontSize: 64 }}>{hub.heading} <span className="tl-em">{hub.em}</span></h1>
            <p style={{ margin: 0, maxWidth: 720, font: "400 18px/1.5 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>මිනිසුන් කුතුහලයෙන් සොයන අභ්‍යවකාශය, දේශගුණය සහ සොබාදහම පිළිබඳ පුවත් සරල සිංහලෙන්.</p>
          </section>

          {f.lead ? (
            <div className="tl-split tl-split-rule" style={{ marginTop: 24 }}>
              <HeroCard layout="split" tone="trend" kicker={f.lead.kicker} title="" emphasis={f.lead.emphasis} after={publicCopy.hero.after} excerpt={f.lead.excerpt} href={f.lead.href} cta={publicCopy.hero.cta} image={f.lead.image} imageAlt={f.lead.emphasis} />
              <div className="tl-stack">{side.map((s) => <ArticleCard key={s.href} {...s} />)}</div>
            </div>
          ) : (
            <p style={{ margin: "32px 0", font: "400 16px/1.5 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>විද්‍යා ප්‍රවණතා තවම රැස් කර නැත. ඊළඟ යාවත්කාලීන කිරීමෙන් පසු මෙම පිටුව පිරෙනු ඇත.</p>
          )}

          {f.trends.length ? (
            <section className="tl-section" aria-labelledby="ts-h">
              <div className="tl-section-head"><h2 id="ts-h" className="tl-section-title">විද්‍යා <span className="tl-em">ප්‍රවණතා</span></h2></div>
              <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "0 32px" }}>
                {f.trends.map((t) => (
                  <li key={t.rank + t.term} style={{ display: "grid", gridTemplateColumns: "36px minmax(0, 1fr)", gap: 10, padding: "16px 0", borderTop: "1px solid var(--tl-rule-soft)" }}>
                    <span aria-hidden="true" style={{ font: "500 26px/1.4 var(--tl-font-display)", color: "var(--tl-brand-ink)" }}>{t.rank}</span>
                    <span style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <Link href={t.href} style={{ font: "500 19px/1.4 var(--tl-font-display)", textDecoration: "none" }}>{t.term}</Link>
                      <span style={{ font: "400 13px/1.4 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>{t.meta}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <div className="tl-split tl-split-rule" style={{ marginTop: 48 }}>
            <div className="tl-stack" style={{ gap: 48 }}>
              <section aria-labelledby="qa-h" className="tl-stack">
                <div className="tl-section-head"><h2 id="qa-h" className="tl-section-title">ඉක්මන් <span className="tl-em">පිළිතුරු</span></h2></div>
                <div style={{ borderBottom: "1px solid var(--tl-rule-soft)" }}>
                  {scienceFaqs.map((q, i) => (
                    <details key={q.q} open={i === 0} style={{ borderTop: "1px solid var(--tl-rule-soft)" }}>
                      <summary style={{ minHeight: 56, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "14px 0", cursor: "pointer", font: "500 21px/1.4 var(--tl-font-display)", listStyle: "none" }}>{q.q}<span aria-hidden="true" style={{ font: "400 24px/1.4 var(--tl-font-sans)", color: "var(--tl-brand-ink)" }}>+</span></summary>
                      <p style={{ margin: "0 0 18px", maxWidth: 680, font: "400 17px/1.6 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>{q.a}</p>
                    </details>
                  ))}
                </div>
              </section>

              {f.latest.length ? (
                <section aria-labelledby="ls-h" className="tl-stack">
                  <div className="tl-section-head"><h2 id="ls-h" className="tl-section-title">නවතම <span className="tl-em">විද්‍යා පුවත්</span></h2></div>
                  {f.latest.map((a) => <ArticleCard key={a.href} {...a} />)}
                </section>
              ) : null}
            </div>

            <aside className="tl-stack" aria-label="පැති තීරුව" style={{ gap: 32 }}>
              {f.mostRead.length ? <TrendingList ranked highlight="වැඩිපුරම" title="කියවූ පුවත්" items={f.mostRead} /> : null}
              <div id="subscribe"><SubscribeForm id="sub-sci" title="සෙනසුරාදා විද්‍යාව" text="එක් විශාල අදහසක් සරලව. සෑම සෙනසුරාදා උදෑසනකම." cta={publicCopy.trendingWorld.subscribe.cta} /></div>
            </aside>
          </div>
    </PageChrome>
  );
}
