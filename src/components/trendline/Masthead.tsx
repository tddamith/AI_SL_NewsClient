import Link from "next/link";
import { site } from "@/config/site";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { SectionsMenu } from "./SectionsMenu";
import type { MastheadProps } from "./types";

const MENU = [site.nav[0], { label: "නවතම පුවත්", href: "/news" }, ...site.nav.slice(1)];

export function Masthead({ name, date, edition, updated, places, stat, aside, href }: MastheadProps) {
  return (
    <header className="tl-masthead">
      <SectionsMenu links={MENU} wrapClassName="tl-mast-only-sm" />
      <div className="tl-mast-left">
        <strong>{edition}</strong>
        <span>{updated}</span>
        {places ? <span className="tl-mast-places">{places}</span> : null}
      </div>
      <div className="tl-mast-box">
        <Logo name={name} href={href ?? "/"} />
        {date ? <span className="tl-mast-date">{date}</span> : null}
      </div>
      <div className="tl-mast-right">
        {stat ? <><span className="tl-mast-stat-num">{stat.value}</span><span className="tl-mast-stat-label">{stat.label}</span></> : aside ?? null}
      </div>
      <Link className="tl-icon-btn tl-mast-only-sm" href="/search" aria-label="සොයන්න"><Icon name="search" /></Link>
    </header>
  );
}
