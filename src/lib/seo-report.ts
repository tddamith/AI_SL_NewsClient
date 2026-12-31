/** Pure calculations for the Search Console report (no I/O, no framework imports). See docs/search-console.md. */
export interface Row { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }
export interface QueryRow extends Row { previousClicks: number }

export const THRESHOLDS = { minImpressions: 50, strikingFrom: 4, strikingTo: 20, lowCtrPosition: 5, lowCtr: 0.03, topQueries: 100, listLimit: 50 } as const;

/** Top queries by clicks, each with its clicks in the previous period. */
export function topQueries(current: Row[], previous: Row[]): QueryRow[] {
  const before = new Map(previous.map((r) => [r.keys[0], r.clicks]));
  return [...current]
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)
    .slice(0, THRESHOLDS.topQueries)
    .map((r) => ({ ...r, previousClicks: before.get(r.keys[0]) ?? 0 }));
}

/** Query + page pairs close to the top results, most seen first. */
export function strikingDistance(rows: Row[]): Row[] {
  return rows
    .filter((r) => r.position >= THRESHOLDS.strikingFrom && r.position <= THRESHOLDS.strikingTo && r.impressions >= THRESHOLDS.minImpressions)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, THRESHOLDS.listLimit);
}

/** Pages that rank well but are rarely clicked: candidates for a better title and description. */
export function lowCtrPages(rows: Row[]): Row[] {
  return rows
    .filter((r) => r.position <= THRESHOLDS.lowCtrPosition && r.ctr < THRESHOLDS.lowCtr && r.impressions >= THRESHOLDS.minImpressions)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, THRESHOLDS.listLimit);
}
