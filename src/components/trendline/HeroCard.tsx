import Link from "next/link";
import { Button } from "./Button";
import { Kicker } from "./Kicker";
import { Media } from "./Media";
import { ShareButton } from "./ShareButton";
import type { HeroCardProps } from "./types";
import { cx, Emph } from "./utils";

export function HeroCard({ title, emphasis, after, kicker, tone, excerpt, author, authorImage, date, image, imageAlt, imageLabel, href = "#", cta, layout = "stack" }: HeroCardProps) {
  return (
    <article className={cx("tl-hero", "tl-hit-card", layout === "split" && "tl-hero-split", layout === "center" && "tl-hero-center")}>
      <Media src={image} alt={imageAlt} label={imageLabel ?? "ප්‍රධාන රූපය"} ratio={layout === "split" ? "4 / 3" : "16 / 9"} />
      <div className="tl-hero-body">
        <div className="tl-hero-head">
          <Kicker tone={tone}>{kicker ?? "ප්‍රවණතාව"}</Kicker>
          <ShareButton title={title} href={href} />
        </div>
        <h2 className="tl-hero-title"><Link href={href} className="tl-hit-link"><Emph text={title} em={emphasis} after={after} /></Link></h2>
        {excerpt ? <p className="tl-hero-excerpt">{excerpt}</p> : null}
        {cta ? <div><Button variant="link" href={href}>{cta}</Button></div> : null}
        {author ? (
          <div className="tl-byline">
            <span className="tl-avatar"><Media src={authorImage} ratio="1 / 1" /></span>
            <span><span className="tl-byline-name">{author}</span>{date ? <span className="tl-byline-date">{date}</span> : null}</span>
          </div>
        ) : null}
      </div>
    </article>
  );
}
