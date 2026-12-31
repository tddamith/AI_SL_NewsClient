import type { Metadata } from "next";
import { PageChrome } from "@/components/public/PageChrome";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArticleCard, Media, SubscribeForm, TrendingList } from "@/components/trendline";
import { site } from "@/config/site";
import { publicCopy } from "@/content/public";
import { listMetadata, withTrending } from "@/lib/seo";
import { searches } from "@/lib/si";
import { getCategoryFeed } from "@/lib/category-feed";

const hub = publicCopy.hubs.entertainment;
const crumb = "විනෝදාස්වාදය";
const muted = { color: "var(--tl-ink-muted)" } as const;

export async function generateMetadata(): Promise<Metadata> {
  const f = await getCategoryFeed("entertainment");
  return listMetadata({ title: hub.title, description: withTrending(hub.description, f.featured.map((t) => t.term)), path: "/entertainment" , noindex: !f.trends.length });
}

/** /entertainment (Phase 7). Data: lib/category-feed.ts (collector API, category "entertainment"). */
export default async function EntertainmentPage() {
  const f = await getCategoryFeed("entertainment");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", "@id": `${site.url}/entertainment`, url: `${site.url}/entertainment`, name: hub.title, dateModified: f.updatedAt, isPartOf: { "@id": `${site.url}/#website` },
        mainEntity: { "@type": "ItemList", itemListElement: f.trends.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.term })) } },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "මුල් පිටුව", item: site.url }, { "@type": "ListItem", position: 2, name: crumb }] },
    ],
  };

  return (
    <PageChrome active="/entertainment">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ name: crumb }]} />
          <section style={{ padding: "16px 0 8px", display: "flex", flexDirection: "column", gap: 12 }}>
            <h1 className="tl-statement" style={{ fontSize: 64 }}>{hub.heading} <span className="tl-em">{hub.em}</span></h1>
            <p style={{ margin: 0, maxWidth: 720, font: "400 18px/1.5 var(--tl-font-sans)", ...muted }}>මිනිසුන් සොයන චිත්‍රපට, ටෙලිනාට්‍ය, සංගීතය සහ කලාකරුවන්.</p>
          </section>

          {f.featured.length === 0 ? (
            <p style={{ margin: "32px 0", font: "400 16px/1.5 var(--tl-font-sans)", ...muted }}>විනෝදාස්වාද ප්‍රවණතා තවම රැස් කර නැත. ඊළඟ යාවත්කාලීන කිරීමෙන් පසු මෙම පිටුව පිරෙනු ඇත.</p>
          ) : (
            <>
              <section className="tl-section" aria-labelledby="te-h" style={{ marginTop: 24 }}>
                <div className="tl-section-head"><h2 id="te-h" className="tl-section-title">විනෝදාස්වාද <span className="tl-em">ප්‍රවණතා</span></h2></div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 32, alignItems: "start" }}>
                  {f.featured.map((t, i) => (
                    <article key={t.term} style={{ display: "flex", flexDirection: "column", gap: 12, ...(i === 0 ? { border: "2px solid var(--tl-ink)", padding: 24, gridColumn: "span 2" } : { borderTop: "1px solid var(--tl-ink)", paddingTop: 16 }) }}>
                      <a href={t.top.url} target="_blank" rel="noopener noreferrer" aria-label={t.top.title} style={{ display: "block" }}><Media src={t.image} alt={t.term} ratio={i === 0 ? "16 / 9" : "3 / 2"} /></a>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, font: "400 14px/1.4 var(--tl-font-sans)", ...muted }}>
                        <span className="tl-kicker tl-kicker-trend">විනෝදාස්වාද අංක {i + 1}</span>
                        <strong style={{ color: "var(--tl-ink)", fontWeight: 600 }}>{searches(t.traffic)}</strong>
                        <span>· {t.term}</span>
                      </div>
                      <a href={t.top.url} target="_blank" rel="noopener noreferrer" style={{ font: i === 0 ? "600 32px/1.4 var(--tl-font-display)" : "600 22px/1.4 var(--tl-font-display)", textDecoration: "none" }}>{t.top.title}</a>
                      <span style={{ font: "400 13px/1.4 var(--tl-font-sans)", ...muted }}>{t.top.source}</span>
                      {t.more.length ? (
                        <ul aria-label={`තවත් පුවත්: ${t.term}`} style={{ listStyle: "none", margin: 0, padding: 0 }}>
                          {t.more.map((m) => (
                            <li key={m.url} style={{ padding: "10px 0", borderTop: "1px solid var(--tl-rule-soft)", font: "400 15px/1.4 var(--tl-font-sans)" }}>
                              <a href={m.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>{m.title}</a> <span style={muted}>· {m.source}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </article>
                  ))}
                </div>
              </section>

              <div className="tl-split tl-split-rule" style={{ marginTop: 48 }}>
                <section aria-labelledby="ln-h" className="tl-stack">
                  <div className="tl-section-head"><h2 id="ln-h" className="tl-section-title">නවතම <span className="tl-em">විනෝදාස්වාද පුවත්</span></h2></div>
                  {f.latest.map((a) => <ArticleCard key={a.href} {...a} />)}
                </section>
                <aside className="tl-stack" aria-label="පැති තීරුව" style={{ gap: 32 }}>
                  <TrendingList ranked highlight="වැඩිපුරම" title="කියවූ පුවත්" items={f.mostRead} />
                  <div id="subscribe"><SubscribeForm id="sub-ent" title="සති අන්තයට" text="බලන්න, කියවන්න සහ අහන්න දේවල්. සෑම සිකුරාදා දිනකම." cta={publicCopy.trendingWorld.subscribe.cta} /></div>
                </aside>
              </div>
            </>
          )}
    </PageChrome>
  );
}
