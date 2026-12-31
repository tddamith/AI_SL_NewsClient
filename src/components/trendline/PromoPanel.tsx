import { Button } from "./Button";
import { Kicker } from "./Kicker";
import type { PromoPanelProps } from "./types";

export function PromoPanel({ tone = "sport", kicker, title, text, cta, href = "#" }: PromoPanelProps) {
  return (
    <aside className={`tl-promo tl-promo-${tone}`}>
      {kicker ? <Kicker>{kicker}</Kicker> : null}
      <h3 className="tl-promo-title">{title}</h3>
      {text ? <p className="tl-promo-text">{text}</p> : null}
      {cta ? <div><Button variant="outline" href={href}>{cta}</Button></div> : null}
    </aside>
  );
}
