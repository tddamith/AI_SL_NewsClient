import type { Metadata } from "next";
import Link from "next/link";
import { PageChrome } from "@/components/public/PageChrome";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArticleCard, Button, CountryTrends, HeroCard, Media, SubscribeForm, TrendingList } from "@/components/trendline";
import { inCountry, publicCopy, whyTitle } from "@/content/public";
import { site } from "@/config/site";
import { LEAD_COUNTRY, LEAD_TRENDS_BATCH, LEAD_TRENDS_INITIAL } from "@/content/countries";
import { getCountryTrends } from "@/lib/country-trends";
import { getHomeFeed } from "@/lib/home-feed";
import { getSeoKeywords } from "@/lib/public-api";
import { topicHref } from "@/lib/topic-link";


export async function generateMetadata(): Promise<Metadata> {
  const [f, kws] = await Promise.all([getHomeFeed(), getSeoKeywords(12)]);
  const top = f.worldTrends.slice(0, 3).map((t) => t.term).join(", ");
  const lead = f.lead?.emphasis;
  return {
    title: { absolute: `${site.name}: ${site.tagline}` },
    description: `${lead ? `${whyTitle(lead)} ` : ""}${site.description}${top ? ` ${top}.` : ""}`,
    keywords: kws.map((k) => k.keyword),
    alternates: { canonical: "/" },
  };
}

