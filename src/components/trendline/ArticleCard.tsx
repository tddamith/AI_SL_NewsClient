import Link from "next/link";
import { Button } from "./Button";
import { Kicker } from "./Kicker";
import { Media } from "./Media";
import type { ArticleCardProps } from "./types";
import { Emph } from "./utils";

export function ArticleCard({ variant = "side", title, emphasis, after, kicker, tone, excerpt, date, image, imageAlt, imageLabel, href = "#", cta }: ArticleCardProps) {
  const headline = <h3 className="tl-card-title"><Link href={href} className="tl-hit-link"><Emph text={title} em={emphasis} after={after} /></Link></h3>;
  const ratio = variant === "side" ? "3 / 4" : variant === "stack" ? "1 / 1" : "4 / 3";
  const media = <Media src={image} alt={imageAlt} label={imageLabel} ratio={ratio} />;
  const k = kicker ? <Kicker tone={tone}>{kicker}</Kicker> : null;
  const d = date ? <p className="tl-card-date">{date}</p> : null;
  const ex = excerpt ? <p className="tl-card-excerpt">{excerpt}</p> : null;
  const c = cta ? <div><Button variant="link" href={href}>{cta}</Button></div> : null;

  if (variant === "row") return <article className="tl-card tl-card-row tl-card-row-end tl-hit-card"><Media src={image} alt={imageAlt} label={imageLabel} ratio="4 / 3" /><div className="tl-card-text">{k}{headline}{d}{ex}{c}</div></article>;
  if (variant === "compact") return <article className="tl-card tl-card-compact tl-hit-card"><div>{k}{headline}{d}</div>{media}</article>;
  if (variant === "stack") return <article className="tl-card tl-card-stack tl-hit-card"><div className="tl-card-top"><div className="tl-card-text">{k}{headline}{d}</div>{media}</div>{ex}{c}</article>;
  return <article className="tl-card tl-card-side tl-hit-card"><div className="tl-card-text">{k}{headline}{ex}{c}</div>{media}</article>;
}
