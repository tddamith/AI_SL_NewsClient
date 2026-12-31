import type { Metadata } from "next";
import Link from "next/link";
import { PageChrome } from "@/components/public/PageChrome";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArticleCard, HeroCard, SubscribeForm, TrendingList } from "@/components/trendline";
import { site } from "@/config/site";
import { publicCopy } from "@/content/public";
import { listMetadata, withTrending } from "@/lib/seo";
import { getCategoryFeed } from "@/lib/category-feed";

const hub = publicCopy.hubs.tech;
const crumb = "තාක්ෂණය";

export async function generateMetadata(): Promise<Metadata> {
  const f = await getCategoryFeed("technology");
  return listMetadata({ title: hub.title, description: withTrending(hub.description, f.trends.slice(0, 3).map((t) => t.term)), path: "/tech" , noindex: !f.trends.length });
}

/** /tech · Tech, explained (Phase 7). Data: lib/category-feed.ts (collector API, category "technology"). */
export default async function TechPage() {
  const f = await getCategoryFeed("technology");
  const empty = f.trends.length === 0;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", "@id": `${site.url}/tech`, url: `${site.url}/tech`, name: hub.title, dateModified: f.updatedAt, isPartOf: { "@id": `${site.url}/#website` },
        mainEntity: { "@type": "ItemList", itemListElement: f.trends.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.term })) } },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "මුල් පිටුව", item: site.url }, { "@type": "ListItem", position: 2, name: crumb }] },
    ],
  };

  return (
    <PageChrome active="/tech">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ name: crumb }]} />
          <section style={{ padding: "16px 0 8px", display: "flex", flexDirection: "column", gap: 12 }}>
            <h1 className="tl-statement" style={{ fontSize: 64 }}>{hub.heading} <span className="tl-em">{hub.em}</span></h1>
            <p style={{ margin: 0, maxWidth: 720, font: "400 18px/1.5 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>මිනිසුන් සොයන දුරකථන, යෙදුම්, AI සහ ආරක්ෂාව පිළිබඳ පුවත් සහ ඒවායින් ඔබට ඇති බලපෑම.</p>
          </section>

          {empty ? (
            <p style={{ margin: "32px 0", font: "400 16px/1.5 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>තාක්ෂණ ප්‍රවණතා තවම රැස් කර නැත. ඊළඟ යාවත්කාලීන කිරීමෙන් පසු මෙම පිටුව පිරෙනු ඇත.</p>
          ) : (
            <>
              {f.lead ? (
                <div className="tl-lead-3" style={{ marginTop: 24 }}>
                  <div className="tl-col">{f.left.map((s) => <ArticleCard key={s.href} {...s} />)}</div>
                  <div className="tl-col"><HeroCard layout="center" tone="trend" kicker={f.lead.kicker} title="" emphasis={f.lead.emphasis} after={publicCopy.hero.after} excerpt={f.lead.excerpt} href={f.lead.href} cta={publicCopy.hero.cta} image={f.lead.image} imageAlt={f.lead.emphasis} /></div>
                  <div className="tl-col">{f.right.map((s) => <ArticleCard key={s.href} {...s} />)}</div>
                </div>
              ) : null}

              <section className="tl-section" aria-labelledby="tt-h">
                <div className="tl-section-head"><h2 id="tt-h" className="tl-section-title">තාක්ෂණ <span className="tl-em">ප්‍රවණතා</span></h2></div>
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

              <div className="tl-split tl-split-rule" style={{ marginTop: 48 }}>
                <section aria-labelledby="ln-h" className="tl-stack">
                  <div className="tl-section-head"><h2 id="ln-h" className="tl-section-title">නවතම <span className="tl-em">තාක්ෂණ පුවත්</span></h2></div>
                  {f.latest.map((a) => <ArticleCard key={a.href} {...a} />)}
                </section>
                <aside className="tl-stack" aria-label="පැති තීරුව" style={{ gap: 32 }}>
                  <TrendingList ranked highlight="වැඩිපුරම" title="කියවූ පුවත්" items={f.mostRead} />
                  <div id="subscribe"><SubscribeForm id="sub-tech" title="විනාඩි 5න් තාක්ෂණය" text="වැදගත්ම තාක්ෂණ පුවත් පහ. සෑම සිකුරාදා දිනකම." cta={publicCopy.trendingWorld.subscribe.cta} /></div>
                </aside>
              </div>
            </>
          )}
    </PageChrome>
  );
}
