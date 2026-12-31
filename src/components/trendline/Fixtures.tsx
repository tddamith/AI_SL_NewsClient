import Link from "next/link";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Kicker } from "./Kicker";
import type { FixtureTeam, FixturesProps } from "./types";
import { cx } from "./utils";

const team = (t: string | FixtureTeam): FixtureTeam => (typeof t === "string" ? { name: t } : t);

export function Fixtures({ highlight = "තරග", title = "කාලසටහන", zone, events, cta, href = "#" }: FixturesProps) {
  return (
    <section className="tl-fixtures" aria-label={`${highlight} ${title}`}>
      <div className="tl-fixtures-head">
        <h2 className="tl-fixtures-title">{highlight} <em>{title}</em></h2>
        {zone ? <span className="tl-fixtures-zone">{zone}</span> : null}
      </div>
      <ol className={cx("tl-fixtures-grid", events.length % 2 === 1 && "is-odd")}>
        {events.map((e, j) => {
          const st = e.status ?? "upcoming", home = team(e.home), away = team(e.away);
          const hs = e.homeScore, as = e.awayScore, scored = hs != null || as != null;
          const lead = scored && typeof hs === "number" && typeof as === "number" ? (hs > as ? "home" : as > hs ? "away" : null) : null;
          const row = (t: FixtureTeam, sc: number | string | undefined, side: "home" | "away") => (
            <span className={cx("tl-fixture-team", lead === side && "is-lead")}>
              <Badge name={t.name} short={t.short} tone={t.tone} logo={t.logo} /><span className="tl-fixture-name">{t.name}</span>
              {scored ? <span className="tl-fixture-pts">{sc ?? "–"}</span> : null}
            </span>
          );
          return (
            <li key={j} className={cx("tl-fixture", `is-${st}`)}>
              <Link className="tl-fixture-teams" href={e.href ?? "#"} aria-label={`${home.name} v ${away.name}`}>{row(home, hs, "home")}{row(away, as, "away")}</Link>
              <span className="tl-fixture-when">
                {st === "live" ? <><Kicker tone="live">සජීවී</Kicker>{e.clock ? <span className="tl-fixture-day">{e.clock}</span> : null}</>
                  : st === "ft" ? <><span className="tl-fixture-day">{e.day ?? ""}</span><strong>අවසන්</strong></>
                  : <>{e.day ? <span className="tl-fixture-day">{e.day}</span> : null}<strong>{e.time}</strong></>}
              </span>
              <p className="tl-fixture-league">{e.league}{e.channel ? ` · ${e.channel}` : null}</p>
            </li>
          );
        })}
      </ol>
      {cta ? <div><Button variant="link" href={href}>{cta}</Button></div> : null}
    </section>
  );
}
