import Link from "next/link";
import { Flag } from "./Flag";
import { TrendRows } from "./TrendRows";
import { TRENDS_BATCH, TRENDS_INITIAL } from "@/content/countries";
import { inCountry } from "@/content/public";
import { before, searches } from "@/lib/si";
import type { CountryTrendsProps } from "./types";

/** Local extension: one country's live Google Trends block (#1 trend with its news, then at least five more with a photo; more load as you scroll). `initial`/`batch` override the section's default size (used to give the lead country more room). */
export function CountryTrends({ data: c, initial = TRENDS_INITIAL, batch = TRENDS_BATCH }: CountryTrendsProps & { initial?: number; batch?: number }) {
  const [lead, ...rest] = c.trends;
  return (
    <article className="tl-feed-block" aria-label={`${inCountry(c.name)} ප්‍රවණතා`}>
      <div className="tl-feedhead">
        <Flag code={c.code} />
        <div className="tl-feedhead-text">
          <h2 className="tl-feedhead-title">{c.name}</h2>
          <p className="tl-feedhead-sub">{lead ? `ප්‍රවණතා ${c.count} · ${inCountry(c.name)} මිනිසුන් මේ මොහොතේ සොයන දේ` : "සෙවුම් ප්‍රවණතා සහ ඒ පිටුපස ඇති පුවත්"}</p>
        </div>
      </div>

      {lead ? (
        <>
          <section className="tl-trend-lead" aria-label={`${inCountry(c.name)} අංක 1`}>
            <div className="tl-trend-lead-meta">
              <span className="tl-kicker tl-kicker-trend"><Flag code={c.code} size={12} inline /> {inCountry(c.name)} අංක 1</span>
              <strong>{searches(lead.trafficLabel)}</strong>
              <span>· {before(lead.ago)} ඇරඹිණි</span>
            </div>
            <h3 className="tl-trend-lead-term">{lead.term}</h3>
            {lead.news.length ? (
              <ol className="tl-trend-news">
                {lead.news.map((n) => (
                  <li key={n.href} className="tl-hit-card">
                    <Link href={n.href} className="tl-hit-link">{n.title}</Link>
                    <span className="tl-trend-source">{n.source}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="tl-trend-empty">තවම පුවත් නොමැත. <a href={lead.searchUrl} target="_blank" rel="noopener noreferrer">සෙවුම් ප්‍රතිඵල බලන්න</a></p>
            )}
          </section>

          <TrendRows trends={rest} name={c.name} initial={initial - 1} batch={batch} />

          <div className="tl-trend-foot">
            <span>{c.updated}ට යාවත්කාලීන විය · සෙවුම් ගණන ආසන්න අගයන් වේ</span>
          </div>
        </>
      ) : (
        <div className="tl-trend-placeholder">
          <p>{inCountry(c.name)} ප්‍රවණතා තවම නොමැත</p>
          <p>දත්ත ලැබුණු වහාම මෙම කොටස පිරෙනු ඇත.</p>
        </div>
      )}
    </article>
  );
}
