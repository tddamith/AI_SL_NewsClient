import type { Metadata } from "next";
import Link from "next/link";
import { PageChrome } from "@/components/public/PageChrome";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { SubscribeForm } from "@/components/trendline";
import { RewindTabs } from "@/components/public/RewindTabs";
import { publicCopy } from "@/content/public";
import { searches } from "@/lib/si";
import { breadcrumbLd, collectionLd, listMetadata, withTrending } from "@/lib/seo";
import { getRewind } from "@/lib/year-rewind";
import { YEAR } from "@/lib/year-in-search";

const title = `${YEAR}: අප සෙවූ දේ`;
const description = `${YEAR} වසරේ මිනිසුන් වැඩිපුරම සෙවූ දේ, සමස්තයක් ලෙස සහ එක් එක් අංශය අනුව, ඒ පිටුපස ඇති පුවත් සමඟ.`;
const crumb = `${YEAR} සෙවුම්`;
const PALETTE = [["#c40a4b", "#fff"], ["#ffe306", "#000"], ["#000", "#fff"], ["#f0c3d2", "#000"], ["#5a1230", "#fff"], ["#fbe9ef", "#000"]] as const;
const day = (iso: string) => new Intl.DateTimeFormat("si-LK", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));

export async function generateMetadata(): Promise<Metadata> {
  const r = await getRewind();
  return listMetadata({ title: title, description: withTrending(description, r.overall.slice(0, 3).map((t) => t.term)), path: "/2026", noindex: !r.overall.length });
}

