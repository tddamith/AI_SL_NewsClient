"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { searches } from "@/lib/si";
import type { RewindCategory } from "@/lib/year-rewind";

/** Tabbed top-10 for /2026 (design P7Year2026). Data is passed in from the server; only the selected tab is client state. */
export function RewindTabs({ tabs }: { tabs: RewindCategory[] }) {
  const [active, setActive] = useState(tabs[0]?.api ?? "");
  const uid = useId();
  const current = tabs.find((t) => t.api === active) ?? tabs[0];
  if (!current) return null;
  return (
    <>
      <div role="tablist" aria-label="අංශය" className="tl-rewind-tabs">
        {tabs.map((t) => (
          <button key={t.api} type="button" role="tab" id={`${uid}-${t.api}`} aria-selected={t.api === current.api} aria-controls={`${uid}-panel`} className="tl-rewind-tab" onClick={() => setActive(t.api)}>{t.label}</button>
        ))}
      </div>
      <ol className="tl-rewind-list" role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-${current.api}`}>
        {current.rows.map((row) => (
          <li key={row.term}>
            <span style={{ font: "500 30px/1.4 var(--tl-font-display)", color: "var(--tl-brand-ink)" }}>{String(row.rank).padStart(2, "0")}</span>
            <span style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
              <Link href={row.href} style={{ font: "600 21px/1.4 var(--tl-font-display)", textDecoration: "none" }}>{row.term}</Link>
              <span style={{ display: "block", height: 6, background: "var(--tl-rule-soft)" }}><span style={{ display: "block", height: 6, width: `${row.share}%`, background: "var(--tl-brand-ink)" }} /></span>
              <span style={{ font: "400 13px/1.4 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>{row.label ? `${searches(row.label)} · ` : ""}{row.country}</span>
            </span>
            <Link href={row.href} style={{ font: "600 13px/1.4 var(--tl-font-sans)", color: "var(--tl-brand-ink)" }}>ඇයි?</Link>
          </li>
        ))}
      </ol>
    </>
  );
}
