import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArticleCard, SideNav } from "@/components/trendline";
import { publicCopy as t, categoryByApi } from "@/content/public";
import { fmtDate } from "@/lib/format";
import { getArticles, getCategories, getCountries, type ArticleQuery } from "@/lib/public-api";
import type { NewsList } from "@/lib/news-list";
import { breadcrumbLd, collectionLd, type Crumb } from "@/lib/seo";
import { ArticleGrid } from "./ArticleGrid";
import { Pagination } from "./Pagination";

interface Props { h1: string; lede?: string; path: string; page: number; query: ArticleQuery; crumbs: Crumb[]; description: string; empty: string; extra?: React.ReactNode;
  /** Live trend headlines, shown while there are no published stories for this list. */ trends?: NewsList }

/** One paginated story list with breadcrumb, sidebar (categories/countries), pager and JSON-LD. Used by /news, /category/[slug] and /country/[country]. */
export async function ArticleListPage({ h1, lede, path, page, query, crumbs, description, empty, extra, trends }: Props) {
  const [data, categories, countries] = await Promise.all([getArticles({ ...query, page, page_size: 12 }), getCategories(), getCountries()]);
  const live = !data?.total && trends?.items.length ? trends : null;
  const pages = live?.pages ?? data?.pages ?? 1;
  if (page > 1 && page > pages) notFound();                       // no such page: a real 404, not a thin duplicate
  const items = data?.items ?? [];
  const ld = { "@context": "https://schema.org", "@graph": [collectionLd(h1, page > 1 ? `${path}?page=${page}` : path, description, live ? live.items.map((a) => ({ name: a.title, path: a.href })) : items.map((a) => ({ name: a.headline, path: `/news/${a.slug}` }))), breadcrumbLd(crumbs)] };

  return (
    <>
      <JsonLd data={ld} />
      <Breadcrumbs items={crumbs.slice(1)} />
      <div className="tl-article-grid" style={{ marginTop: 16 }}>
        <div className="tl-stack" style={{ gap: 28 }}>
          <header className="tl-stack" style={{ gap: 12 }}>
            <h1 className="tl-statement tl-statement-sm">{h1}</h1>
            {lede ? <p className="tl-note">{lede}</p> : null}
            {extra}
          </header>
          {live ? live.items.map((a) => <ArticleCard key={a.key} variant="row" mediaEnd kicker={a.kicker} tone={a.tone} title={a.title} date={a.date} excerpt={a.excerpt} href={a.href} image={a.image} imageAlt={a.imageAlt} />)
            : items.length ? <ArticleGrid items={items} fmt={fmtDate} /> : <p className="tl-note">{empty}</p>}
          <Pagination path={path} page={page} pages={pages} />
        </div>
        <aside className="tl-stack" aria-label={t.sidebar.label} style={{ gap: 32 }}>
          {categories.length ? <SideNav title={t.sidebar.categories} items={categories.map((c) => { const web = categoryByApi(c.slug); return { label: c.name, meta: String(c.count), href: `/category/${web?.slug ?? c.slug}` }; })} /> : null}
          {countries.length ? <SideNav title={t.sidebar.countries} items={countries.map((c) => ({ label: c.name, meta: String(c.count), href: `/country/${c.code.toLowerCase()}` }))} /> : null}
        </aside>
      </div>
    </>
  );
}