/** Home "/" (Phase 7 · Homepage). Content comes from lib/home-feed.ts: the collector API first, the public Google Trends feed as fallback. */
export default async function HomePage() {
  const [f, countryTrends] = await Promise.all([getHomeFeed(), getCountryTrends()]);
  const countries = countryTrends.filter((ct) => ct.trends.length);
  const [, ...moreBreaking] = f.breaking; // the newest flagged story is the strip (SiteBanners)

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${site.url}/#website`, url: site.url, name: site.name, description: site.description, inLanguage: site.lang },
      { "@type": "Organization", "@id": `${site.url}/#org`, name: site.name, url: site.url, logo: { "@type": "ImageObject", url: `${site.url}/logo.png`, width: 512, height: 512 } },
      {
        "@type": "CollectionPage", "@id": `${site.url}/#home`, url: site.url, name: `${site.name}: ${site.tagline}`, dateModified: f.updatedAt, isPartOf: { "@id": `${site.url}/#website` },
      },
    ],
  };

  return (
    <PageChrome banner="big">
      <JsonLd data={jsonLd} />
        <h1 className="sr-only">{site.name}: {site.tagline}</h1>


          {moreBreaking.length ? (
            <section className="tl-section tl-breaking-more" aria-labelledby="breaking-h">
              <h2 id="breaking-h" className="tl-breaking-label">{publicCopy.breaking}</h2>
              <div className="tl-stack">{moreBreaking.map((b) => <ArticleCard key={b.href} {...b} />)}</div>
            </section>
          ) : null}
          {f.lead ? (
            <section className="tl-section" aria-labelledby="top-h">
              <div className="tl-section-head"><h2 id="top-h" className="tl-section-title">ප්‍රධාන <span className="tl-em">පුවත්</span></h2></div>
              <div className="tl-lead-3">
                <div className="tl-col">{f.left.map((s) => <ArticleCard key={s.href} {...s} />)}</div>
                <div className="tl-col">
                  <HeroCard layout="center" tone="trend" kicker={f.lead.kicker} title="" emphasis={f.lead.emphasis} after={publicCopy.hero.after} excerpt={f.lead.excerpt} href={f.lead.href} cta={publicCopy.hero.cta} image={f.lead.image} imageAlt={f.lead.emphasis} />
                </div>
                <div className="tl-col">{f.right.map((s) => <ArticleCard key={s.href} {...s} />)}</div>
              </div>
            </section>
          ) : null}

          <div className="tl-split tl-split-rule" style={{ marginTop: 24 }}>
            <section aria-labelledby="latest-h" className="tl-stack">
              {countries.map((ct) => ct.code === LEAD_COUNTRY
                ? <CountryTrends key={ct.code} data={ct} initial={LEAD_TRENDS_INITIAL} batch={LEAD_TRENDS_BATCH} />
                : <CountryTrends key={ct.code} data={ct} />)}
              <div className="tl-section-head"><h2 id="latest-h" className="tl-section-title">නවතම <span className="tl-em">පුවත්</span></h2><Button variant="link" href="/news">සියලු පුවත්</Button></div>
              {f.latest.map((s) => <ArticleCard key={s.href} {...s} />)}
              <div><Button variant="outline" href="/news">තවත් නවතම පුවත්</Button></div>
            </section>
            <aside className="tl-stack" aria-label="පැති තීරුව" style={{ gap: 32 }}>
              <TrendingList ranked highlight="වැඩිපුරම" title="කියවූ පුවත්" items={f.mostRead} />
              <div id="subscribe"><SubscribeForm id="sub-home" title="දිනපතා සාරාංශය" text="වැඩිපුරම සොයන පුවත්, සතියේ දිනවල සෑම උදෑසනකම ඔබේ ඊමේල් වෙත." cta={publicCopy.trendingWorld.subscribe.cta} /></div>
            </aside>
          </div>

          {f.countryNews.length ? (
            <section className="tl-section" aria-labelledby="country-h">
              <div className="tl-section-head"><h2 id="country-h" className="tl-section-title">රට අනුව <span className="tl-em">පුවත්</span></h2><Button variant="link" href="/trending">සියලු රටවල්</Button></div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 32 }}>
                {f.countryNews.map((cn) => (
                  <article key={cn.code} style={{ display: "flex", flexDirection: "column", gap: 12, borderTop: "1px solid var(--tl-ink)", paddingTop: 14 }}>
                    <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: 10, font: "600 22px/1.4 var(--tl-font-display)" }}>
                      <span style={{ font: "600 11px/1.4 var(--tl-font-sans)", padding: "5px 7px", background: "var(--tl-ink)", color: "var(--tl-paper)", borderRadius: 2 }}>{cn.code}</span>{cn.name}
                    </h3>
                    <Media ratio="3 / 2" src={cn.image} alt="" />
                    <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column" }}>
                      {cn.items.map((n) => (
                        <li key={n.href} style={{ padding: "10px 0", borderBottom: "1px solid var(--tl-rule-soft)" }}>
                          <Link href={n.href} style={{ font: "500 16px/1.4 var(--tl-font-display)", textDecoration: "none" }}>{n.title}</Link>
                        </li>
                      ))}
                    </ul>
                    <Link href={`/country/${cn.code.toLowerCase()}`} style={{ font: "600 14px/1.4 var(--tl-font-sans)", color: "var(--tl-brand-ink)" }}>{inCountry(cn.name)} තවත් පුවත්</Link>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {f.categories.length ? (
            <section className="tl-section" aria-labelledby="cat-h">
              <div className="tl-section-head"><h2 id="cat-h" className="tl-section-title">ජනප්‍රිය <span className="tl-em">අංශ</span></h2></div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
                {f.categories.map((cat) => (
                  <li key={cat.name}>
                    <Link href={cat.href ?? `/category/${cat.name.toLowerCase().replace(/\s+/g, "-")}`} style={{ display: "flex", flexDirection: "column", gap: 8, minHeight: 120, padding: 18, background: "var(--tl-paper-raised)", textDecoration: "none" }}>
                      <span style={{ font: "600 24px/1.4 var(--tl-font-display)" }}>{cat.name}</span>
                      <span style={{ font: "400 14px/1.4 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>{cat.latest}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {f.related.length ? (
            <section className="tl-section" aria-labelledby="rel-h">
              <div className="tl-section-head"><h2 id="rel-h" className="tl-section-title">ආශ්‍රිත <span className="tl-em">සෙවුම්</span></h2></div>
              <ul aria-label="ආශ්‍රිත සෙවුම්" style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexWrap: "wrap", gap: 8 }}>
                {f.related.map((r) => (
                  <li key={r.label + r.meta}>
                    <Link href={topicHref(r.label)} style={{ display: "inline-flex", alignItems: "center", gap: 8, minHeight: 44, padding: "0 14px", border: "1px solid var(--tl-rule)", borderRadius: 2, textDecoration: "none", font: "500 15px/1.4 var(--tl-font-sans)" }}>
                      {r.label}<span style={{ font: "600 11px/1.4 var(--tl-font-sans)", padding: "4px 6px", background: "var(--tl-trend)", color: "var(--tl-ink)", borderRadius: 2 }}>{r.meta}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
    </PageChrome>
  );
}
