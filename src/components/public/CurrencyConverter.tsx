"use client";

import { useId, useState } from "react";
import { CURRENCIES, moneyCopy, type Currency } from "@/content/money";

const pill = (on: boolean) => ({ minHeight: 44, padding: "0 14px", borderRadius: 2, font: "600 14px/1.4 var(--tl-font-sans)", cursor: "pointer", border: "1px solid var(--tl-rule)", background: on ? "var(--tl-ink)" : "var(--tl-surface)", color: on ? "var(--tl-paper)" : "var(--tl-ink)" }) as const;

/** Currency converter. `rates` are units per 1 USD from the live feed; any pair is converted through USD. */
export function CurrencyConverter({ rates }: { rates: Record<Currency, number> }) {
  const id = useId();
  const [amount, setAmount] = useState("100");
  const [from, setFrom] = useState<Currency>("USD");
  const [to, setTo] = useState<Currency>("LKR");
  const rate = rates[to] / rates[from];
  const n = parseFloat(amount);
  const fmt = (v: number, d = 2) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const group = (label: string, value: Currency, set: (c: Currency) => void) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <span style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>{label}</span>
      <div role="group" aria-label={label} style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {CURRENCIES.map((c) => <button key={c} type="button" aria-pressed={c === value} onClick={() => set(c)} style={pill(c === value)}>{c}</button>)}
      </div>
    </div>
  );
  return (
    <div style={{ background: "var(--tl-paper-raised)", padding: 24, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 20, alignItems: "end" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <label htmlFor={`${id}-amt`} style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>{moneyCopy.amount}</label>
        <input id={`${id}-amt`} className="tl-input" type="number" min="0" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} style={{ minHeight: 52, fontSize: 20 }} />
      </div>
      {group(moneyCopy.from, from, setFrom)}
      {group(moneyCopy.to, to, setTo)}
      <div style={{ display: "flex", flexDirection: "column", gap: 6, gridColumn: "1 / -1" }} aria-live="polite">
        <span style={{ font: "600 36px/1.4 var(--tl-font-display)", fontVariantNumeric: "tabular-nums" }}>{Number.isFinite(n) ? fmt(n * rate) : "0.00"} {to}</span>
        <span style={{ font: "400 13px/1.4 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>1 {from} = {fmt(rate, rate < 1 ? 4 : 2)} {to}</span>
      </div>
    </div>
  );
}
