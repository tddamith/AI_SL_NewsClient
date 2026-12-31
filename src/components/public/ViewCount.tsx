"use client";

import { useEffect, useState } from "react";

/** Articles already counted in this page session. Marked before the request so React strict mode's double effect (dev) never counts one visit twice. */
const counted = new Set<string>();

/**
 * "කියවීම් 1,234" for an article. Article pages are cached, so the number is fetched in the browser:
 * the first visit in a browser session counts one view (POST), later visits to the same article only read it (GET).
 */
export function ViewCount({ id }: { id: string }) {
  const [views, setViews] = useState<number | null>(null);
  useEffect(() => {
    const key = `wt-view:${id}`;
    let seen = counted.has(key);
    try { seen = seen || sessionStorage.getItem(key) === "1"; } catch { /* storage blocked: count once per page load */ }
    if (!seen) {
      counted.add(key);
      try { sessionStorage.setItem(key, "1"); } catch { /* ignore */ }
    }
    fetch(`/api/views/${encodeURIComponent(id)}`, { method: seen ? "GET" : "POST" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { views?: number } | null) => { if (typeof d?.views === "number") setViews(d.views); })
      .catch(() => {});
  }, [id]);
  return <p className="tl-view-count" aria-live="polite">{views === null ? " " : `කියවීම් ${views.toLocaleString("en-US")}`}</p>;
}
