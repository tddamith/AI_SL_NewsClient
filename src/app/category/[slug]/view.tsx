import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArticleCard, HeroCard, SubscribeForm, TrendingList } from "@/components/trendline";
import { PageChrome } from "@/components/public/PageChrome";
import { Pagination } from "@/components/public/Pagination";
import { CATEGORIES, categoryBySlug, publicCopy as t } from "@/content/public";
import { getCategoryFeed } from "@/lib/category-feed";
import { fmtDate } from "@/lib/format";
import { getArticles } from "@/lib/public-api";
import { breadcrumbLd, collectionLd, listMetadata } from "@/lib/seo";

const muted = { color: "var(--tl-ink-muted)" } as const;
/** The collector has no weather category, so weather trends are found by search words. */
const WEATHER_WORDS = ["වැසි", "කාලගුණ", "ගංවතුර", "සුළි", "rain", "storm", "weather", "flood"];

export async function categoryMetadata(slug: string, page: number): Promise<Metadata> {
  const cat = categoryBySlug(slug);
  if (!cat) return { title: "අංශය හමු නොවීය", robots: { index: false } };
  const data = await getArticles({ category: cat.api, page, page_size: 12 });
  return listMetadata({ title: t.category.title(cat.name), description: t.category.description(cat.name), path: `/category/${cat.slug}`, page, pages: data?.pages ?? 1, noindex: !data?.total });
}

