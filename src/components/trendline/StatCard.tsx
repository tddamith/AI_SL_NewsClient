import { Kicker } from "./Kicker";
import type { StatCardProps } from "./types";

export function StatCard({ kicker, value, suffix, label, source }: StatCardProps) {
  return (
    <article className="tl-stat">
      {kicker ? <Kicker>{kicker}</Kicker> : null}
      <div>
        <div className="tl-stat-num">{value}{suffix ? <small>{suffix}</small> : null}</div>
        <p className="tl-stat-label">{label}</p>
      </div>
      {source ? <p className="tl-stat-source">{source}</p> : null}
    </article>
  );
}
