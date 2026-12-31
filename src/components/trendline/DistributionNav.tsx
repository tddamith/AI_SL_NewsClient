import Link from "next/link";
import { distributionNav } from "@/content/distribution";
import { StickyBar } from "./StickyBar";

/** Tabs across the built Social distribution screens (reuses the Marketing tab style). Sticky on scroll via StickyBar. */
export function DistributionNav({ current }: { current: string }) {
  return <StickyBar className="tl-adm-top"><nav className="tl-mk-tabs" aria-label="Social distribution">{distributionNav.map((n) => <Link key={n.href} href={n.href} aria-current={n.href === current ? "page" : undefined}>{n.label}</Link>)}</nav></StickyBar>;
}
