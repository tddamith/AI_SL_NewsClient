/** Copy for the keyword research dashboard (`/dashboard/keywords`). JSX only lays it out. */
export const keywords = {
  metaTitle: "Keyword research",
  kicker: "Admin · Keyword research engine", title: "Keyword", titleEm: "research",
  sources: "Data sources", sourceUnknown: "Status shown after a run",
  providerNames: { google_ads_keyword_planner: "Google Ads Keyword Planner", google_trends_api: "Google Trends API", trends_rss_fallback: "Trending Now RSS fallback" } as Record<string, string>,
  providerStatus: { ok: "Connected", not_configured: "Not configured", error: "Error", used: "Used" } as Record<string, string>,

  opportunities: "Opportunities", openReport: "Open report",
  oppByScore: "Ranked by opportunity score", oppByRelevance: "Ranked by relevance only (no Google metrics)", oppEmpty: "No opportunities yet. Run keyword research first.",

  runTitle: "Run keyword research", report: "Completed research report", none: "No completed research reports yet. Run research on a trend first.",
  country: "Country", language: "Language", auto: "Automatic", fallback: "If Google metrics are unavailable, add related Trending Now topics (no search volume)",
  runButton: "Run keyword research", running: "Researching keywords…", lastRun: "Last run", locationHint: "The event happened in {place}. You can research another market too.",
  seeds: "Seed keywords", seedsSub: "generated from the verified story, plus any you add", seedsPending: "Story seeds appear after a run.",
  addSeed: "+ Add seed", seedInput: "New seed keyword", add: "Add", remove: "Remove", yourSeed: "Added by you",
  noMetrics: "No Google search metrics were obtained for this run. The suggestions below have no search volume or competition data.",

  stats: {
    found: "Keywords found", foundNote: "For this story and country", google: "Google metrics", googleNote: "Volumes and competition from Google Ads",
    suggestions: "Suggestions", suggestionsNote: "No metrics returned · not estimated", top: "Top opportunity", topNone: "Needs Google metrics",
  },

  tableTitle: "Keywords", tableEm: "for this story", filterLabel: "Filter keywords", search: "Search keywords", sort: "Sort by",
  sorts: [{ value: "opportunity_score", label: "Opportunity" }, { value: "avg_monthly_searches", label: "Search volume" }, { value: "relevance", label: "Relevance" }, { value: "keyword", label: "Keyword" }] as const,
  tabs: { all: "All", google: "Google metrics", generated: "Suggestions", trends_rss: "Trends RSS", long_tail: "Long-tail", question: "Questions", commercial: "Commercial" },
  badges: { google: "Google", generated: "Suggestion", trends_rss: "Trends RSS" },
  legend: { google: "Metrics returned by Google Ads", generated: "Built from the story by rules · no Google metrics, never estimated" },
  cols: { primary: "Primary", secondary: "Secondary", keyword: "Keyword", type: "Type", intent: "Intent", volume: "Avg. monthly searches", competition: "Ad competition", history: "12 months", market: "Country · Lang." },
  makePrimary: "Make this the primary keyword", useSecondary: "Use as a secondary keyword", showHistory: "Show search history for",
  intents: { informational: "Informational", navigational: "Navigational", commercial: "Commercial" } as Record<string, string>,
  types: { primary: "Head term", secondary: "Head term", long_tail: "Long-tail", question: "Question", other: "Other" } as Record<string, string>,
  notReturned: "Not returned", noData: "No data", empty: "No keywords match this filter.", loading: "Loading…", truncated: "Showing the first 200 keywords. Export CSV includes all of them.",
  notes: "Ad competition is Google Ads advertiser competition, not organic search difficulty. Intent and type are rule-based guesses. Trends RSS rows carry only the feed's lower-bound traffic bucket, not monthly searches.",

  history: {
    title: "Search history", pick: "Select a keyword to see its history.", emptyTitle: "No Google search history for this keyword",
    emptyText: "Google Ads returned no metrics, so no volume is shown or estimated. Re-run research to check it again.",
    chart: "Monthly searches for", peak: "Peak", source: "Source: Google Ads Keyword Planner, as returned at the research date.", avg: "Avg. per month", competition: "Competition",
    bids: "Top-of-page bid range", why: "Seed reason", breakdown: "Why this score", relevance: "Relevance", opportunity: "Opportunity",
  },
  selection: {
    title: "Keyword selection", primary: "Primary keyword", secondary: "Secondary keywords", none: "Nothing selected yet.", clear: "Clear primary",
    saved: "Choices are saved as you make them.", article: "Generate article", export: "Export CSV", exporting: "Exporting…", recommended: "Recommended",
  },
  errors: { load: "Could not load data." },
} as const;
