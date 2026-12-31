import type { Metadata } from "next";
import { ViewCount } from "@/components/public/ViewCount";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageChrome } from "@/components/public/PageChrome";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArticleCard, ArticleHeader, AuthorBox, Button, KeyFacts, Media, ShareBar, SourceList, SubscribeForm } from "@/components/trendline";
import { articleShareItems } from "@/lib/share";
import { site } from "@/config/site";
import { socialImages } from "@/lib/seo";
import { inCountry, publicCopy } from "@/content/public";
import { getTrendArticle } from "@/lib/country-trends";
import { articleIdFromSlug } from "@/lib/news-link";
import { getWhyTrending } from "@/lib/why-trending";
import { getSocialCard } from "@/lib/public-api";

const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);
const load = (slug: string) => { const id = articleIdFromSlug(slug); return id ? getTrendArticle(id) : Promise.resolve(null); };

/** Thin page (headline + trend context only): noindex until the collector has stored real metadata/excerpt for it. */
export async function trendArticleMetadata(slug: string): Promise<Metadata | null> {
  const d = await load(slug);
  if (!d) return null;
  // A 1200×630 card made for sharing (src/app/og/news/[slug]/route.tsx): the story's own picture is a ~100px Google thumbnail,
  // which Facebook and X drop from link previews, so shared posts showed no image.
  const card = await getSocialCard(articleIdFromSlug(slug)!);   // a social post's card wins when one was made
  const og = card?.url
    ? { url: card.url, width: 1200, height: 630, alt: card.alt ?? d.item.title }
    : { url: `/og/news/${slug}`, width: 1200, height: 630, alt: publicCopy.shareCard.hook(d.trend.term) };
  const image = socialImages(og);
  const description = clip(d.item.excerpt || `${d.item.title}. ${d.item.source}. ${publicCopy.trendArticle.badge(d.archived, d.country.name, d.trend.trafficLabel)}: ${d.trend.term}.`, 158);
  return {
    title: clip(d.item.title, 52), description, alternates: { canonical: `/news/${slug}` }, robots: { index: false, follow: true },
    openGraph: { type: "article", url: `/news/${slug}`, siteName: site.name, locale: site.locale, title: d.item.title, description, images: image.og },
    twitter: { card: "summary_large_image", title: d.item.title, description, images: image.twitter },
  };
}

