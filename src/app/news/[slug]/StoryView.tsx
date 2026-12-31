import type { Metadata } from "next";
import { ViewCount } from "@/components/public/ViewCount";
import { notFound } from "next/navigation";
import { PageChrome } from "@/components/public/PageChrome";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArticleCard, ArticleHeader, AuthorBox, Button, KeyFacts, Media, ShareBar, SourceList, SubscribeForm, Ticker, TrendingList } from "@/components/trendline";
import { publicCopy as t } from "@/content/public";
import { AI_ASSISTED_NOTE, SECTION_LABEL, type Block, type StoryContent } from "@/content/stories";
import { articleShareItems } from "@/lib/share";
import { site } from "@/config/site";
import { shareImage, socialImages } from "@/lib/seo";
import { getAllStories, getStory, storyPath } from "@/lib/stories";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { cleanHtml } from "@/lib/sanitize";
import { getRelatedKeywords } from "@/lib/trends";

type Params = { slug: string };

/** Editorial articles (content/stories.ts or the editorial feed). The page file picks this view when the slug matches one. */
export async function hasStory(slug: string) {
  return Boolean(await getStory(slug));
}

async function load({ slug }: Params) {
  const story = await getStory(slug);
  if (!story) return null;
  const { items: keywords } = await getRelatedKeywords(story.slug, story.keyword, story.relatedKeywords);
  return { story, keywords };
}

/** Max `n` chars, cut at a word boundary. */
const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);

export async function storyMetadata(slug: string): Promise<Metadata> {
  const data = await load({ slug });
  if (!data) return { title: t.notFound.title, robots: { index: false } };
  const { story: s, keywords } = data;
  const path = storyPath(s);
  const description = clip(`${s.why.summary} ${s.dek}`, 158);
  const image = socialImages(shareImage(s.ogCard, s.slug, s.seoTitle, s.image?.alt));
  return {
    title: clip(s.seoTitle, 52), // the site name is added by the layout template
    description,
    keywords: [s.keyword, ...keywords.map((k) => k.label)],
    alternates: { canonical: path },
    authors: [{ name: s.author }],
    robots: s.sample ? { index: false, follow: true } : { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
    openGraph: { type: "article", url: path, siteName: site.name, locale: site.locale, title: s.seoTitle, description, publishedTime: s.publishedAt, modifiedTime: s.updatedAt, section: s.categoryName ?? SECTION_LABEL[s.section], authors: [s.author], tags: [...(s.tags ?? []), s.keyword, ...keywords.map((k) => k.label)], images: image.og },
    twitter: { card: "summary_large_image", title: s.seoTitle, description, images: image.twitter },
  };
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="tl-prose">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "p": return <p key={i}>{b.text}</p>;
          case "h2": return <h2 key={i}>{b.text}</h2>;
          case "ul": return <ul key={i}>{b.items.map((t) => <li key={t}>{t}</li>)}</ul>;
          case "quote": return <blockquote key={i}><p>“{b.text}”</p>{b.cite ? <cite>{b.cite}</cite> : null}</blockquote>;
          case "figure": return <figure key={i} className="tl-fig-right"><Media ratio="4 / 5" label={b.label} /><figcaption>{b.caption}</figcaption></figure>;
          case "html": return <div key={i} dangerouslySetInnerHTML={{ __html: cleanHtml(b.html) }} />; // sanitised by the API and again here
          case "gallery": return (
            <div key={i} className="tl-breakout">
              <figure style={{ margin: 0 }}>
                <div className="tl-gallery">{b.labels.map((l) => <Media key={l} ratio="1 / 1" label={l} />)}</div>
                <figcaption>{b.caption}</figcaption>
              </figure>
            </div>
          );
        }
      })}
    </div>
  );
}

/** "ප්‍රධාන කරුණු" — the article's own key facts (distinct from the "why trending" box, which is trend context, not article content). */
function KeyPoints({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <aside className="tl-prose tl-key-points" aria-labelledby="key-points-h">
      <h2 id="key-points-h">{t.article.keyPoints}</h2>
      <ul>{items.map((k) => <li key={k}>{k}</li>)}</ul>
    </aside>
  );
}

/** "මූලාශ්‍රය" — who we got this from: the original outlet, its reporter (when named), when they published it, and a link to read the full original. Never shown with invented fields — each line is omitted, not guessed, when the data isn't there. */
function SourceCard({ publisher, author, sourceUrl, sourceTitle, publishedAt }: { publisher?: string; author?: string; sourceUrl?: string; sourceTitle: string; publishedAt?: string }) {
  if (!publisher) return null;
  return (
    <section className="tl-source-card" aria-labelledby="source-card-h">
      <h2 id="source-card-h">{t.article.sourceCard}</h2>
      <p className="tl-source-card-publisher"><strong>{publisher}</strong></p>
      <p className="tl-source-card-title">{sourceTitle}</p>
      <dl className="tl-source-card-meta">
        {author ? (<><dt>{t.article.sourceAuthor}</dt><dd>{author}</dd></>) : null}
        {publishedAt ? (<><dt>{t.article.sourcePublished}</dt><dd>{fmtDate(publishedAt)}</dd></>) : null}
      </dl>
      {sourceUrl ? <Button variant="outline" href={sourceUrl}>{t.article.readOriginal}</Button> : null}
    </section>
  );
}

