import type { Metadata } from "next";
import { PageChrome } from "@/components/public/PageChrome";
import { SearchBox } from "@/components/public/SearchBox";
import { ArticleCard, Button } from "@/components/trendline";
import { publicCopy as t } from "@/content/public";
import { getNewsList } from "@/lib/news-list";

export const metadata: Metadata = { title: t.notFound.title, robots: { index: false, follow: true } };

/** Every missing URL and `notFound()` call: say so plainly, then give the reader somewhere to go. */
export default async function NotFound() {
  const latest = (await getNewsList(1)).items.slice(0, 6);
  return (
    <PageChrome>
      <section className="tl-stack" style={{ padding: "32px 0 8px", gap: 16, maxWidth: 880 }}>
        <h1 className="tl-statement" style={{ fontSize: 56 }}>{t.notFound.heading} <span className="tl-em">{t.notFound.em}</span></h1>
        <p className="tl-note">{t.notFound.lede}</p>
        <SearchBox defaultValue="" label={t.search.label} placeholder={t.search.placeholder} button={t.search.button} />
        <div><Button variant="outline" href="/">{t.notFound.home}</Button></div>
      </section>
      {latest.length ? (
        <section className="tl-stack" aria-labelledby="nf-latest" style={{ marginTop: 40, gap: 0 }}>
          <h2 id="nf-latest" className="tl-section-title">{t.notFound.latest}</h2>
          {latest.map((a) => <ArticleCard key={a.key} variant="row" mediaEnd kicker={a.kicker} tone={a.tone} title={a.title} date={a.date} excerpt={a.excerpt} href={a.href} image={a.image} imageAlt={a.imageAlt} />)}
        </section>
      ) : null}
    </PageChrome>
  );
}
