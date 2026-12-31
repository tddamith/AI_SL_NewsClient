import type { ComponentType, SVGProps } from "react";
import * as flags from "country-flag-icons/react/3x2";
import { cx } from "./utils";

const FLAGS = flags as unknown as Record<string, ComponentType<SVGProps<SVGSVGElement>>>;

/**
 * Local extension: round SVG country flag (ISO 3166-1 alpha-2 `code`), used instead of a two-letter badge on country sections.
 * Decorative: the country name is always rendered as text beside it. `inline` = small 3:2 rectangle (size = height) for use next to text. Falls back to the code if the flag is unknown.
 */
export function Flag({ code, size = 40, inline, className }: { code: string; size?: number; inline?: boolean; className?: string }) {
  const Svg = FLAGS[code.toUpperCase()];
  return (
    <span className={cx("tl-flag", inline && "tl-flag-inline", className)} style={inline ? { width: Math.round(size * 1.5), height: size } : { width: size, height: size }} aria-hidden="true">
      {Svg ? <Svg preserveAspectRatio="xMidYMid slice" /> : <span className="tl-flag-code">{code.toUpperCase()}</span>}
    </span>
  );
}
