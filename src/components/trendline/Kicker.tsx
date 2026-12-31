import type { KickerProps } from "./types";
import { cx } from "./utils";

export function Kicker({ tone, children }: KickerProps) {
  return <span className={cx("tl-kicker", tone && tone !== "default" && `tl-kicker-${tone}`)}>{children}</span>;
}
