import Link from "next/link";
import { Badge } from "./Badge";
import type { SideNavProps } from "./types";
import { cx } from "./utils";

export function SideNav({ title, items, active, badges }: SideNavProps) {
  return (
    <nav className="tl-sidenav" aria-label={title ?? "Sections"}>
      {title ? <h2 className="tl-sidenav-title">{title}</h2> : null}
      <ul>
        {items.map((raw) => {
          const it = typeof raw === "string" ? { label: raw } : raw;
          return (
            <li key={it.label}>
              <Link className={cx("tl-sidenav-link", badges && "has-badge")} href={it.href ?? "#"} aria-current={it.active || it.label === active ? "page" : undefined}>
                {badges ? <Badge name={it.label} short={it.short} tone={it.tone} logo={it.logo} /> : null}
                <span>{it.label}</span>
                {it.meta ? <span className="tl-sidenav-meta">{it.meta}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
