import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ReactNode } from "react";
import satori from "satori";
import sharp, { type Sharp } from "sharp";
import { site } from "@/config/site";

/**
 * Draws share cards and social post images. Not next/og: its text engine breaks Sinhala letters, while satori on its own draws
 * them correctly as long as the Sinhala and Latin halves of a font have different family names. Server only.
 * Satori rules: boxes with a size and padding need boxSizing, every element with more than one child is flex, no CSS variables, fonts passed in.
 */
export const HEAD = "Yaldevi, Yaldevi Latin";
export const TEXT = "Noto, Noto Latin";
export const CARD = { brand: "#c40a4b", black: "#000000", white: "#ffffff", yellow: "#ffe306", pink: "#f0c3d2", soft: "#eadfe3", muted: "#d8cdd1", rule: "#40363a" };

const asset = (name: string) => readFile(path.join(process.cwd(), "public", name));

export async function renderCard(element: ReactNode, width: number, height: number): Promise<Sharp> {
  const [headSi, headLatin, textSi, textLatin] = await Promise.all(["yaldevi-sinhala-700", "yaldevi-latin-700", "noto-sinhala-600", "noto-latin-600"].map((f) => asset(`fonts/${f}.woff`)));
  const svg = await satori(element, {
    width, height,
    fonts: [
      { name: "Yaldevi", data: headSi, weight: 700 }, { name: "Yaldevi Latin", data: headLatin, weight: 700 },
      { name: "Noto", data: textSi, weight: 600 }, { name: "Noto Latin", data: textLatin, weight: 600 },
    ],
  });
  return sharp(Buffer.from(svg));
}

export const logoDataUri = async () => `data:image/png;base64,${(await asset("logo-square.png")).toString("base64")}`;

/** The 1200×630 text card: a label, the headline, a line under it, then the logo. */
export async function textCard({ label, title, text, cta }: { label?: string; title: string; text?: string; cta?: string }) {
  const logo = await logoDataUri();
  return renderCard(
    <div style={{ boxSizing: "border-box", width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "52px 60px", background: CARD.black, color: CARD.white, fontFamily: TEXT, borderTop: `14px solid ${CARD.brand}` }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {label ? <div style={{ display: "flex", alignSelf: "flex-start", padding: "8px 18px", background: CARD.yellow, color: CARD.black, fontSize: 26 }}>{label}</div> : null}
        <div style={{ display: "flex", fontFamily: HEAD, fontSize: title.length > 70 ? 56 : 68, lineHeight: 1.35 }}>{title}</div>
        {text ? <div style={{ display: "flex", fontSize: 30, lineHeight: 1.5, color: CARD.muted }}>{text}</div> : null}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- drawn by satori, not the browser */}
          <img src={logo} width={92} height={90} alt="" />
          <div style={{ display: "flex", fontFamily: HEAD, fontSize: 34 }}>{site.name}</div>
        </div>
        {cta ? <div style={{ display: "flex", fontSize: 28, color: CARD.yellow }}>{cta}</div> : null}
      </div>
    </div>, 1200, 630);
}

export const CARD_CACHE = "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400";
export const pngResponse = async (card: Sharp) => new Response(new Uint8Array(await card.png().toBuffer()), { headers: { "content-type": "image/png", "cache-control": CARD_CACHE } });
