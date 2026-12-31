import type { AdSlotProps } from "./types";

const SIZES = { leaderboard: [728, 90], billboard: [970, 250], rectangle: [300, 250], halfpage: [300, 600], mobile: [320, 100], "mobile-banner": [320, 50] } as const;

/** Reserves the named size before the ad loads. Rules: components.md (one per screen height on phones; no halfpage under 900px). */
export function AdSlot({ size = "rectangle", id, children }: AdSlotProps) {
  const [w, h] = SIZES[size];
  return (
    <div className={`tl-ad tl-ad-${size}`} id={id} style={{ maxWidth: w, aspectRatio: `${w} / ${h}` }} role="complementary" aria-label="Advertisement">
      {children ?? <><span className="tl-ad-label">Advertisement</span><span className="tl-ad-size">{w} × {h}</span></>}
    </div>
  );
}
