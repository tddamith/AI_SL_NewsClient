/** Line icons: 24px, 2.4px stroke, currentColor, rounded caps. Add new ones in the same weight. */
export function Icon({ name, size = 24 }: { name: "menu" | "search" | "share" | "arrow" | "sun" | "moon" | "close"; size?: number }) {
  const c = "currentColor";
  const base = { stroke: c, strokeWidth: 2.4, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {name === "menu" ? <path d="M3 6h18M3 12h14M3 18h9" {...base} /> : null}
      {name === "search" ? <><circle cx={10.5} cy={10.5} r={6.5} {...base} /><path d="M15.5 15.5L21 21" {...base} /></> : null}
      {name === "share" ? <path d="M5 18c1.5-6 5.5-8.5 12-8.5M13 5.5l4 4-4 4" {...base} /> : null}
      {name === "sun" ? <><circle cx={12} cy={12} r={4} {...base} /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" {...base} /></> : null}
      {name === "moon" ? <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" {...base} /> : null}
      {name === "close" ? <path d="M5 5l14 14M19 5L5 19" {...base} /> : null}
      {name === "arrow" ? <path d="M4 12h16M14 6l6 6-6 6" {...base} /> : null}
    </svg>
  );
}
