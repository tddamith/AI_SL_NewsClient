import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageChrome } from "@/components/public/PageChrome";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { Pagination } from "@/components/public/Pagination";
import { ArticleCard, SubscribeForm, TrendingList } from "@/components/trendline";
import { CATEGORIES, categoryByApi, publicCopy as t } from "@/content/public";
import { getHomeFeed } from "@/lib/home-feed";
import { getNewsList } from "@/lib/news-list";
import { getCategories } from "@/lib/public-api";
import { breadcrumbLd, collectionLd, listMetadata, pagePath } from "@/lib/seo";

export async function newsMetadata(page: number): Promise<Metadata> {
  const list = await getNewsList(page);
  return listMetadata({ title: t.news.title, description: t.news.description, path: "/news", page, pages: list.pages, noindex: list.source === "trends" });
}

async function Body({ page }: { page: number }) {
  const [list, f, categories] = await Promise.all([getNewsList(page), getHomeFeed(), getCategories()]);
  if (page > 1 && page > list.pages) notFound(); // no such page: a real 404, not a thin duplicate

  const crumbs = [{ name: t.breadcrumb.home, path: "/" }, { name: t.breadcrumb.news }];
  const ld = { "@context": "https://schema.org", "@graph": [collectionLd(t.news.title, pagePath("/news", page), t.news.description, list.items.map((a) => ({ name: a.title, path: a.href }))), breadcrumbLd(crumbs)] };
  // filter chips: every category that has stories, else the standard list
  const chips = categories.length ? categories.map((c) => ({ name: c.name, slug: categoryByApi(c.slug)?.slug ?? c.slug })) : CATEGORIES.slice(0, 6).map((c) => ({ name: c.name, slug: c.slug }));

  return (
    <>
      <JsonLd data={ld} />
      <Breadcrumbs items={[{ name: t.breadcrumb.news }]} />
      <section className="tl-stack" style={{ padding: "16px 0 8px", gap: 12 }}>
        <h1 className="tl-statement" style={{ fontSize: 64 }}>{t.news.heading} <span className="tl-em">{t.news.em}</span></h1>
        <p className="tl-note" style={{ maxWidth: 680, fontSize: 18 }}>{list.source === "published" ? t.news.lede : t.news.ledeLive}</p>
      </section>
      <nav className="tl-chips" aria-label="අංශය අනුව">
        <Link href="/news" aria-current="page">සියල්ල</Link>
        {chips.map((c) => <Link key={c.slug} href={`/category/${c.slug}`}>{c.name}</Link>)}
      </nav>
      <div className="tl-split tl-split-rule" style={{ marginTop: 32 }}>
        <section className="tl-stack" aria-label="පුවත්">
          {list.items.length
            ? list.items.map((a) => <ArticleCard key={a.key} variant="row" mediaEnd kicker={a.kicker} tone={a.tone} title={a.title} date={a.date} excerpt={a.excerpt} href={a.href} image={a.image} imageAlt={a.imageAlt} />)
            : <p className="tl-note">{t.news.empty}</p>}
          {list.pages > 1 ? <p className="tl-note" style={{ marginTop: 8 }}>{t.news.count(page, list.pages, list.total)}</p> : null}
          <Pagination path="/news" page={page} pages={list.pages} />
        </section>
        <aside className="tl-stack" aria-label="පැති තීරුව" style={{ gap: 32 }}>
          <TrendingList ranked highlight="වැඩිපුරම" title="කියවූ පුවත්" items={f.mostRead} />
          <div id="subscribe"><SubscribeForm id="sub-news" title="දිනපතා සාරාංශය" text="වැඩිපුරම සොයන පුවත්, සතියේ දිනවල සෑම උදෑසනකම ඔබේ ඊමේල් වෙත." cta={t.trendingWorld.subscribe.cta} /></div>
        </aside>
      </div>
    </>
  );
}

/** /news: every published story, newest first, paginated with ?page= (next.config.ts rewrites it to news/page/[n]), so page 1 is static HTML. Chrome follows the P7 "/news" artboard. */
export function NewsView({ page }: { page: number }) {
  return (
    <PageChrome>
      <Body page={page} />
    </PageChrome>
  );
}
