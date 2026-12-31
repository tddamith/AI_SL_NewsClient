import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleListPage } from "@/components/public/ArticleListPage";
import { PageChrome } from "@/components/public/PageChrome";
import { countryByCode, publicCopy as t } from "@/content/public";
import { getTrendRows } from "@/lib/news-list";
import { getArticles } from "@/lib/public-api";
import { listMetadata } from "@/lib/seo";

export async function countryMetadata(country: string, page: number): Promise<Metadata> {
  const c = countryByCode(country);
  if (!c) return { title: "රට හමු නොවීය", robots: { index: false } };
  const data = await getArticles({ country: c.code, page, page_size: 12 });
  return listMetadata({ title: t.country.title(c.name), description: t.country.description(c.name), path: `/country/${c.code.toLowerCase()}`, page, pages: data?.pages ?? 1, noindex: !data?.total });
}

async function List({ country, page }: { country: string; page: number }) {
  const c = countryByCode(country);
  if (!c) notFound();
  return <ArticleListPage h1={t.country.title(c.name)} path={`/country/${c.code.toLowerCase()}`} page={page} query={{ country: c.code }} description={t.country.description(c.name)} empty={t.country.empty} trends={await getTrendRows(page, c.code)}
    extra={<p><Link href={`/trending/${c.code.toLowerCase()}`}>{t.country.trendingLink(c.name)}</Link></p>}
    crumbs={[{ name: t.breadcrumb.home, path: "/" }, { name: t.breadcrumb.news, path: "/news" }, { name: c.name }]} />;
}

export function CountryView({ country, page }: { country: string; page: number }) {
  return <PageChrome><List country={country} page={page} /></PageChrome>;
}
