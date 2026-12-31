import { Fragment, type ReactNode } from "react";

export function cx(...a: Array<string | false | null | undefined>) {
  return a.filter(Boolean).join(" ");
}

/** Headline = title + serif-italic emphasis + after (`.tl-em`). Sentence case. */
export function Emph({ text, em, after }: { text: ReactNode; em?: string; after?: string }) {
  return (
    <Fragment>
      {text}
      {em ? <>{" "}<em className="tl-em">{em}</em></> : null}
      {after ? ` ${after}` : null}
    </Fragment>
  );
}

export const toLabel = (it: string | { label: string; href?: string }) => (typeof it === "string" ? it : it.label);
export const toHref = (it: string | { label: string; href?: string }) => (typeof it === "string" ? "#" : it.href ?? "#");
