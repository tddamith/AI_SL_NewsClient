import type { Metadata } from "next";
import { ViewCount } from "@/components/public/ViewCount";
import { notFound } from "next/navigation";
import { PageChrome } from "@/components/public/PageChrome";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArticleCard, ArticleHeader, AuthorBox, Button, KeyFacts, ShareBar, SourceList, SubscribeForm, TrendingList } from "@/components/trendline";
import { articleShareItems } from "@/lib/share";
import { site } from "@/config/site";
import { OG_IMAGE, socialImages } from "@/lib/seo";
import { articleHref, articleIdFromSlug } from "@/lib/news-link";
import { getApiArticle, getRelatedApiArticles } from "@/lib/news-api";
import { publicCopy } from "@/content/public";
import { fmtDate } from "@/lib/format";
import type { Article } from "@/lib/research-types";

const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);
const safe = (u?: string | null) => (u && /^https?:\/\//i.test(u) ? u : null);

async function load(slug: string): Promise<Article | null> {
  const id = articleIdFromSlug(slug);
  return id ? getApiArticle(id) : null;
}

/** Readable = we have a real title and some text to show; everything else is noindex so thin pages never reach search. */
const readable = (a: Article) => a.fetch_status === "ok" && !!(a.description || a.excerpt);

export async function apiArticleMetadata(slug: string): Promise<Metadata | null> {
  const a = await load(slug);
  if (!a?.title) return null;
  const path = articleHref({ id: a.id, title: a.title });
  const description = clip(a.description ?? a.excerpt ?? `${a.title}. ${a.publisher ?? a.domain}.`, 158);
  return {
    title: clip(a.title, 52),
    description,
    alternates: { canonical: path },
    robots: readable(a) ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } } : { index: false, follow: true },
    authors: a.authors.length ? a.authors.map((name) => ({ name })) : undefined,
    openGraph: { type: "article", url: path, siteName: site.name, locale: site.locale, title: a.title, description, publishedTime: a.published_at ?? undefined, modifiedTime: a.fetched_at, images: socialImages(OG_IMAGE).og },
    twitter: { card: "summary_large_image", title: a.title, description, images: socialImages(OG_IMAGE).twitter },
  };
}

