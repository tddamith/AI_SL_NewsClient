import type { KeyFactsProps } from "./types";

export function KeyFacts({ title = "Key facts", items }: KeyFactsProps) {
  return (
    <section className="tl-facts" aria-label={title}>
      {title ? <h2 className="tl-facts-title">{title}</h2> : null}
      <dl>{items.map((f, i) => <div key={i} className="tl-fact"><dt>{f.value}{f.suffix ? <small>{f.suffix}</small> : null}</dt><dd>{f.label}</dd></div>)}</dl>
    </section>
  );
}
