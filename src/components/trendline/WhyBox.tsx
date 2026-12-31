import type { WhyBoxProps } from "./types";

export function WhyBox({ label = "මිනිසුන් සොයන්නේ ඇයි?", volume, summary, reasons, meta }: WhyBoxProps) {
  return (
    <aside className="tl-why" aria-label={label}>
      <div className="tl-why-head"><span className="tl-why-label">{label}</span>{volume ? <span className="tl-why-volume">{volume}</span> : null}</div>
      {summary ? <p className="tl-why-summary">{summary}</p> : null}
      {reasons?.length ? <ol className="tl-why-list">{reasons.map((r, i) => <li key={i}>{r}</li>)}</ol> : null}
      {meta ? <p className="tl-why-meta">{meta}</p> : null}
    </aside>
  );
}
