/**
 * Which call to action a Publishing queue row shows, from its state (pure: also run by tests/queue-cta.test.mjs with `npm test`).
 *   failed                         → "retry"   (Retry, the error in a tooltip)
 *   posted                         → "view"    (View post, when the platform returned a link)
 *   posting, or already going out  → "going"   (the existing "Already going out" label)
 *   preview (no account connected) → "none"
 *   waiting / paused               → "none"    (the queue posts these by itself; Post creation is a separate screen)
 */
export type RowCta = "view" | "retry" | "going" | "none";

export interface CtaRow {
  state: "waiting" | "paused" | "posting" | "posted" | "failed";
  locked: boolean;
  preview: boolean;
  sends: { status: string; post_url: string | null; error: string | null }[];
}

export function rowCta(r: CtaRow): RowCta {
  if (r.preview) return "none";
  if (r.state === "failed") return "retry";
  if (r.state === "posted") return r.sends.some((s) => s.post_url) ? "view" : "none";
  if (r.state === "posting" || r.locked) return "going";
  return "none";
}

/** The live post to open for "View post": the first published send that has a link. */
export const postUrl = (r: CtaRow) => r.sends.find((s) => s.status === "published" && s.post_url)?.post_url ?? null;

/** What failed, for the Retry tooltip. */
export const failure = (r: CtaRow) => r.sends.map((s) => s.error).filter(Boolean).join("\n") || null;
