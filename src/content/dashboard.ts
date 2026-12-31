/** All copy for the internal trends dashboard (`/dashboard`). JSX only lays it out. */
export const dashboard = {
  metaTitle: "Trends dashboard",
  title: "Trends collection dashboard",
  lede: "What Google Trends and GDELT are surfacing in each tracked country, collected by the collector. Internal view, not indexed.",
  // Honesty notes. Keep these visible: they stop readers over-reading the numbers.
  notes: {
    traffic: "Approximate searches are lower-bound buckets reported by the source (for example “2,000+”), not exact search volume. Every number is specific to one country.",
    country: "The country is where a topic trends in search or news, not where the event happened.",
    top10: "Unofficial cross-country view of the countries we track. It is not an official global Google ranking and no worldwide search volume is calculated.",
    gdelt: "GDELT topics are derived from recurring headline phrases and show an article count, not search traffic.",
    category: "Categories are keyword-based guesses unless the feed supplies one.",
    growth: "Growth appears only after enough observations. Traffic buckets are coarse, so it moves in steps.",
  },
  stats: { active: "Active topics", total: "Topics collected", snapshots: "Snapshots saved", countries: "Countries tracked" },
  top10: { title: "Top 10 across tracked countries", sub: "Ranked by how many tracked countries a topic is trending in", countries: "countries", news: "related stories", country: "country", empty: "No active trends yet. Run a collection." },
  collect: { title: "Collection", button: "Collect now", running: "Collecting…", idle: "Idle", started: "Collection started.", busy: "A collection is already running.", failed: "Could not start the collection.", sources: "Sources", never: "never", lastRun: "Last run", items: "items", failures: "failures in a row", recentLogs: "Recent collection log" },
  filters: {
    country: "Country", allCountries: "All countries", category: "Category", allCategories: "All categories", search: "Search topics", searchPlaceholder: "Search a keyword",
    sort: "Sort by", order: "Order", activeOnly: "Active only (last 24 hours)", reset: "Reset filters",
  },
  sorts: [
    { value: "last_seen", label: "Last seen" }, { value: "first_seen", label: "First seen" }, { value: "approx_traffic", label: "Approx. searches" },
    { value: "news_count", label: "Related news" }, { value: "observation_count", label: "Observations" },
  ],
  categories: ["sports", "politics", "business", "technology", "entertainment", "health", "science", "other"],
  table: {
    caption: "Trending topics", topic: "Topic", country: "Country", category: "Category", traffic: "Approx. searches", news: "News", firstSeen: "First seen", lastSeen: "Last seen", growth: "Growth",
    empty: "No topics match these filters.", loading: "Loading…", inferred: "inferred", articles: "articles", select: "Show history for",
    noGrowth: "Not enough history", noTraffic: "No traffic data", prev: "Previous", next: "Next", page: "Page", of: "of", results: "topics",
  },
  detail: {
    title: "Trend history", pick: "Select a topic to see its history.", observations: "Observations", frequency: "Seen in last 24 h", firstSeen: "First seen", lastSeen: "Last seen",
    growth: "Growth", needMore: "Needs at least {n} observations with traffic.", news: "Related news", chart: "Approximate searches over time", noPoints: "No history yet.",
    window: "Showing the last 7 days.", rank: "Feed rank", research: "Research this trend",
  },
  errors: { load: "Could not load data.", retry: "Retry" },
} as const;
