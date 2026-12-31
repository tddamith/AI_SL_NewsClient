/** Copy for the internal Search Console report (`/dashboard/search-console`). */
export const searchConsole = {
  metaTitle: "Search performance",
  nav: "Search performance",
  title: "Search performance",
  lede: "What people searched on Google to find the site over 28 days, and where a better page or title could earn more clicks. Read only: nothing on the site is changed.",
  period: (from: string, to: string) => `${from} to ${to}. Google reports with a delay of a few days.`,
  loading: "Loading…",
  notConfigured: "Search Console is not connected. Set GSC_CLIENT_EMAIL, GSC_PRIVATE_KEY and GSC_SITE_URL, then restart (see docs/search-console.md).",
  error: "Could not load Search Console data.",
  empty: "Nothing to show yet.",
  columns: { query: "Query", page: "Page", clicks: "Clicks", change: "Change", impressions: "Impressions", ctr: "CTR", position: "Position" },
  striking: { title: "Close to the top", sub: "Position 4 to 20 with 50 or more impressions. Improve the page that ranks." },
  lowCtr: { title: "Seen but not clicked", sub: "Position 5 or better with CTR under 3% and 50 or more impressions. Rewrite the title and description." },
  queries: { title: "Top queries", sub: "Up to 100 by clicks. Change compares with the 28 days before." },
} as const;
