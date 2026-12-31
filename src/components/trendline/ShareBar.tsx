import Link from "next/link";
import type { ShareBarProps } from "./types";
import { toHref, toLabel } from "./utils";

export function ShareBar({ label = "බෙදාගන්න", items = ["Copy link", "Share", "Email", "Print"] }: ShareBarProps) {
  return (
    <div className="tl-share-bar">
      <span className="tl-share-label">{label}</span>
      <ul>{items.map((it) => <li key={toLabel(it)}><Link className="tl-btn tl-btn-outline tl-btn-sm" href={toHref(it)}>{toLabel(it)}</Link></li>)}</ul>
    </div>
  );
}
