"use client";

import type { ReactNode } from "react";
import { useScrollState } from "@/lib/use-scroll-state";

/** Local extension: exposes page scroll state as data-scrolled / data-hidden so CSS can animate a sticky bar (styles .tl-sticky). */
export function StickyBar({ as: Tag = "div", className, label, hideOnScroll = true, children }: { as?: "div" | "nav"; className?: string; label?: string; hideOnScroll?: boolean; children: ReactNode }) {
  const { isScrolled, isHidden } = useScrollState({ hideAfter: hideOnScroll ? 200 : 0 });
  return <Tag className={className} aria-label={label} data-scrolled={isScrolled} data-hidden={isHidden}>{children}</Tag>;
}
