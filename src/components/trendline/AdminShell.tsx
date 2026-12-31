import Link from "next/link";
import type { ReactNode } from "react";
import { admin } from "@/content/admin";
import { Logo } from "./Logo";
import { SignOutButton } from "./SignOutButton";
import { StickyBar } from "./StickyBar";

/** Local extension: black sidebar + content column for admin screens. The sidebar is fixed-width and sticky; on small screens it becomes a top bar with a scrolling link row. `aside` sits at the foot of the sidebar, above Sign out. */
export function AdminShell({ current, aside, children }: { current: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="tl-adm">
      <StickyBar as="nav" className="tl-adm-side" label={admin.navLabel}>
        <div className="tl-adm-brand"><Logo size={64} href="/dashboard" /><small>{admin.label}</small></div>
        <ul>{admin.nav.map((n) => <li key={n.href}><Link href={n.href} aria-current={n.href === current ? "page" : undefined}>{n.label}</Link></li>)}</ul>
        <div className="tl-adm-foot">{aside}<Link className="tl-adm-site" href="/">{admin.viewSite}</Link><SignOutButton /></div>
      </StickyBar>
      <main className="tl-adm-main">{children}</main>
    </div>
  );
}
