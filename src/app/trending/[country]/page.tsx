import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { Flag } from "@/components/trendline";
import { PageChrome } from "@/components/public/PageChrome";
import { COUNTRIES, countryByCode, publicCopy as t } from "@/content/public";
import { getCountryTopics } from "@/lib/country-topics";
import { breadcrumbLd, collectionLd, listMetadata } from "@/lib/seo";
import { searches } from "@/lib/si";
import { topicHref } from "@/lib/topic-link";

type Props = { params: Promise<{ country: string }> };

export function generateStaticParams() {
  return COUNTRIES.map((c) => ({ country: c.code.toLowerCase() }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = countryByCode((await params).country);
  if (!c) return { title: "රට හමු නොවීය", robots: { index: false } };
  const { items } = await getCountryTopics(c.code);
  return listMetadata({ title: t.trendingCountry.title(c.name), description: t.trendingCountry.description(c.name), path: `/trending/${c.code.toLowerCase()}`, noindex: !items.length });
}

/** /trending/[country]: this country's active topics with the source's approximate (lower-bound) search bucket. */
export default async function TrendingCountryPage({ params }: Props) {
  const c = countryByCode((await params).country);
  if (!c) notFound();
  const { items, note } = await getCountryTopics(c.code);
  const path = `/trending/${c.code.toLowerCase()}`;
  const ld = { "@context": "https://schema.org", "@graph": [collectionLd(t.trendingCountry.title(c.name), path, t.trendingCountry.description(c.name), items.map((i) => ({ name: i.keyword, path: topicHref(i.keyword) }))),
    breadcrumbLd([{ name: t.breadcrumb.home, path: "/" }, { name: t.breadcrumb.trending, path: "/trending" }, { name: c.name }])] };
  return (
    <PageChrome active="/trending">
      <JsonLd data={ld} />
      <Breadcrumbs items={[{ name: t.breadcrumb.trending, path: "/trending" }, { name: c.name }]} />
      <div className="tl-stack" style={{ gap: 28, marginTop: 16 }}>
        <header className="tl-stack" style={{ gap: 12 }}>
          <h1 className="tl-statement tl-statement-sm"><Flag code={c.code} size={28} inline />{t.trendingCountry.title(c.name)}</h1>
          <p className="tl-note"><Link href="/trending">{t.trendingCountry.all}</Link> · <Link href={`/country/${c.code.toLowerCase()}`}>{t.country.title(c.name)}</Link></p>
        </header>
        {items.length ? (
          <ol className="tl-trend-list">
            {items.map((i, n) => (
              <li key={i.keyword} className="tl-trend-item">
                <span className="tl-trend-rank" aria-hidden="true">{String(n + 1).padStart(2, "0")}</span>
                <div>
                  <Link className="tl-trend-name" href={topicHref(i.keyword)}>{i.keyword}</Link>
                  <p className="tl-trend-sub">{i.approx_traffic_label ? `${searches(i.approx_traffic_label)} · ` : ""}{t.trendingCountry.news} {i.news_count}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : <p className="tl-note">{t.trendingCountry.empty}</p>}
        {note ? <p className="tl-note">{note}</p> : null}
      </div>
    </PageChrome>
  );
}