export async function ApiArticleView({ slug }: { slug: string }) {
  const a = await load(slug);
  if (!a?.title) notFound();

  const path = articleHref({ id: a.id, title: a.title });
  const url = `${site.url}${path}`;
  const origin = safe(a.final_url) ?? safe(a.url);
  const publisher = a.publisher ?? a.domain;
  const related = await getRelatedApiArticles(a.id, a.trend_ids);
  const dek = a.description ?? "";
  const published = a.published_at ?? a.fetched_at;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsArticle", "@id": `${url}#article`, mainEntityOfPage: url, url, headline: clip(a.title, 110), description: clip(dek || a.excerpt || a.title, 200), inLanguage: a.language ?? "en",
        datePublished: published, dateModified: a.fetched_at, isAccessibleForFree: !a.paywalled,
        author: a.authors.length ? a.authors.map((name) => ({ "@type": "Person", name })) : [{ "@type": "Organization", name: publisher }],
        publisher: { "@type": "Organization", "@id": `${site.url}/#org`, name: site.name, logo: { "@type": "ImageObject", url: `${site.url}/logo.png`, width: 512, height: 512 } },
        ...(origin ? { isBasedOn: origin } : {}), image: [`${site.url}/opengraph-image`],
      },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "මුල් පිටුව", item: `${site.url}/` },
        { "@type": "ListItem", position: 2, name: "පුවත්", item: `${site.url}/news` },
        { "@type": "ListItem", position: 3, name: clip(a.title, 60) },
      ] },
    ],
  };

  const facts = [
    { value: a.domain, label: "මුල් මාධ්‍ය ආයතනය" },
    ...(a.reliability ? [{ value: a.reliability.tier, label: "මූලාශ්‍ර විශ්වසනීයත්වය" }] : []),
    ...(a.word_count ? [{ value: a.word_count.toLocaleString("en-US"), label: "මුල් වාර්තාවේ වචන" }] : []),
  ];

  return (
    <PageChrome>
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ name: publicCopy.breadcrumb.news, path: "/news" }, { name: clip(a.title, 60) }]} />

        <div className="tl-article-grid" style={{ marginTop: 16 }}>
          <div>
            <article className="tl-stack" style={{ gap: 28 }}>
              <ArticleHeader kicker={publisher} tone="default" title={a.title} dek={dek || undefined} author={a.authors.length ? a.authors.join(", ") : publisher} date={`${publicCopy.article.published} ${fmtDate(published)}`} dateTime={published} image={false} />
              <ViewCount id={a.id} />
              <ShareBar label={publicCopy.article.share} items={articleShareItems(a.title, url, [a.publisher ?? a.domain])} />

              <div className="tl-prose">
                {a.excerpt ? (
                  <>
                    <h2>වාර්තාවෙන්</h2>
                    <blockquote><p>{a.excerpt}</p><cite>{publisher}{a.wire_attribution ? ` / ${a.wire_attribution}` : ""} වෙතින් උපුටාගැනීමකි</cite></blockquote>
                  </>
                ) : <p>මෙම පුවතේ සිරස්තලය සහ විස්තර පමණක් මෙහි ඇත. සම්පූර්ණ වාර්තාව මුල් මාධ්‍ය වෙබ් අඩවියෙන් කියවන්න.</p>}
                {a.paywalled ? <p>මෙම පුවත කියවීමට අදාළ මාධ්‍ය වෙබ් අඩවියේ ගෙවීමක් අවශ්‍ය විය හැක.</p> : null}
              </div>

              <AuthorBox name={site.name} role="පුවත් අංශය" bio="අපි මිනිසුන් සොයන දේ නිරීක්ෂණය කර සෑම පුවතකටම මුල් වාර්තාවේ සබැඳිය එක් කරමු." short="න" tone="trend" links={[{ label: "තවත් පුවත්", href: "/news" }, { label: "අපි වාර්තා කරන ආකාරය", href: "/editorial-policy" }]} />

              <div className="tl-stack" style={{ gap: 16 }}>
                {origin ? <div><Button variant="solid" href={origin}>{publisher} හි සම්පූර්ණ පුවත කියවන්න</Button></div> : null}
                <SourceList title="මූලාශ්‍රය" items={[{ name: `${publisher}: ${a.title}`, href: origin ?? undefined, note: "මුල් වාර්තාව" }]} note={a.copyright_note} />
              </div>
            </article>
          </div>
          <aside className="tl-stack" aria-label="පැති තීරුව" style={{ gap: 32 }}>
            {related.length ? <TrendingList ranked highlight="තවත්" title="පුවත්" items={related.map((r) => ({ title: r.title ?? "", meta: r.publisher ?? r.domain, href: articleHref({ id: r.id, title: r.title }) }))} /> : null}
            <KeyFacts title="කෙටියෙන්" items={facts} />
            <div id="subscribe"><SubscribeForm id="sub-article" title="දිනපතා සාරාංශය" text="වැඩිපුරම සොයන පුවත්, සතියේ දිනවල සෑම උදෑසනකම ඔබේ ඊමේල් වෙත." cta={publicCopy.trendingWorld.subscribe.cta} /></div>
          </aside>
        </div>

        {related.length ? (
          <section className="tl-section" aria-labelledby="related-title">
            <div className="tl-section-head"><h2 id="related-title" className="tl-section-title">ආශ්‍රිත <span className="tl-em">පුවත්</span></h2></div>
            <div className="tl-grid-4">
              {related.map((r) => <ArticleCard key={r.id} variant="stack" kicker={r.publisher ?? r.domain} title={r.title ?? ""} date={r.published_at ? fmtDate(r.published_at) : undefined} href={articleHref({ id: r.id, title: r.title })} />)}
            </div>
          </section>
        ) : null}
    </PageChrome>
  );
}