/** /2026 · Rewind page. Data: lib/year-rewind.ts (collector API /api/v1/trends, all-time topics filtered to the year). Design: P7Year2026. */
export default async function Year2026Page() {
  const r = await getRewind();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [collectionLd(title, "/2026", description, r.overall.map((t) => ({ name: t.term, path: t.href }))), breadcrumbLd([{ name: "මුල් පිටුව", path: "/" }, { name: publicCopy.breadcrumb.trending, path: "/trending" }, { name: crumb }])],
  };

  const stories = r.categories.slice(0, 4);
  const oddities = (r.categories.find((c) => c.api === "other")?.rows ?? []).slice(0, 8);
  return (
    <PageChrome active="/trending" banner="none">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ name: publicCopy.breadcrumb.trending, path: "/trending" }, { name: crumb }]} />

          <section className="tl-rewind tl-rewind-hero" aria-labelledby="yr-h">
            <div className="tl-rewind-copy">
              <span className="tl-rewind-tag">වසරේ ආවර්ජනය</span>
              <h1 id="yr-h">{YEAR}: අප <em>සෙවූ දේ</em></h1>
              <p>{description}</p>
              <div className="tl-rewind-actions">
                {r.overall.length ? <a href="#top1" className="tl-rewind-cta">අංක 1 මාතෘකා බලන්න</a> : null}
                {r.categories.length ? <a href="#explore" className="tl-rewind-cta tl-rewind-cta-ghost">සියලු ලැයිස්තු බලන්න</a> : null}
              </div>
            </div>
            <div className="tl-rewind-art" aria-hidden="true">
              <svg viewBox="0 0 520 520" width="520" height="520">
                {[26, 52, 78, 104, 130, 156, 182, 208, 234].map((rad, i) => <circle key={rad} cx="260" cy="260" r={rad} fill="none" stroke={["#ffe306", "#f0c3d2", "#fff", "#c40a4b"][i % 4]} strokeOpacity={0.9 - i * 0.08} strokeWidth="2" strokeDasharray={`${5 + i * 2} ${8 + i * 2}`} transform={`rotate(${i * 23} 260 260)`} />)}
                <circle cx="260" cy="260" r="21" fill="#ffe306" /><circle cx="258.1" cy="258.1" r="5.5" fill="none" stroke="#000" strokeWidth="2.3" /><path d="M262.2 262.2 l4.9 4.9" stroke="#000" strokeWidth="2.3" strokeLinecap="round" />
              </svg>
              <span className="tl-rewind-year">{YEAR}</span>
            </div>
          </section>

          {!r.overall.length ? (
            <p style={{ margin: "32px 0", font: "400 16px/1.5 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>{YEAR} ලැයිස්තු තවම සකසමින් පවතී. පසුව නැවත බලන්න.</p>
          ) : null}

          {r.categories.length ? (
            <section id="top1" className="tl-section" aria-labelledby="t1-h">
              <div className="tl-section-head"><h2 id="t1-h" className="tl-section-title">සෑම අංශයකම <span className="tl-em">අංක 1</span></h2></div>
              <ul className="tl-rewind-tiles">
                {r.categories.map((c, i) => {
                  const [bg, fg] = PALETTE[i % PALETTE.length];
                  return (
                    <li key={c.api} style={{ background: bg, color: fg }}>
                      <span className="tl-rewind-tile-bars" aria-hidden="true">{c.rows.slice(0, 12).map((row) => <span key={row.term} style={{ height: `${row.share}%` }} />)}</span>
                      <span style={{ font: "700 12px/1.4 var(--tl-font-sans)" }}>අංක 1 · {c.label}</span>
                      <Link href={c.rows[0].href} style={{ font: "600 28px/1.4 var(--tl-font-display)", textDecoration: "none", color: "inherit" }}>{c.rows[0].term}</Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          {r.overall.length ? (
            <section id="explore" className="tl-section" aria-labelledby="ex-h">
              <div className="tl-section-head"><h2 id="ex-h" className="tl-section-title">ඉහළම 10 <span className="tl-em">අංශ අනුව</span></h2><span style={{ font: "500 14px/1.4 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>සියලු රටවල්</span></div>
              <RewindTabs tabs={[{ api: "all", label: "සමස්තය", rows: r.overall }, ...r.categories]} />
            </section>
          ) : null}

          {stories.length ? (
            <section className="tl-section" aria-labelledby="th-h">
              <div className="tl-section-head"><h2 id="th-h" className="tl-section-title">වසර <span className="tl-em">මාතෘකා {stories.length}කින්</span></h2></div>
              <div className="tl-rewind-stories">
                {stories.map((c) => (
                  <article key={c.api}>
                    <span className="tl-kicker">{c.label}</span>
                    <h3><Link href={c.rows[0].href}>{c.rows[0].term}</Link></h3>
                    <p>{YEAR} “{c.label}” අංශයේ වැඩිපුරම සෙවූ මාතෘකාව.{c.rows[1] ? ` ඊළඟට: ${c.rows.slice(1, 3).map((x) => x.term).join(", ")}.` : ""}</p>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {oddities.length ? (
            <section className="tl-section" aria-labelledby="od-h">
              <div className="tl-rewind-odd">
                <div><h2 id="od-h">වෙනස් <em>සෙවුම්</em></h2><p>කුඩා වුවත් අවධානය දිනාගත් සෙවුම්.</p></div>
                <ul>{oddities.map((o) => <li key={o.term}><Link href={o.href}><span>{o.term}</span><span>{searches(o.label) || o.country}</span></Link></li>)}</ul>
              </div>
            </section>
          ) : null}

          <section className="tl-section" style={{ maxWidth: 520 }}>
            <SubscribeForm id="sub-2026" title="2026 ආවර්ජනය ලබාගන්න" text="වසර අවසානයේ සම්පූර්ණ ලැයිස්තු සහ ඒ පිටුපස ඇති පුවත්, ඔබේ ඊමේල් වෙත." cta="ලියාපදිංචි වන්න" />
          </section>
          <p style={{ margin: "24px 0 0", font: "400 13px/1.5 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>
            ලැයිස්තු සකසා ඇත්තේ Google Trends දත්තවල එක් එක් මාතෘකාවට වාර්තා වූ ඉහළම ආසන්න සෙවුම් පරාසය අනුවය{r.since ? ` (${day(r.since)} සිට, මාතෘකා ${r.topics.toLocaleString("en-US")})` : ""}. මෙය Google හි නිල ශ්‍රේණිගත කිරීමක් නොවේ.
          </p>
    </PageChrome>
  );
}
