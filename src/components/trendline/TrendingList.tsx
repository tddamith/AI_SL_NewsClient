import Link from "next/link";
import { Media } from "./Media";
import type { TrendingListProps } from "./types";
import { cx } from "./utils";

export function TrendingList({ highlight = "Trending", title = "Stories", items, ranked }: TrendingListProps) {
  return (
    <section className={cx("tl-trending", ranked && "is-ranked")}>
      <h2 className="tl-trending-title"><em>{highlight}</em> {title}</h2>
      <ol>
        {items.map((it, i) => (
          <li key={`${it.title}-${i}`}>
            {ranked ? <span className="tl-trending-rank" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span> : <Media src={it.image} alt={it.imageAlt} ratio="16 / 11" />}
            <div>
              <Link className="tl-trending-item" href={it.href ?? "#"}>{it.title}{it.emphasis ? <> <em>{it.emphasis}</em></> : null}{it.after ? ` ${it.after}` : null}</Link>
              {it.meta ? <p className="tl-trending-meta">{it.meta}</p> : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
