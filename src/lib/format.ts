import { site } from "@/config/site";

/** Fixed-zone date formatting (no bare `new Date()`: Cache Components forbids it in render). */
export const fmtDate = (iso: string) => new Intl.DateTimeFormat("si-LK", { month: "long", day: "numeric", year: "numeric", timeZone: site.timeZone }).format(new Date(iso));
export const fmtTime = (iso: string) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: site.timeZone }).format(new Date(iso));
/** "2026 දෙසැම්බර් 22 - 11:45", as in the Figma design. */
export const fmtDateTime = (iso: string) => `${fmtDate(iso)} - ${fmtTime(iso)}`;

/**
 * A moment in several zones (admin screens show USA Eastern and Sri Lanka time; zones live in src/content/distribution.ts).
 * `date`: include the day, since it often differs between the zones ("Dec 13, 3:20 PM" ET is "Dec 14, 1:50 AM" in Sri Lanka).
 */
export function zoneTimes(iso: string, zones: readonly { zone: string; short: string; label: string }[], date = false) {
  const d = new Date(iso);
  return zones.map((z) => ({ ...z, text: new Intl.DateTimeFormat("en-US", { timeZone: z.zone, hour: "numeric", minute: "2-digit", ...(date ? { month: "short", day: "numeric" } : {}) }).format(d) }));
}
/** "Dec 13, 3:20 PM ET · Dec 14, 1:50 AM SL" */
export const zoneLine = (iso: string, zones: Parameters<typeof zoneTimes>[1], date = false) => zoneTimes(iso, zones, date).map((z) => `${z.text} ${z.short}`).join(" · ");