export async function TrendArticleView({ slug }: { slug: string }) {
  const d = await load(slug);
  if (!d) notFound();
  const { country, trend, item, image, archived } = d;
  const t = publicCopy.trendArticle;
  const url = `${site.url}/news/${slug}`;
  const more = trend.news.filter((n) => n.href !== item.href);
  const ai = await getWhyTrending({
    id: articleIdFromSlug(slug) ?? slug, keyword: trend.term, region: country.name, volume: trend.trafficLabel, status: archived ? "no longer trending" : "trending",
    duration: archived ? "" : trend.ago, related: [], main: { source: item.source, title: item.title }, others: more.map((n) => ({ source: n.source, title: n.title })),
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "මුල් පිටුව", item: `${site.url}/` },
        { "@type": "ListItem", position: 2, name: "පුවත්", item: `${site.url}/news` },
        { "@type": "ListItem", position: 3, name: clip(item.title, 60) },
      ] },
      ...(/^https:\/\//.test(image) ? [{ "@type": "ImageObject", "@id": `${url}#image`, url: image, caption: item.title, representativeOfPage: true }] : []),
    ],
  };

  return (
    <PageChrome>
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ name: publicCopy.breadcrumb.news, path: "/news" }, { name: clip(item.title, 60) }]} />

        <div className="tl-article-grid" style={{ marginTop: 16 }}>
          <div>
            <article className="tl-stack" style={{ gap: 28 }}>
              <ArticleHeader kicker={item.source} tone="trend" trend={t.badge(archived, country.name, trend.trafficLabel)} title={item.title} dek={item.excerpt} author={item.source} date={archived ? t.archivedDate : t.liveDate(trend.ago)} image={false} />
              {image ? <Media src={image} alt={item.title} ratio="16 / 9" /> : null}
              <ViewCount id={articleIdFromSlug(slug) ?? slug} />
              <ShareBar label={publicCopy.article.share} items={articleShareItems(item.title, url, [trend.term, country.name, item.source])} />
              <div className="tl-prose">
                <h2>{t.whyHeading(archived)}</h2>
                {ai ? (
                  <>
                    <p><strong>{ai.headline_summary}</strong></p>
                    {ai.why_trending.split(/\n{2,}/).map((p) => <p key={p}>{p}</p>)}
                    {ai.key_points.length ? <ul>{ai.key_points.map((k) => <li key={k}>{k}</li>)}</ul> : null}
                    {ai.who_is_involved.length ? (<><h2>සම්බන්ධ අය</h2><ul>{ai.who_is_involved.map((w) => <li key={w.name}><strong>{w.name}</strong>: {w.role}</li>)}</ul></>) : null}
                    {ai.coverage_angles.length ? (<><h2>මාධ්‍ය වාර්තා කරන ආකාරය</h2><ul>{ai.coverage_angles.map((c) => <li key={c.source}><strong>{c.source}</strong>: {c.angle}</li>)}</ul></>) : null}
                    {ai.what_to_watch ? (<><h2>ඊළඟට බලන්න</h2><p>{ai.what_to_watch}</p></>) : null}
                    {ai.faq.length ? (<><h2>ප්‍රශ්න</h2>{ai.faq.map((f) => <div key={f.q}><h3>{f.q}</h3><p>{f.a}</p></div>)}</>) : null}
                  </>
                ) : <p>{t.why(archived, trend.term, country.name, trend.trafficLabel, item.source)}</p>}
                {more.length ? (
                  <>
                    <h2>“{trend.term}” ගැන තවත් පුවත්</h2>
                    <ul>{more.map((n) => <li key={n.href}><Link href={n.href}>{n.title}</Link> <span>· {n.source}</span></li>)}</ul>
                  </>
                ) : null}
              </div>
              <AuthorBox name={site.name} role="පුවත් අංශය" bio="අපි මිනිසුන් සොයන දේ නිරීක්ෂණය කර සෑම පුවතකටම මුල් වාර්තාවේ සබැඳිය එක් කරමු." short="න" tone="trend" links={[{ label: "තවත් පුවත්", href: "/news" }]} />
              <div className="tl-stack" style={{ gap: 16 }}>
                <div><Button variant="solid" href={item.url}>{item.source} හි සම්පූර්ණ පුවත කියවන්න</Button></div>
                <SourceList title="මූලාශ්‍රය" items={[{ name: `${item.source}: ${item.title}`, href: item.url, note: "මුල් වාර්තාව" }]} note="අපි මුල් වාර්තාවට සබැඳිය දෙමු. සම්පූර්ණ පෙළ අදාළ මාධ්‍ය ආයතනයට අයත් වේ." />
              </div>
            </article>
          </div>
          <aside className="tl-stack" aria-label="පැති තීරුව" style={{ gap: 32 }}>
            <KeyFacts title="කෙටියෙන්" items={[{ value: trend.trafficLabel, label: `${inCountry(country.name)} “${trend.term}” සඳහා සෙවුම්` }, ...(archived ? [] : [{ value: trend.ago, label: "ප්‍රවණතාවේ පවතින කාලය" }]), ...(item.category ? [{ value: item.category, label: "අංශය" }] : [])]} />
            <div id="subscribe"><SubscribeForm id="sub-article" title="දිනපතා සාරාංශය" text="වැඩිපුරම සොයන පුවත්, සතියේ දිනවල සෑම උදෑසනකම ඔබේ ඊමේල් වෙත." cta={publicCopy.trendingWorld.subscribe.cta} /></div>
          </aside>
        </div>

        {more.length ? (
          <section className="tl-section" aria-labelledby="related-title">
            <div className="tl-section-head"><h2 id="related-title" className="tl-section-title">ආශ්‍රිත <span className="tl-em">පුවත්</span></h2></div>
            <div className="tl-grid-4">{more.map((n) => <ArticleCard key={n.href} variant="stack" kicker={n.source} title={n.title} href={n.href} />)}</div>
          </section>
        ) : null}
    </PageChrome>
  );
}
