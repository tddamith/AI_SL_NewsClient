import Link from "next/link";
import { Logo } from "./Logo";
import type { SiteFooterProps } from "./types";
import { toHref, toLabel } from "./utils";

/** Black block with the logo and links, then the brand strip with the legal line. */
export function SiteFooter({ name, links = [], note }: SiteFooterProps) {
  return (
    <footer className="tl-footer">
      <div className="tl-footer-main">
        <Logo name={name} size={88} />
        <ul>{links.map((l) => <li key={toLabel(l)}><Link href={toHref(l)}>{toLabel(l)}</Link></li>)}</ul>
      </div>
      {note ? <p>{note}</p> : null}
    </footer>
  );
}
