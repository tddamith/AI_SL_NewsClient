import { Kicker } from "./Kicker";
import type { ScoreCardProps, ScoreTeam } from "./types";
import { cx } from "./utils";

export function ScoreCard({ league, status = "live", minute, kickoff, home, away, leader, note }: ScoreCardProps) {
  const lead = leader ?? (typeof home.score === "number" && typeof away.score === "number" ? (home.score > away.score ? "home" : away.score > home.score ? "away" : null) : null);
  const row = (t: ScoreTeam, side: "home" | "away") => (
    <div className={cx("tl-score-row", lead === side && "is-lead")}>
      <span className="tl-score-team">{t.short ? <span className="tl-score-abbr">{t.short}</span> : null}{t.name}</span>
      <span className="tl-score-num">{t.score ?? "–"}</span>
    </div>
  );
  return (
    <article className="tl-score" aria-label={`${home.name} v ${away.name}`}>
      <div className="tl-score-head">
        <span className="tl-score-league">{league}</span>
        {status === "live" ? <Kicker tone="live">{`සජීවී${minute ? ` · ${minute}` : ""}`}</Kicker> : <Kicker>{status === "ft" ? "අවසන්" : kickoff ?? "ඉදිරියට"}</Kicker>}
      </div>
      {row(home, "home")}{row(away, "away")}
      {note ? <p className="tl-score-foot">{note}</p> : null}
    </article>
  );
}
