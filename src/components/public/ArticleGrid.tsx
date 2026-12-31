import { ArticleCard } from "@/components/trendline";
import { publicCopy } from "@/content/public";
import type { ArticleCardData } from "@/lib/public-api";

/** Story cards. Images use next/image via Media (lazy by default); the first row is eager (above the fold) for LCP. */
export function ArticleGrid({ items, fmt }: { items: ArticleCardData[]; fmt: (iso: string) => string }) {
  return (
    <div className="tl-grid-3">
      {items.map((a) => (
        <ArticleCard key={a.slug} variant="stack" kicker={a.category} tone={a.breaking ? "live" : "default"} title={a.headline} excerpt={a.excerpt} date={`${fmt(a.published_at)} · ${publicCopy.minRead(a.reading_minutes)}`}
          href={`/news/${a.slug}`} image={a.featured_image?.url} imageAlt={a.featured_image?.alt} />
      ))}
    </div>
  );
}
