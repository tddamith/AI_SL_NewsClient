import Link from "next/link";
import type { TickerProps } from "./types";
import { cx } from "./utils";

/** Marquee is opt-in (`animate`); it pauses on hover/focus and stops under prefers-reduced-motion (CSS). */
export function Ticker({ tone = "trend", items, label, animate }: TickerProps) {
  const list = animate ? [...items, ...items] : items;
  return (
    <section className={cx("tl-ticker", `tl-ticker-${tone}`, animate && "is-moving")} aria-label={tone === "sport" ? "සජීවී ලකුණු" : "දැන් ජනප්‍රිය"}>
      <div className="tl-ticker-band">
        <span className="tl-ticker-label">{tone === "sport" ? <span className="tl-dot" /> : null}{label ?? (tone === "sport" ? "සජීවී" : "ප්‍රවණතා")}</span>
        <div className="tl-ticker-viewport">
          <ul className="tl-ticker-track">
            {list.map((it, i) => {
              const copy = i >= items.length;
              return (
                <li key={i} aria-hidden={copy || undefined}>
                  <Link className="tl-ticker-item" href={it.href ?? "#"} tabIndex={copy ? -1 : undefined}>
                    {it.live ? <span className="tl-dot" title="සජීවී" /> : null}
                    <span>{it.label}</span>
                    <span className="tl-chip">{it.value}{it.suffix ? <small>{it.suffix}</small> : null}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
