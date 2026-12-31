import Link from "next/link";
import type { ButtonProps } from "./types";
import { cx } from "./utils";

/** Server-safe: `onClick` only works when the parent is a Client Component. */
export function Button({ variant = "outline", href, type = "button", full, onClick, disabled, children }: ButtonProps) {
  const cls = cx("tl-btn", `tl-btn-${variant}`, full && "tl-btn-full");
  const kids = variant === "link" ? (
    <>{children}<svg className="tl-arrow" width={40} height={12} viewBox="0 0 40 12" aria-hidden="true"><path d="M0 6h38M33 1.5L38.5 6 33 10.5" fill="none" stroke="currentColor" strokeWidth={1.6} /></svg></>
  ) : children;
  return href ? <Link href={href} className={cls}>{kids}</Link> : <button type={type} className={cls} onClick={onClick} disabled={disabled}>{kids}</button>;
}
