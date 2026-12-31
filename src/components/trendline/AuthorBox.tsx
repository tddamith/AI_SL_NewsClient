import Link from "next/link";
import { Badge } from "./Badge";
import { Media } from "./Media";
import type { AuthorBoxProps } from "./types";
import { toHref, toLabel } from "./utils";

export function AuthorBox({ name, role, bio, image, short, tone = "trend", links }: AuthorBoxProps) {
  return (
    <section className="tl-author" aria-label="ලේඛකයා ගැන">
      <span className="tl-author-photo">{image ? <Media src={image} alt="" ratio="1 / 1" /> : <Badge name={name} short={short} tone={tone} />}</span>
      <div className="tl-author-text">
        <p className="tl-author-name">{name}{role ? <span>{role}</span> : null}</p>
        {bio ? <p className="tl-author-bio">{bio}</p> : null}
        {links?.length ? <ul className="tl-author-links">{links.map((l) => <li key={toLabel(l)}><Link href={toHref(l)}>{toLabel(l)}</Link></li>)}</ul> : null}
      </div>
    </section>
  );
}
