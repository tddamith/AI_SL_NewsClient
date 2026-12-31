import Link from "next/link";
import type { HeadlineLinksProps } from "./types";

export function HeadlineLinks({ items }: HeadlineLinksProps) {
  return <ul className="tl-headlines">{items.map((it) => <li key={it.title}><Link href={it.href ?? "#"}>{it.title}</Link>{it.meta ? <span>{it.meta}</span> : null}</li>)}</ul>;
}