/** /category/[slug] · Common template (Phase 7). Stories: published articles API; trends and fallback stories: collector (lib/category-feed.ts). */
async function Body({ slug, page }: { slug: string; page: number }) {
  const cat = categoryBySlug(slug);
  if (!cat) notFound();
  const path = `/category/${cat.slug}`;
  const tone = cat.api === "sports" ? "sport" : "trend";

  const [data, f] = await Promise.all([
    getArticles({ category: cat.api, page, page_size: 12 }),
    cat.api === "weather" ? getCategoryFeed("", WEATHER_WORDS) : getCategoryFeed(cat.api),
  ]);
  if (page > 1 && (!data || page > data.pages)) notFound();
  const articles = data?.items ?? [];
  const tags = [...new Set(articles.flatMap((a) => a.tags))].slice(0, 8);
  const side = [...f.left, ...f.right].slice(0, 4).map((s) => ({ ...s, variant: "compact" as const }));
  const top = articles.length > 3 ? articles.slice(0, 3) : []; // three or fewer go straight into the latest list
  const latestRows = articles.length ? null : f.latest;
  const crumbs = [{ name: t.breadcrumb.home, path: "/" }, { name: cat.name }];
  const ld = { "@context": "https://schema.org", "@graph": [collectionLd(t.category.title(cat.name), page > 1 ? `${path}?page=${page}` : path, t.category.description(cat.name), articles.map((a) => ({ name: a.headline, path: `/news/${a.slug}` }))), breadcrumbLd(crumbs)] };
  const nothing = !f.lead && !articles.length && !f.trends.length;

  return (
    <>
      <JsonLd data={ld} />
      <Breadcrumbs items={[{ name: cat.name }]} />

      <section style={{ padding: "16px 0 24px", display: "flex", flexDirection: "column", gap: 12, maxWidth: 760, borderBottom: "2px solid var(--tl-ink)", width: "100%" }}>
        <span style={{ font: "600 12px/1.4 var(--tl-font-sans)", color: "var(--tl-brand-ink)" }}>අංශය</span>
        <h1 className="tl-statement" style={{ fontSize: 72 }}>{t.category.title(cat.name)}</h1>
        <p style={{ margin: 0, font: "400 18px/1.5 var(--tl-font-sans)", ...muted }}>{t.category.description(cat.name)}</p>
      </section>

      {nothing ? <p className="tl-note" style={{ margin: "32px 0" }}>{t.category.empty}</p> : null}

      {f.lead ? (
        <div className="tl-split tl-split-rule" style={{ marginTop: 28 }}>
          <HeroCard layout="split" tone={tone} kicker={f.lead.kicker} title="" emphasis={f.lead.emphasis} after={t.hero.after} excerpt={f.lead.excerpt} href={f.lead.href} cta={t.hero.cta} image={f.lead.image} imageAlt={f.lead.emphasis} />
          <div className="tl-stack">
            <h2 style={{ margin: 0, font: "600 13px/1.4 var(--tl-font-sans)" }}>{cat.name}: ප්‍රවණතා</h2>
            <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {f.trends.slice(0, 5).map((tr) => (
                <li key={tr.rank + tr.term} style={{ display: "grid", gridTemplateColumns: "32px minmax(0, 1fr)", gap: 10, padding: "12px 0", borderTop: "1px solid var(--tl-rule-soft)" }}>
                  <span aria-hidden="true" style={{ font: "500 24px/1.4 var(--tl-font-display)", color: "var(--tl-brand-ink)" }}>{tr.rank}</span>
                  <span style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <Link href={tr.href} style={{ font: "500 18px/1.4 var(--tl-font-display)", textDecoration: "none" }}>{tr.term}</Link>
                    <span style={{ font: "400 13px/1.4 var(--tl-font-sans)", ...muted }}>{tr.meta}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : null}

      {top.length || (side.length && !articles.length) ? (
        <section className="tl-section" aria-labelledby="top-h">
          <div className="tl-section-head"><h2 id="top-h" className="tl-section-title">ප්‍රධාන <span className="tl-em">පුවත්</span></h2></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 24 }}>
            {top.length
              ? top.map((a) => <ArticleCard key={a.slug} variant="stack" kicker={a.category} tone={tone} title={a.headline} excerpt={a.excerpt} date={`${fmtDate(a.published_at)} · ${t.minRead(a.reading_minutes)}`} href={`/news/${a.slug}`} image={a.featured_image?.url} imageAlt={a.featured_image?.alt} />)
              : f.left.concat(f.right).slice(0, 3).map((s) => <ArticleCard key={s.href} {...s} variant="stack" tone={tone} />)}
          </div>
        </section>
      ) : null}

      <div className="tl-split tl-split-rule" style={{ marginTop: 48 }}>
        <section aria-labelledby="lat-h" className="tl-stack">
          <div className="tl-section-head"><h2 id="lat-h" className="tl-section-title">නවතම <span className="tl-em">{t.category.title(cat.name)}</span></h2></div>
          {articles.slice(top.length ? 3 : 0).map((a) => <ArticleCard key={a.slug} variant="row" kicker={a.category} tone={tone} title={a.headline} excerpt={a.excerpt} date={`${fmtDate(a.published_at)} · ${t.minRead(a.reading_minutes)}`} href={`/news/${a.slug}`} image={a.featured_image?.url} imageAlt={a.featured_image?.alt} />)}
          {latestRows?.map((a) => <ArticleCard key={a.href} {...a} tone={tone} />)}
          {!articles.length && !latestRows?.length ? <p style={{ margin: 0, padding: 24, border: "1px dashed var(--tl-rule)", font: "400 15px/1.5 var(--tl-font-sans)", ...muted }}>{t.category.empty}</p> : null}
          <Pagination path={path} page={page} pages={data?.pages ?? 1} />
        </section>

        <aside className="tl-stack" aria-label="පැති තීරුව" style={{ gap: 32 }}>
          {f.mostRead.length ? <TrendingList ranked highlight="වැඩිපුරම" title="කියවූ පුවත්" items={f.mostRead} /> : null}
          {tags.length ? (
            <section aria-labelledby="tags-h" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <h2 id="tags-h" className="tl-sidenav-title" style={{ margin: 0 }}>{t.sidebar.tags}</h2>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexWrap: "wrap", gap: 8 }}>
                {tags.map((g) => <li key={g}><Link href={`/search?q=${encodeURIComponent(g)}`} style={{ display: "inline-flex", alignItems: "center", minHeight: 36, padding: "0 12px", border: "1px solid var(--tl-rule-soft)", borderRadius: 2, textDecoration: "none", font: "500 14px/1.4 var(--tl-font-sans)" }}>#{g}</Link></li>)}
              </ul>
            </section>
          ) : null}
          <section aria-labelledby="oc-h" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <h2 id="oc-h" className="tl-sidenav-title" style={{ margin: 0 }}>{t.sidebar.more}</h2>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {CATEGORIES.filter((o) => o.slug !== cat.slug).map((o) => (
                <li key={o.slug} style={{ borderTop: "1px solid var(--tl-rule-soft)" }}>
                  <Link href={`/category/${o.slug}`} style={{ minHeight: 48, display: "flex", justifyContent: "space-between", alignItems: "center", textDecoration: "none", font: "500 16px/1.4 var(--tl-font-sans)" }}>{o.name}<span aria-hidden="true" style={{ color: "var(--tl-brand-ink)" }}>→</span></Link>
                </li>
              ))}
            </ul>
          </section>
          <div id="subscribe"><SubscribeForm id="sub-cat" title={t.category.title(cat.name)} text="මෙම අංශයේ වැදගත්ම පුවත්, ඔබේ ඊමේල් වෙත." cta={t.trendingWorld.subscribe.cta} /></div>
        </aside>
      </div>
    </>
  );
}

export function CategoryView({ slug, page }: { slug: string; page: number }) {
  return <PageChrome><Body slug={slug} page={page} /></PageChrome>;
}
