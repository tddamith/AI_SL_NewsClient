import Link from "next/link";
import { PageChrome } from "@/components/public/PageChrome";
import { WorldRanking } from "@/components/public/WorldRanking";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArticleCard, Flag, Media, SubscribeForm, TrendingList } from "@/components/trendline";
import { countryByCode, publicCopy } from "@/content/public";
import { getHomeFeed } from "@/lib/home-feed";
import { breadcrumbLd, collectionLd } from "@/lib/seo";
import { getWorldTrends } from "@/lib/worldwide-trends";

import { searches } from "@/lib/si";
import { topicHref } from "@/lib/topic-link";
import type { WorldTopic } from "@/lib/world-topic";

const t = publicCopy.trendingWorld;
export const WORLD_PATH = "/trending/worldwide";

/** The searched topic: where it is trending and its reporting. Owns the page's h1 when present. */
function Topic({ term, topic }: { term: string; topic: WorldTopic | null }) {
  return (
    <section className="tl-stack" style={{ gap: 24, padding: "16px 0 8px" }}>
      <div className="tl-stack" style={{ gap: 12, maxWidth: 880 }}>
        <h1 className="tl-statement"><span className="tl-em">{term}</span> {t.topic.after}</h1>
        <p className="tl-note" style={{ fontSize: 18 }}>{topic ? t.topic.lede(term, topic.countries.length) : t.topic.empty(term)}</p>
        {topic ? null : <p className="tl-note"><Link href={`/search?q=${encodeURIComponent(term)}`}>{t.topic.search}</Link></p>}
      </div>
      {topic ? (
        <div className="tl-split tl-split-rule">
          <section aria-labelledby="stories-h" className="tl-stack" style={{ gap: 0 }}>
            {topic.image ? <Media src={topic.image} alt={term} ratio="16 / 9" /> : null}
            <h2 id="stories-h" className="tl-section-title" style={{ margin: "24px 0 16px" }}>{t.topic.stories}</h2>
            {topic.stories.map((s) => <ArticleCard key={s.href} variant="row" mediaEnd kicker={s.source} title={s.title} href={s.href} image={s.image || undefined} imageAlt={term} />)}
          </section>
          <aside aria-labelledby="where-h">
            <h2 id="where-h" className="tl-trending-title">{t.topic.where}</h2>
            <ul className="tl-world-countries">
              {topic.countries.map((c) => {
                const row = <><Flag code={c.code} size={28} /><span><strong>{c.name}</strong></span><small>{searches(c.trafficLabel)}</small></>;
                return <li key={c.code}>{countryByCode(c.code) ? <Link href={`/trending/${c.code.toLowerCase()}`}>{row}</Link> : <div>{row}</div>}</li>;
              })}
            </ul>
          </aside>
        </div>
      ) : null}
    </section>
  );
}

/** /trending/worldwide (P7): one ranked list across every tracked country; with `selected`, that topic leads the page. */
export async function WorldwideView({ selected }: { selected?: { slug: string; term: string; topic: WorldTopic | null } }) {
  const [w, f] = await Promise.all([getWorldTrends(), getHomeFeed()]);
  const multi = w.rows.filter((r) => r.countries.length > 1 && r.ranges.includes("7d")).sort((a, b) => b.countries.length - a.countries.length || b.traffic - a.traffic).slice(0, 4);
  const { home, trending } = publicCopy.breadcrumb;
  const path = selected ? `${WORLD_PATH}/${selected.slug}` : WORLD_PATH;
  const trail = selected ? [{ name: t.crumb, path: WORLD_PATH }, { name: selected.term }] : [{ name: t.crumb }];
  const ld = { "@context": "https://schema.org", "@graph": [
    collectionLd(selected ? t.topic.title(selected.term) : t.title, path, selected ? t.topic.description(selected.term) : t.description, w.rows.filter((r) => r.ranges.includes("24h")).slice(0, 10).map((r) => ({ name: r.term, path: r.href }))),
    breadcrumbLd([{ name: home, path: "/" }, { name: trending, path: "/trending" }, ...trail]),
  ] };

  return (
    <PageChrome active="/trending">
      <JsonLd data={ld} />
      <Breadcrumbs items={[{ name: trending, path: "/trending" }, ...trail]} />
      {selected ? <Topic term={selected.term} topic={selected.topic} /> : null}
      <section className="tl-world-intro">
        <div className="tl-stack" style={{ gap: 12, maxWidth: 760 }}>
          {selected
            ? <h2 className="tl-section-title">{t.heading} <span className="tl-em">{t.em}</span></h2>
            : <h1 className="tl-statement">{t.heading} <span className="tl-em">{t.em}</span></h1>}
          <p className="tl-note" style={{ fontSize: 18 }}>{t.lede}</p>
          <p className="tl-note" style={{ fontSize: 14 }}>{t.note}</p>
        </div>
        <dl className="tl-world-stats">
          <div><dt>{t.stats.topics}</dt><dd>{w.topics}</dd></div>
          <div><dt>{t.stats.countries}</dt><dd>{w.byCountry.filter((c) => c.count).length}</dd></div>
          <div><dt>{t.stats.updated}</dt><dd>{w.updated}</dd></div>
        </dl>
      </section>

      <div className="tl-split tl-split-rule" style={{ marginTop: 24 }}>
        <div><WorldRanking rows={w.rows} /></div>
        <aside className="tl-stack" aria-label="පැති තීරුව" style={{ gap: 32 }}>
          {multi.length ? <TrendingList ranked highlight={t.multi[0]} title={t.multi[1]} items={multi.map((r) => ({ title: r.term, meta: `${t.countryCount(r.countries.length)} · ${r.countries.join(", ")}`, href: topicHref(r.term) }))} /> : null}
          <section aria-labelledby="by-country-h">
            <h2 id="by-country-h" className="tl-trending-title">{t.byCountry[0]} <span className="tl-em">{t.byCountry[1]}</span></h2>
            <ul className="tl-world-countries">
              {w.byCountry.map((c) => (
                <li key={c.code}>
                  <Link href={`/trending/${c.code.toLowerCase()}`}>
                    <Flag code={c.code} size={28} />
                    <span><strong>{c.name}</strong>{c.top ? <small>{t.top(c.top)}</small> : null}</span>
                    <small>{c.count ? t.trendCount(c.count) : t.awaiting}</small>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/trending">{t.everyCountry}</Link>
          </section>
          <div id="subscribe"><SubscribeForm id="sub-world" title={t.subscribe.title} text={t.subscribe.text} cta={t.subscribe.cta} /></div>
        </aside>
      </div>

      {f.related.length ? (
        <section className="tl-section" aria-labelledby="rel-w-h">
          <div className="tl-section-head"><h2 id="rel-w-h" className="tl-section-title">{t.related[0]} <span className="tl-em">{t.related[1]}</span></h2></div>
          <ul className="tl-chip-row" aria-label={t.related.join(" ")}>
            {f.related.map((r) => <li key={r.label + r.meta}><Link className="tl-chip-link" href={topicHref(r.label)}>{r.label}<span className="tl-chip-tag">{r.meta}</span></Link></li>)}
          </ul>
        </section>
      ) : null}
    </PageChrome>
  );
}
