import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageChrome } from "@/components/public/PageChrome";
import { Flag, Media } from "@/components/trendline";
import { publicCopy as t } from "@/content/public";
import { getCountryTrends } from "@/lib/country-trends";
import { searches } from "@/lib/si";
import { getHomeFeed } from "@/lib/home-feed";
import { breadcrumbLd, collectionLd, listMetadata } from "@/lib/seo";
import { topicHref } from "@/lib/topic-link";

export const metadata: Metadata = listMetadata({ title: t.trending.title, description: t.trending.description, path: "/trending" });

const TOP = 3;

/** /trending (P7): what people search for in each tracked country, with the news behind it. Live Google Trends feed; each headline opens its own /news page. */
export default async function TrendingPage() {
  const [countries, f] = await Promise.all([getCountryTrends(), getHomeFeed()]);
  const ld = { "@context": "https://schema.org", "@graph": [collectionLd(t.trending.title, "/trending", t.trending.description, countries.flatMap((c) => c.trends.slice(0, TOP).map((tr) => ({ name: tr.term, path: `/trending/${c.code.toLowerCase()}` })))), breadcrumbLd([{ name: t.breadcrumb.home, path: "/" }, { name: t.breadcrumb.trending }])] };

  return (
    <PageChrome active="/trending">
      <JsonLd data={ld} />
      <Breadcrumbs items={[{ name: t.breadcrumb.trending }]} />
      <section className="tl-stack" style={{ padding: "16px 0 8px", gap: 12 }}>
        <h1 className="tl-statement" style={{ fontSize: 64 }}>{t.trending.heading} <span className="tl-em">{t.trending.em}</span></h1>
        <p className="tl-note" style={{ maxWidth: 680, fontSize: 18 }}>{t.trending.lede}</p>
        <p className="tl-note"><Link href="/trending/worldwide">{t.trendingWorld.link}</Link></p>
      </section>

      <section className="tl-section" aria-label={t.sidebar.countries}>
        <div className="tl-trend-countries">
          {countries.map((c) => (
            <article key={c.code} className="tl-trend-country">
              <div className="tl-trend-country-head">
                <h2><Flag code={c.code} size={28} />{c.name}</h2>
                <span>{c.trends.length ? t.trending.updated(c.updated) : t.trending.awaiting}</span>
              </div>
              {c.trends.length ? (
                <ol>
                  {c.trends.slice(0, TOP).map((tr) => {
                    const top = tr.news[0];
                    return (
                      <li key={tr.term}>
                        {tr.image ? <Media src={tr.image} alt={tr.term} ratio="16 / 9" /> : null}
                        <Link className="tl-trend-country-term" href={topicHref(tr.term)}>{tr.term}</Link>
                        <span className="tl-trend-country-meta">{searches(tr.trafficLabel)}{top ? <> · <Link href={top.href}>{top.title}</Link> · {top.source}</> : null}</span>
                      </li>
                    );
                  })}
                </ol>
              ) : <p className="tl-note">{t.trending.empty}</p>}
              <Link className="tl-trend-country-all" href={`/trending/${c.code.toLowerCase()}`}>{t.trending.all(c.name)}</Link>
            </article>
          ))}
        </div>
      </section>

      {f.related.length ? (
        <section className="tl-section" aria-labelledby="rel-t-h">
          <div className="tl-section-head"><h2 id="rel-t-h" className="tl-section-title">ආශ්‍රිත <span className="tl-em">සෙවුම්</span></h2></div>
          <ul className="tl-chip-row" aria-label="ආශ්‍රිත සෙවුම්">
            {f.related.map((r) => <li key={r.label + r.meta}><Link className="tl-chip-link" href={topicHref(r.label)}>{r.label}<span className="tl-chip-tag">{r.meta}</span></Link></li>)}
          </ul>
        </section>
      ) : null}
    </PageChrome>
  );
}