export async function StoryView({ slug }: { slug: string }) {
  const data = await load({ slug });
  if (!data) notFound();
  const { story: s, keywords } = data;

  const all = await getAllStories();
  const related = s.related.map((slug) => all.find((x) => x.slug === slug)).filter((x): x is StoryContent => Boolean(x));
  const mostRead = all.slice(0, 5).map((x) => ({ title: x.title, meta: x.categoryName ?? SECTION_LABEL[x.section], href: storyPath(x) }));
  const path = storyPath(s);
  const url = `${site.url}${path}`;
  const sectionLabel = s.categoryName ?? SECTION_LABEL[s.section];
  const categorySlug = s.categorySlug ?? s.section;
  const kicker = s.region ? `${sectionLabel} · ${s.region}` : sectionLabel;

  // Related keywords link to our own article when we have one, otherwise to the public trend chart for that term.
  const linked = keywords.map((k) => {
    const hit = all.find((x) => x.slug !== s.slug && (x.keyword.toLowerCase() === k.label.toLowerCase() || x.title.toLowerCase().includes(k.label.toLowerCase())));
    return { ...k, href: hit ? storyPath(hit) : `https://trends.google.com/trends/explore?geo=LK&q=${encodeURIComponent(k.label)}` };
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsArticle", "@id": `${url}#article`, mainEntityOfPage: url, url,
        headline: clip(s.title, 110), description: s.dek, articleSection: sectionLabel, inLanguage: site.lang,
        datePublished: s.publishedAt, dateModified: s.updatedAt, isAccessibleForFree: true,
        keywords: [...(s.tags ?? []), s.keyword, ...keywords.map((k) => k.label)].join(", "),
        about: [s.keyword, ...keywords.slice(0, 4).map((k) => k.label)].map((name) => ({ "@type": "Thing", name })),
        image: [s.image?.url ?? `${site.url}/opengraph-image`],
        author: [{ "@type": "Organization", name: s.author, url: `${site.url}/about` }],
        ...(s.editor ? { editor: { "@type": "Person", name: s.editor } } : {}),
        publisher: { "@type": "Organization", "@id": `${site.url}/#org`, name: site.name, logo: { "@type": "ImageObject", url: `${site.url}/logo.png`, width: 512, height: 512 } },
        citation: s.sources.map((x) => (x.href ? { "@type": "CreativeWork", name: x.name, url: x.href } : x.name)),
      },
      ...(s.faqs?.length ? [{ "@type": "FAQPage", "@id": `${url}#faq`, mainEntity: s.faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: cleanHtml(f.answerHtml).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() } })) }] : []),
      {
        "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "මුල් පිටුව", item: `${site.url}/` },
          { "@type": "ListItem", position: 2, name: "පුවත්", item: `${site.url}/news` },
          { "@type": "ListItem", position: 3, name: sectionLabel, item: `${site.url}/category/${categorySlug}` },
          { "@type": "ListItem", position: 4, name: clip(s.title, 60) },
        ],
      },
    ],
  };

  // "If content_status is not ready, show the current excerpt and source link. Never show an empty section." A published
  // article is normally already "ready" (content_status only matters before a human looks at it), but this is the
  // same-shaped fallback as TrendArticleView/ApiArticleView in case one somehow reaches this view without a body.
  const thin = Boolean(s.contentStatus) && s.contentStatus !== "ready" && !s.body.length;

  const blocks: Block[] = s.body;
  const sourceOrigin = s.sources[0];

  return (
    <PageChrome>
      {s.sample ? null : <JsonLd data={jsonLd} />}
      <Breadcrumbs items={[{ name: t.breadcrumb.news, path: "/news" }, { name: sectionLabel, path: `/category/${categorySlug}` }, { name: clip(s.title, 60) }]} />

        <div className="tl-article-grid" style={{ marginTop: 16 }}>
          <div>
            <article className="tl-stack" style={{ gap: 28 }}>
              {/* 1. Category, title, summary — 2. source name/author/original time/our updated time/read time */}
              <ArticleHeader kicker={kicker} tone={s.tone} trend={s.trendNote} title={s.title} dek={s.dek} author={s.author} date={`${t.article.published} ${fmtDate(s.publishedAt)}`} dateTime={s.publishedAt} updated={fmtDateTime(s.updatedAt)} readTime={s.readTime} image={thin ? false : s.image?.url} imageAlt={s.image?.alt} imageLabel={s.leadLabel} caption={s.image?.credit ?? s.leadCaption} />
              {s.sourcePublisher ? (
                <p className="tl-byline-edit">
                  {t.article.sourceCard}: <strong>{s.sourcePublisher}</strong>
                  {s.sourceAuthor ? <> · {s.sourceAuthor}</> : null}
                  {s.sourcePublishedAt ? <> · {fmtDate(s.sourcePublishedAt)}</> : null}
                </p>
              ) : null}
              {s.editor ? <p className="tl-byline-edit">{t.article.editedBy} <strong>{s.editor}</strong>{s.revision ? ` · ${t.article.revision} ${s.revision}` : ""}</p> : null}
              <ViewCount id={slug} />

              {thin ? (
                <div className="tl-prose">
                  <p>{s.dek}</p>
                  {sourceOrigin?.href ? <p><Button variant="outline" href={sourceOrigin.href}>{t.article.readOriginal}</Button></p> : null}
                </div>
              ) : (
                <>
                  {/* 4. "ප්‍රධාන කරුණු" key points */}
                  <KeyPoints items={s.keyPoints ?? []} />
                  {/* 5. full body with subheadings */}
                  <Blocks blocks={blocks} />
                  {/* 6. "පසුබිම" background — omitted (not an empty section) when the source gave none */}
                  {s.background ? (
                    <section className="tl-prose" aria-labelledby="background-h">
                      <h2 id="background-h">{t.article.background}</h2>
                      <p>{s.background}</p>
                    </section>
                  ) : null}
                  {s.faqs?.length ? (
                    <section className="tl-prose tl-faq" aria-labelledby="faq-h">
                      <h2 id="faq-h">{t.article.faq}</h2>
                      {s.faqs.map((f) => <div key={f.question}><h3>{f.question}</h3><div dangerouslySetInnerHTML={{ __html: cleanHtml(f.answerHtml) }} /></div>)}
                    </section>
                  ) : null}
                  {s.reportingNotes?.length ? (
                    <aside className="tl-prose tl-reporting-notes" aria-labelledby="notes-h">
                      <h2 id="notes-h">{t.article.reportingNotes}</h2>
                      <ul>{s.reportingNotes.map((n) => <li key={n}>{n}</li>)}</ul>
                    </aside>
                  ) : null}
                  {/* 7. "මිනිසුන් මේ ගැන සොයන්නේ ඇයි?" — real trend data only; hidden (not empty) when there is none */}
                  {s.why.summary ? (
                    <section className="tl-prose" aria-labelledby="why-h">
                      <h2 id="why-h">{t.article.why}</h2>
                      <p>{s.why.summary}</p>
                      {s.why.reasons.length ? <ul>{s.why.reasons.map((r) => <li key={r}>{r}</li>)}</ul> : null}
                    </section>
                  ) : null}
                  {linked.length ? <Ticker tone="trend" label={t.search.related} items={linked} /> : null}
                  {/* 8. "මූලාශ්‍රය" source card */}
                  <SourceCard publisher={s.sourcePublisher} author={s.sourceAuthor} sourceUrl={s.sourceUrl} sourceTitle={sourceOrigin?.name ?? s.title} publishedAt={s.sourcePublishedAt} />
                  <SourceList items={s.sources} />
                  {/* 9. AI-assisted note */}
                  {s.sample ? null : <p className="tl-sources-note">{AI_ASSISTED_NOTE}</p>}
                </>
              )}

              {/* 10. share, then related (related is its own section below) */}
              <ShareBar label={t.article.share} items={articleShareItems(s.title, url, [s.keyword, ...(s.tags ?? []), s.categoryName, ...keywords.slice(0, 2).map((k) => k.label)])} />
              <AuthorBox name={s.author} role={s.editor ? `${t.article.editedBy} ${s.editor}` : "පුවත් අංශය"} bio="අපි මිනිසුන් සොයන දේ නිරීක්ෂණය කර, ඒ ඇයිදැයි මූලාශ්‍ර සමඟ පැහැදිලි කරමු." short="න" tone="trend" links={[{ label: "තවත් පුවත්", href: "/news" }, { label: "අපි වාර්තා කරන ආකාරය", href: "/editorial-policy" }, { label: "නිවැරදි කිරීම්", href: "/corrections" }]} />
            </article>
          </div>
          <aside className="tl-stack" aria-label="පැති තීරුව" style={{ gap: 32 }}>
            <TrendingList ranked highlight="වැඩිපුරම" title="කියවූ පුවත්" items={mostRead} />
            <KeyFacts title="කෙටියෙන්" items={s.facts} />
            <div id="subscribe"><SubscribeForm id="sub-article" title="දිනපතා සාරාංශය" text="වැඩිපුරම සොයන පුවත්, සතියේ දිනවල සෑම උදෑසනකම ඔබේ ඊමේල් වෙත." cta={t.trendingWorld.subscribe.cta} /></div>
          </aside>
        </div>

        {related.length ? (
          <section className="tl-section" aria-labelledby="related-title">
            <div className="tl-section-head"><h2 id="related-title" className="tl-section-title">ආශ්‍රිත <span className="tl-em">පුවත්</span></h2></div>
            <div className="tl-grid-4">
              {related.map((r) => <ArticleCard key={r.slug} variant="stack" kicker={r.categoryName ?? SECTION_LABEL[r.section]} tone={r.tone} title={r.title} date={r.volume} image={r.image?.url} imageAlt={r.image?.alt} href={storyPath(r)} />)}
            </div>
          </section>
        ) : null}
    </PageChrome>
  );
}
