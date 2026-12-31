import { Kicker } from "./Kicker";
import { Media } from "./Media";
import type { ArticleHeaderProps } from "./types";

/** Renders the page's `h1`. */
export function ArticleHeader({ kicker, tone = "trend", trend, title, dek, author = "පුවත් අංශය", date, dateTime, updated, readTime, image, imageAlt, imageLabel, caption }: ArticleHeaderProps) {
  return (
    <header className="tl-article-head">
      <div className="tl-article-kickers">{kicker ? <Kicker tone={tone}>{kicker}</Kicker> : null}{trend ? <span className="tl-article-trend">{trend}</span> : null}</div>
      <h1 className="tl-article-title">{title}</h1>
      {dek ? <p className="tl-article-dek">{dek}</p> : null}
      <div className="tl-article-meta">
        <span><strong>{author}</strong></span>
        {date ? <time dateTime={dateTime}>{date}</time> : null}
        {updated ? <span>යාවත්කාලීන: {updated}</span> : null}
        {readTime ? <span>{readTime}</span> : null}
      </div>
      {image === false ? null : (
        <figure className="tl-figure">
          <Media src={image} alt={imageAlt} label={imageLabel ?? "ප්‍රධාන රූපය"} ratio="16 / 9" />
          {caption ? <figcaption>{caption}</figcaption> : null}
        </figure>
      )}
    </header>
  );
}
