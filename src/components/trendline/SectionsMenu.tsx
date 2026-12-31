"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icon";

export interface MenuLink { label: string; href: string }

/**
 * Local extension: the hamburger that lists every section. Opens a panel under the button, closes on Esc, outside click or choosing a link,
 * and returns focus to the button. Used by `NavBar` and by the phone masthead.
 */
export function SectionsMenu({ links, className = "tl-icon-btn", wrapClassName = "tl-nav-menu" }: { links: MenuLink[]; className?: string; wrapClassName?: string }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const here = (h: string) => (h === "/" ? path === "/" : path === h || path.startsWith(`${h}/`));
  const current = links.filter((l) => here(l.href)).sort((a, b) => b.href.length - a.href.length)[0]?.label;
  const id = useId();
  const wrap = useRef<HTMLSpanElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    const click = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", key);
    document.addEventListener("mousedown", click);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("mousedown", click); };
  }, [open]);

  return (
    <span className={`tl-menu ${wrapClassName}`} ref={wrap}>
      <button ref={btn} type="button" className={className} aria-label="සියලු අංශ" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        <Icon name={open ? "close" : "menu"} />
      </button>
      {open ? (
        <div id={id} className="tl-menu-panel" role="region" aria-label="සියලු අංශ">
          <ul>
            {links.map((l) => (
              <li key={l.label}><Link href={l.href} aria-current={l.label === current ? "page" : undefined} onClick={() => setOpen(false)}>{l.label}</Link></li>
            ))}
            <li className="tl-menu-sep"><Link href="/search" onClick={() => setOpen(false)}>සොයන්න</Link></li>
          </ul>
        </div>
      ) : null}
    </span>
  );
}
