import type { ArticleBodyProps } from "./types";

export function ArticleBody({ children }: ArticleBodyProps) {
  return <div className="tl-prose">{children}</div>;
}
