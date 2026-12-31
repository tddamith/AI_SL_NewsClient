import Link from "next/link";
import { marketing as t } from "@/content/marketing";
import { StickyBar } from "./StickyBar";

/** Local extension: title block and section tabs shared by the marketing screens. */
export function MarketingHeader({ current, kicker, title, titleEm }: { current: string; kicker: string; title: string; titleEm: string }) {
  return (
    <>
      <header>
        <p className="tl-kw-label"><em>{kicker}</em></p>
        <h1 className="tl-kw-title">{title} <em>{titleEm}</em></h1>
      </header>
      <StickyBar className="tl-adm-top">
        <nav className="tl-mk-tabs" aria-label={t.tabsLabel}>
          {t.tabs.map((x) => <Link key={x.href} href={x.href} aria-current={x.href === current ? "page" : undefined}>{x.label}</Link>)}
        </nav>
      </StickyBar>
    </>
  );
}
