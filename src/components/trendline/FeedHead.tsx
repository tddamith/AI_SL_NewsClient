import { Badge } from "./Badge";
import { Button } from "./Button";
import type { FeedHeadProps } from "./types";

export function FeedHead({ title, sub, short, tone, logo, cta, href = "#" }: FeedHeadProps) {
  return (
    <div className="tl-feedhead">
      <Badge name={title} short={short} tone={tone} logo={logo} />
      <div className="tl-feedhead-text">
        <h2 className="tl-feedhead-title">{title}</h2>
        {sub ? <p className="tl-feedhead-sub">{sub}</p> : null}
      </div>
      {cta ? <div className="tl-feedhead-cta"><Button variant="link" href={href}>{cta}</Button></div> : null}
    </div>
  );
}
