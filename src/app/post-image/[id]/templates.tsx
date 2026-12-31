import { site } from "@/config/site";
import { CARD, HEAD, TEXT } from "@/lib/card";
import { fmtDate } from "@/lib/format";

/**
 * The post image templates (/post-image/{id}): "headline" is the default, "split" (`?t=split`) is chosen in Post creation.
 * Drawn by lib/card.tsx: every element with more than one child is flex, no CSS variables.
 */
export type Template = "headline" | "split";
export interface CardText { headline: string; tag: string; facts: { big: string; small: string }[]; highlight?: string; summary?: string; source?: string; date?: string | null }

const shortDate = (iso: string) => fmtDate(iso);

const NAVY = CARD.black, PAPER = CARD.white, LIME = CARD.yellow, BRAND = CARD.brand, SOFT = CARD.soft, MUTED = CARD.muted, RULE = CARD.rule, SKY = CARD.pink;
const SERIF = HEAD, SANS = TEXT;

/** The square logo, loaded once per card (`logo` is a data URI). */
function Mark({ logo, size }: { logo: string; size: number }) {
  // eslint-disable-next-line @next/next/no-img-element -- drawn by satori, not the browser
  return <img src={logo} width={size} height={Math.round((size * 105) / 108)} alt="" />;
}

/** Headline size by length, as on the canvas (longer headline, smaller type). */
const sized = (text: string, [long, mid, short]: [number, number, number]) => (text.length > 60 ? long : text.length > 40 ? mid : short);

/** Tag colour by what the tag says, from the design's tag colours. */
function tagColors(tag: string): [string, string] {
  if (/breaking|උණුසුම්/i.test(tag)) return ["#d0131a", "#ffffff"];
  if (/warning|alert|flood|storm|cyclone|quake|tsunami|emergency|advisory|අනතුරු|ගංවතුර|සුළි/i.test(tag)) return ["#ffd98a", NAVY];
  return [LIME, NAVY];
}

/** The headline word by word, so the highlighted phrase can be yellow and still wrap with the rest. */
function words(headline: string, highlight: string) {
  const at = highlight ? headline.toLowerCase().indexOf(highlight.toLowerCase()) : -1;
  return [...headline.matchAll(/\S+/g)].map((m) => ({ text: m[0], marked: at >= 0 && m.index < at + highlight.length && m.index + m[0].length > at }));
}

