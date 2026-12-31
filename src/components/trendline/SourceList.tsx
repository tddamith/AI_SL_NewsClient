import Link from "next/link";
import type { SourceListProps } from "./types";

/** Every drafted story ends with this and its disclosure `note`. */
export function SourceList({ title = "මූලාශ්‍ර", items, note }: SourceListProps) {
  return (
    <aside className="tl-sources">
      <h2 className="tl-sources-title">{title}</h2>
      <ol>{items.map((s, i) => <li key={i}>{s.href ? <Link href={s.href}>{s.name}</Link> : s.name}{s.note ? <span> · {s.note}</span> : null}</li>)}</ol>
      {note ? <p className="tl-sources-note">{note}</p> : null}
    </aside>
  );
}
