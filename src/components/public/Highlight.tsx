/** Wraps each query word found in `text` in <mark> (design: trend-yellow marker). Plain text in, plain text out: no HTML injection. */
export function Highlight({ text, q }: { text: string; q: string }) {
  const ws = q.split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!ws.length) return <>{text}</>;
  const parts = text.split(new RegExp(`(${ws.join("|")})`, "i"));
  return <>{parts.map((p, i) => (i % 2 ? <mark key={i} style={{ background: "var(--tl-trend)", color: "var(--tl-ink)" }}>{p}</mark> : p))}</>;
}