/** The default card: photo on top, logo + tag, headline with its highlight, summary, key figure, source and date. */
function Headline({ card, logo, photo, width, height }: { card: CardText; logo: string; photo: string | null; width: number; height: number }) {
  const photoH = Math.round(height * 0.555);
  const stat = card.facts[0];
  const size = photo ? sized(card.headline, [58, 66, 76]) : sized(card.headline, [72, 84, 96]);
  const [tagBg, tagInk] = tagColors(card.tag);
  const source = [card.source ? `මූලාශ්‍රය: ${card.source}` : "", card.date ? shortDate(card.date) : ""].filter(Boolean).join(" · ");
  return (
    <div style={{ width, height, display: "flex", position: "relative", background: NAVY, color: PAPER, fontFamily: SANS }}>
      {photo ? (
        <div style={{ position: "absolute", top: 0, left: 0, width, height: photoH, display: "flex" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
          <img src={photo} alt="" width={width} height={photoH} />
          <div style={{ position: "absolute", top: 0, left: 0, width, height: photoH, display: "flex", backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 55%, ${NAVY} 100%)` }} />
        </div>
      ) : (
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", top: 0, left: 0 }}>
          <circle cx={width - 180} cy="220" r="420" fill="none" stroke={RULE} strokeWidth="2" strokeDasharray="10 14" />
          <circle cx={width - 180} cy="220" r="300" fill="none" stroke={RULE} strokeWidth="2" strokeDasharray="6 12" />
          <circle cx={width - 180} cy="220" r="180" fill="none" stroke={LIME} strokeOpacity="0.35" strokeWidth="3" />
          <path d="M560 470 A420 420 0 0 1 700 -150" fill="none" stroke={LIME} strokeWidth="8" strokeLinecap="round" />
        </svg>
      )}
      <div style={{ boxSizing: "border-box", position: "absolute", top: 0, left: 0, width, height, display: "flex", flexDirection: "column", padding: "56px 64px", gap: 26 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Mark logo={logo} size={104} />
          {card.tag ? <div style={{ display: "flex", padding: "12px 18px", background: tagBg, color: tagInk, fontSize: 20 }}>{card.tag}</div> : <div style={{ display: "flex" }} />}
        </div>
        <div style={{ display: "flex", flexGrow: 1 }} />
        <div style={{ display: "flex", flexWrap: "wrap", columnGap: Math.round(size * 0.22), fontFamily: SERIF, fontSize: size, lineHeight: 1.35 }}>
          {words(card.headline, card.highlight ?? "").map((w, i) => <div key={i} style={{ display: "flex", color: w.marked ? LIME : PAPER }}>{w.text}</div>)}
        </div>
        {card.summary ? <div style={{ display: "flex", fontSize: 28, lineHeight: 1.4, color: SOFT }}>{card.summary}</div> : null}
        {stat ? (
          <div style={{ display: "flex", alignSelf: "flex-start", alignItems: "center", gap: 20, padding: "22px 26px", background: BRAND }}>
            <div style={{ display: "flex", fontFamily: SERIF, fontSize: 56, lineHeight: 1.2 }}>{stat.big}</div>
            <div style={{ display: "flex", fontSize: 24, lineHeight: 1.3, color: SKY, maxWidth: 360 }}>{stat.small}</div>
          </div>
        ) : null}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `2px solid ${RULE}`, paddingTop: 22 }}>
          <div style={{ display: "flex", fontSize: 22, color: MUTED }}>{source}</div>
          <div style={{ display: "flex", fontSize: 26, color: LIME }}>{site.domain}</div>
        </div>
      </div>
    </div>
  );
}

/** Lime band with a faint "ඇයි?", the photo as a framed print (key figure on its strip), headline centred below. */
function Split({ card, logo, photo, width, height }: { card: CardText; logo: string; photo: string | null; width: number; height: number }) {
  const stat = card.facts[0];
  const printW = 640, printH = 420, printTop = 170;
  return (
    <div style={{ width, height, display: "flex", position: "relative", background: NAVY, color: PAPER, fontFamily: SANS }}>
      <svg width={width} height={470} viewBox={`0 0 ${width} 470`} style={{ position: "absolute", top: 0, left: 0 }}>
        <polygon points={`0,0 ${width},0 ${width},${Math.round(470 * 0.78)} 0,470`} fill={LIME} />
      </svg>
      <div style={{ position: "absolute", left: -10, top: 70, display: "flex", fontSize: 300, lineHeight: 1, color: "rgba(0,0,0,0.1)" }}>ඇයි?</div>
      <div style={{ position: "absolute", left: 60, top: 52, width: width - 120, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Mark logo={logo} size={92} />
        {card.tag ? <div style={{ display: "flex", padding: "12px 18px", background: NAVY, color: LIME, fontSize: 19 }}>{card.tag}</div> : <div style={{ display: "flex" }} />}
      </div>
      {photo ? (
        <div style={{ boxSizing: "border-box", position: "absolute", left: (width - printW) / 2, top: printTop, width: printW, height: printH, display: "flex", flexDirection: "column", padding: "14px 14px 0", background: "#ffffff", boxShadow: "0 30px 60px rgba(0,0,0,0.45)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
          <img src={photo} alt="" width={printW - 28} height={printH - 66} />
          <div style={{ display: "flex", flexGrow: 1, justifyContent: "space-between", alignItems: "center", padding: "0 4px" }}>
            <div style={{ display: "flex", fontFamily: SERIF, fontSize: 20, color: NAVY }}>{stat?.small ?? ""}</div>
            <div style={{ display: "flex", fontFamily: SERIF, fontSize: 26, color: BRAND }}>{stat?.big ?? ""}</div>
          </div>
        </div>
      ) : null}
      <div style={{ position: "absolute", left: 64, bottom: 48, width: width - 128, display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        <div style={{ display: "flex", textAlign: "center", justifyContent: "center", fontFamily: SERIF, fontSize: photo ? sized(card.headline, [50, 56, 64]) : sized(card.headline, [72, 84, 96]), lineHeight: 1.35 }}>{card.headline}</div>
        {!photo && stat ? <div style={{ display: "flex", fontSize: 26, color: SOFT }}>{`${stat.big} · ${stat.small}`}</div> : null}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ boxSizing: "border-box", display: "flex", width: 6, height: 6, borderRadius: 0, background: MUTED }} />
          <div style={{ display: "flex", fontSize: 22, color: LIME }}>{site.domain}</div>
          <div style={{ boxSizing: "border-box", display: "flex", width: 6, height: 6, borderRadius: 0, background: MUTED }} />
        </div>
      </div>
    </div>
  );
}

/** Photo size each template needs (the picture is cropped to it before drawing). */
export const photoBox = (t: Template, width: number, height: number): [number, number] =>
  t === "split" ? [640 - 28, 420 - 66] : [width, Math.round(height * 0.555)];

export function TemplateCard({ template, card, logo, photo, width, height }: { template: Template; card: CardText; logo: string; photo: string | null; width: number; height: number }) {
  return template === "split" ? <Split card={card} logo={logo} photo={photo} width={width} height={height} /> : <Headline card={card} logo={logo} photo={photo} width={width} height={height} />;
}
