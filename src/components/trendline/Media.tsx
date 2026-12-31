import Image from "next/image";
import type { MediaProps } from "./types";
import { cx } from "./utils";

/** Image well. Ratio is always reserved. `src` must be a /public path or a host allowed in next.config `images.remotePatterns`. */
export function Media({ src, alt = "", ratio = "4 / 3", label, color }: MediaProps) {
  return (
    <div className={cx("tl-media", !src && "tl-media-ph", color && "tl-media-color")} style={{ aspectRatio: ratio }}>
      {src ? <Image src={src} alt={alt} fill sizes="(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 33vw" /> : null}
      {!src && label ? <span className="tl-media-label">{label}</span> : null}
    </div>
  );
}
