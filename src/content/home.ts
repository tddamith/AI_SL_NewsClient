/** Editorial settings for the top of the site. A CMS/API feed (HOME_FEED_URL) must return this shape (docs/content-updates.md). */
export interface HomeContent {
  updatedAt: string; // ISO timestamp of the last editorial update
  /** Editor-flagged breaking story. Hidden after 24 hours. */
  breaking?: { title: string; href: string; updatedAt: string };
}

/** Used when HOME_FEED_URL is unset or the feed fails. */
export const homeSeed: HomeContent = { updatedAt: "2026-12-22T06:00:00+05:30" };
