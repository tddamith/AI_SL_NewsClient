"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";
import { SectionsMenu } from "./SectionsMenu";
import { ThemeToggle } from "./ThemeToggle";
import type { NavBarProps } from "./types";
import { toHref, toLabel } from "./utils";

/**
 * Main navigation. The current section is detected from the URL (so it is right on every page, including /trending/lk or /category/sport);
 * the `active` prop is only a fallback for pages whose URL doesn't belong to a nav item.
 */
export function NavBar({ items, active }: NavBarProps) {
  const path = usePathname();
  const links = items.map((it) => {
    const label = toLabel(it);
    const href = toHref(it);
    const here = href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
    return { label, href, here };
  });
  // longest matching href wins (so /category/sport beats a shorter prefix)
  const current = links.filter((l) => l.here).sort((a, b) => b.href.length - a.href.length)[0]?.label ?? (active || undefined);

  return (
    <nav className="tl-nav" aria-label="ප්‍රධාන මෙනුව">
      <SectionsMenu links={links.map((l) => ({ label: l.label, href: l.href }))} />
      <ul className="tl-nav-list">
        {links.map((l) => <li key={l.label}><Link href={l.href} aria-current={l.label === current ? "page" : undefined}>{l.label}</Link></li>)}
      </ul>
      <ThemeToggle />
      <Link className="tl-icon-btn tl-nav-search" href="/search" aria-label="සොයන්න"><Icon name="search" /></Link>
    </nav>
  );
}
