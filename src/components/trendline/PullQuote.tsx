import type { PullQuoteProps } from "./types";

export function PullQuote({ quote, cite, children }: PullQuoteProps) {
  return (
    <figure className="tl-quote">
      <span className="tl-quote-mark" aria-hidden="true">“</span>
      <blockquote>{children ?? quote}</blockquote>
      {cite ? <figcaption>{cite}</figcaption> : null}
    </figure>
  );
}
