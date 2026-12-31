/**
 * Social distribution copy (design boards "Social distribution · …").
 * Overview and Publishing queue are live from the API; the other screens still show SAMPLE DATA from the board, replaced one block
 * at a time as their APIs are wired (see docs/distribution.md). Never present sample figures as real.
 */
export type Platform = "facebook" | "instagram" | "x" | "linkedin" | "pinterest" | "reddit";

export const platforms: Record<Platform, { name: string; short: string; color: string }> = {
  facebook: { name: "Facebook", short: "f", color: "#1877f2" }, instagram: { name: "Instagram", short: "IG", color: "#c13584" }, x: { name: "X", short: "X", color: "#000000" },
  linkedin: { name: "LinkedIn", short: "in", color: "#0a66c2" }, pinterest: { name: "Pinterest", short: "P", color: "#bd081c" }, reddit: { name: "Reddit", short: "R", color: "#d93a00" },
};

export const distribution = {
  navLabel: "Social distribution", metaTitle: "Publishing queue", kicker: "Social distribution", title: "Publishing", titleEm: "queue",
  /** Still used by the distribution screens that run on sample data. The queue itself is live (GET /api/v1/distribution/queue). */
  sampleBadge: "Sample data",
  loading: "Loading the queue…",
  unavailable: { title: "The queue is unavailable", text: "The API could not be reached, or its key lacks the distribution:queue scope. Check TRENDS_BACKEND_URL and TRENDS_BACKEND_API_KEY, then reload." },
  pause: "Pause", resume: "Resume", working: "Saving…",
  statusOn: "Autopilot is on", statusPaused: "Autopilot is paused", statusLabel: "Autopilot status",
  subOn: (posted: number, failed: number) => `${posted} posted today · ${failed} failed today`, subPaused: "Nothing will be posted.",
  nextUpdate: "Next update",
  /** Every queue time is shown in both zones: the team posts for USA and works from Sri Lanka. First = primary. */
  timeZones: [{ zone: "America/New_York", short: "ET", label: "USA (Eastern)" }, { zone: "Asia/Colombo", short: "SL", label: "Sri Lanka" }] as const,
  timesIn: "Times in",
  pausedNotice: "Paused. Nothing will be posted until you resume.",
  previewNotice: "Preview: no social account is connected, so nothing will be posted. These are the real trending stories that would go out. Connect an account to start posting.",
  previewRow: "Preview", previewRowTitle: "No account connected: this post won’t be sent",
  trendingStory: "Trending story", trendingStoryTitle: "No written article yet, so this links to the keyword’s trending story page",
  connectAccount: "Connect an account",
  siteUrlMissing: "DISTRIBUTION_SITE_URL is not set in the API, so posts can’t link to articles yet.",
  schedulerStopped: "Nothing is posting: the API’s scheduler hasn’t run in the last few minutes. Set ENABLE_SCHEDULER=true in the API’s settings and redeploy (or run `python -m app.worker`). Once it runs, posts up to 2 hours late go out; older ones are marked missed.",
  postFrom: "Post from", noAccounts: "no accounts linked yet",
  /** Shown when a country is on but no account would post its stories (its own accounts, or Worldwide accounts with Worldwide on). */
  unreachable: (countries: string[], wwAccounts: string[]) =>
    `No account posts ${countries.join(", ")} stories, so ${countries.length === 1 ? "its" : "their"} trending articles are skipped.${wwAccounts.length ? ` ${wwAccounts.join(", ")} ${wwAccounts.length === 1 ? "is a Worldwide account and only posts" : "are Worldwide accounts and only post"} while Worldwide is on.` : ""}`,
  turnOnWorldwide: "Turn on Worldwide", setWorkspace: "Set an account to this country",
  worldwideChipTitle: (accounts: string[], on: boolean) => `Worldwide accounts${accounts.length ? ` (${accounts.join(", ")})` : ""} ${on ? "post the stories of every country that is on" : "are off: they post nothing"}`,
  countryMeta: (name: string, on: boolean, accounts: string[], n: number) => `${name}: ${on ? "posting" : "off · would post"} ${accounts.length ? `to ${accounts.join(", ")}` : "to Worldwide accounts only"} · ${n} trending now`,
  hourLabels: ["Now", "Next hour", "Later today"] as const,
  hourTag: (from: string, to: string) => `${from} to ${to}`, mayChange: (at: string) => `may change at ${at}`, mayChangeLater: "may change",
  searches: "searches",
  state: { waiting: "Waiting", paused: "Paused", posting: "Posting…", posted: "Posted", failed: "Failed" } as Record<string, string>,
  sendStatus: { queued: "Queued", held: "Held", sending: "Sending", published: "Published", failed: "Failed", missed: "Missed" } as Record<string, string>,
  notSent: (n: number) => `${n} account${n === 1 ? "" : "s"} left out`,
  skip: "Skip", locked: "Already going out",
  /** Per-row call to action (src/lib/queue-cta.ts decides which one a row gets). */
  cta: {
    view: "View post", retry: "Retry", retrying: "Retrying…",
    viewLabel: (headline: string) => `View the live post (opens in a new tab): ${headline}`, retryLabel: (headline: string) => `Retry: ${headline}`,
  },
  ctaMsg: {
    posted: "Posted. The rest of the queue keeps its times.", postFailed: "It didn’t go out. Hover Retry to see why.", repeat: "Already sent: nothing was posted twice.",
  },
  empty: "Nothing queued. Turn on a country above, or check that its accounts are connected.",
  emptyNeverBuilt: "The queue hasn’t been built yet. It builds at the top of every hour.", buildNow: "Build it now",
  sourceTrending: (n: number, countries: string[]) => `Stories come from ${countries.length ? countries.join(", ") : "each country"}’s top ${n} trending searches right now, the same lists as the home page, posted in that order.`,
  sourceKeywords: "Stories come from the scored trending keyword list, highest score first.",
  footnote: (perHour: number, gap: number) => `Every hour, the top trending stories from your countries are posted, highest trend first, ${perHour} an hour, ${gap} minutes apart.`,
  seeSkipped: (n: number) => `See what was skipped (${n})`, hideSkipped: "Hide skipped",
  msg: {
    skipped: (k: string) => `${k} skipped for this hour. The next keyword moved up.`,
    resumed: "Autopilot resumed. Posts publish from the next slot.", paused: "Autopilot paused. Due posts are held.",
    on: (c: string) => `${c} turned on. Its trending articles join the queue in score order.`, off: (c: string) => `${c} turned off. Its articles leave the queue from the next slot. Posts already going out are kept.`,
    rebuilt: (n: number) => `Queue rebuilt: ${n} post${n === 1 ? "" : "s"} scheduled.`,
    failed: (detail: string) => `That didn’t work: ${detail}`,
  },
} as const;

export const articles = [
  "මේ දවස්වල නැගෙනහිරට වැඩිපුර වහින්නේ ඇයි?", "ඩෙංගු උණේ අනතුරු ලක්ෂණ මොනවාද?", "එකම මුරපදය හැම තැනම දාන එක භයානක ඇයි?",
  "මිනිසුන් නැවත සඳට යන්න උත්සාහ කරන්නේ ඇයි?", "විදුලි බිල අඩු කරගන්න මුලින්ම බලන්න ඕන මොනවාද?", "“බොක්සින් ඩේ” කියන නම ආවේ කොහෙන්ද?",
  "“වසරේ හොඳම චිත්‍රපට” ලැයිස්තු එකිනෙකට වෙනස් වෙන්නේ ඇයි?", "දෙසැම්බර් උල්කා වර්ෂාව බලන්න හැමෝම අහස දෙස බලන්නේ ඇයි?",
];
/** The pictures of `articles`, in the same order. */
export const articleImages = ["rain", "health", "lock", "moon", "bulb", "gift", "film", "meteor"].map((n) => `/img/sample/${n}.jpg`);
/** CSS background for a sample article's thumbnail. */
export const articleThumb = (i: number) => `#eadfe3 url(${articleImages[i % articleImages.length]}) center / cover`;


/** Sub-navigation across Social distribution screens. Only built screens are listed. */
export const distributionNav = [
  { href: "/dashboard/distribution", label: "Overview" },
  { href: "/dashboard/distribution/queue", label: "Publishing queue" },
  { href: "/dashboard/distribution/create", label: "Post creation" },
  { href: "/dashboard/distribution/social", label: "Social posts" },
  { href: "/dashboard/distribution/accounts", label: "Connected accounts" },
  { href: "/dashboard/distribution/articles", label: "Article distribution" },
  { href: "/dashboard/distribution/calendar", label: "Calendar" },
  { href: "/dashboard/distribution/published", label: "Published posts" },
  { href: "/dashboard/distribution/failed", label: "Failed posts" },
  { href: "/dashboard/distribution/analytics", label: "Analytics" },
  { href: "/dashboard/distribution/rules", label: "Automation rules" },
  { href: "/dashboard/distribution/settings", label: "Settings" },
] as const;

/** Social distribution · Article distribution (design board). SAMPLE DATA until the CMS article feed + per-account send state are wired (docs/distribution.md). */
export const articleDist = {
  metaTitle: "Article distribution", kicker: "Social distribution", title: "Article", titleEm: "distribution",
  synced: "Synced from the article system 4 min ago", syncNow: "Sync now", notBuilt: "Not built yet",
  selected: (n: number) => `${n} article${n === 1 ? "" : "s"} selected`,
  shareNow: "Share now", schedule: "Schedule", exclude: "Exclude", preview: "Preview",
  country: "Country", category: "Category", status: "Status",
  allCountries: "All countries", allCategories: "All categories", anyStatus: "Any status",
  countries: ["Sri Lanka", "USA", "UK", "Worldwide"], categories: ["Weather", "Health", "Technology", "Science", "Money", "World", "Entertainment"], statuses: ["Not shared", "Scheduled", "Published", "Failed"],
  cols: ["Article", "Country", "Category", "Published", "Status", "Accounts"],
  empty: "No articles match these filters.",
  note: "An article already shared to an account can’t be sent there again by accident. “Share now” skips accounts that already have it.",
  tone: { "Partly shared": "#ffdfea", Published: "#ffe306", Scheduled: "#f0c3d2", "Not shared": "#eceaea", Failed: "#f4a09c" } as Record<string, string>,
  rows: [
    { article: 0, country: "Sri Lanka", category: "Weather", published: "Dec 8, 8:05 AM", status: "Partly shared", platforms: ["facebook", "x"] },
    { article: 1, country: "Sri Lanka", category: "Health", published: "Dec 8, 6:26 AM", status: "Published", platforms: ["facebook", "x", "linkedin"] },
    { article: 2, country: "USA", category: "Technology", published: "Dec 7, 2:10 PM", status: "Scheduled", platforms: ["linkedin"] },
    { article: 3, country: "USA", category: "Science", published: "Dec 8, 11:40 AM", status: "Scheduled", platforms: ["x", "reddit"] },
    { article: 4, country: "Sri Lanka", category: "Money", published: "Dec 5, 9:00 AM", status: "Published", platforms: ["linkedin", "x"] },
    { article: 5, country: "UK", category: "World", published: "Dec 8, 4:15 PM", status: "Not shared", platforms: [], checked: true },
    { article: 6, country: "USA", category: "Entertainment", published: "Dec 7, 7:00 AM", status: "Failed", platforms: ["instagram"] },
    { article: 7, country: "Worldwide", category: "Science", published: "Dec 9, 10:00 AM", status: "Not shared", platforms: [], checked: true },
  ] as { article: number; country: string; category: string; published: string; status: string; platforms: Platform[]; checked?: boolean }[],
};

/** Social distribution · Connected accounts (design board). Live from /api/v1/distribution/accounts + OAuth (docs/distribution.md). Facebook and X only. */
export const accounts = {
  metaTitle: "Connected accounts", kicker: "Social distribution", title: "Connected", titleEm: "accounts",
  connect: "Connect account", loading: "Loading accounts…", working: "Working…",
  unavailable: { title: "Accounts are unavailable", text: "The API could not be reached, or its key lacks the distribution:accounts scope. Check TRENDS_BACKEND_URL and TRENDS_BACKEND_API_KEY, then reload." },
  notConfigured: "Connecting needs setup in the API: DISTRIBUTION_REDIRECT_URL (this site’s /dashboard/distribution/accounts/callback), DISTRIBUTION_TOKEN_KEY, and each platform’s app keys.",
  platformOff: (name: string) => `${name} app keys aren’t set in the API yet`,
  alert: {
    label: "Action needed",
    item: (name: string, platform: string, status: string, days: number | null) =>
      status === "expiring" ? `${platform} access for ${name} expires in ${days ?? 0} day${days === 1 ? "" : "s"}` : `${platform} (${name}) needs reconnecting`,
  },
  status: { connected: "Connected", reconnect_needed: "Reconnect needed", expiring: (days: number | null) => `Expires in ${days ?? 0} day${days === 1 ? "" : "s"}` },
  tone: { connected: "#ffe306", expiring: "#ffdf9e", reconnect_needed: "#f4a09c" } as Record<string, string>,
  warnExpiring: (date: string) => `Access expires ${date}. Reconnect to keep posting.`,
  warnRevoked: "Access was withdrawn or ran out. Posts to this account are paused until you reconnect.",
  lastSync: "Last sync", never: "Never", workspace: "Workspace", change: "Change", save: "Save", cancel: "Cancel",
  workspaceHint: "Worldwide, or a country such as Sri Lanka or USA. It decides which country’s stories this account posts.",
  workspaceSuggestions: ["Worldwide", "Sri Lanka", "USA", "UK", "India", "Australia", "Canada"],
  syncNow: "Sync now", reconnect: "Reconnect", disconnect: "Disconnect",
  empty: "No accounts connected yet. Pick a platform below to sign in.",
  addTitle: "Connect another account",
  addNote: "You sign in on the platform’s own page (official OAuth). නවයුගයක පැතුමන් never sees or stores your password, and you can remove access at any time.",
  confirm: {
    title: (name: string) => `Disconnect ${name}?`,
    text: "නවයුගයක පැතුමන් stops posting to this account and deletes its access. Posts already published stay on the platform.",
    cancel: "Keep it", cta: "Disconnect",
  },
  msg: {
    synced: (name: string) => `${name} is working. Details refreshed.`,
    syncRevoked: (name: string) => `${name} needs reconnecting: the platform no longer accepts නවයුගයක පැතුමන්’s access.`,
    syncPlatform: (name: string, detail: string | null) => `Couldn’t reach the platform for ${name}${detail ? `: ${detail}` : ""}. Try again later.`,
    workspace: (name: string, ws: string) => `${name} now posts for ${ws}.`,
    disconnected: (name: string, revoked: boolean) => revoked ? `${name} disconnected.` : `${name} disconnected here. Also remove නවයුගයක පැතුමන් in the platform’s own app settings to fully revoke access.`,
    redirecting: (platform: string) => `Opening ${platform} to sign in…`,
    connected: (platform: string) => `${platform} connected. Set its workspace so it posts the right country's stories.`,
    notConfigured: (detail: string | null) => `Can’t connect yet${detail ? `: ${detail}` : "."}`,
    failed: (detail: string) => `That didn’t work: ${detail}`,
  },
  /** Result of the OAuth round trip, shown after the platform sends you back (?connect=…). */
  callback: {
    ok: (n: number) => `Connected ${n} account${n === 1 ? "" : "s"}. Set each one’s workspace so it posts the right country’s stories.`,
    notReconnected: "You signed in, but that sign-in didn’t include the account you were reconnecting. Sign in with the account that manages it.",
    expired: "That sign-in took too long or came from another session. Start again.",
    denied: "Sign-in was cancelled on the platform. Nothing was connected.",
    platform_error: "The platform returned an error. Nothing was connected.",
    no_accounts: "That sign-in has no pages or accounts you manage.",
    api_error: "The API could not finish the sign-in.",
  } as Record<string, string | ((n: number) => string)>,
};

/** Social distribution · Overview (design board). Live from GET /api/v1/distribution/overview (docs/distribution.md). */
export const overview = {
  metaTitle: "Social distribution", kicker: "Social distribution", title: "Overview,", titleEm: "today",
  createPost: "Create post", loading: "Loading distribution data…",
  /** Shown when GET /api/v1/distribution/overview gives nothing back. */
  unavailable: {
    title: "Distribution data is unavailable",
    text: "The API could not be reached, or its key lacks the distribution:queue scope. Check TRENDS_BACKEND_URL and TRENDS_BACKEND_API_KEY, then reload.",
  },
  /** "Set up autopilot" guide. Done flags and done texts come from the API's `setup` block. */
  setup: {
    kicker: "Get started", title: "Set up autopilot in 5 steps", text: "Once these are done, නවයුගයක පැතුමන් posts your best trending stories every hour on its own.",
    progress: (done: number, total: number) => `${done} of ${total} done`, hide: "Hide guide", show: (progress: string) => `Show setup guide (${progress})`, edit: "Edit",
    complete: "Setup complete. Autopilot is on and will post at the top of the next hour.",
    steps: {
      acc: { title: "Connect your social accounts", text: "Link the Facebook Pages, X, LinkedIn, Instagram and Reddit accounts you want to post to.", cta: "Connect accounts", href: "/dashboard/distribution/accounts", done: (n: number) => `${n} account${n === 1 ? "" : "s"} connected.` },
      ctry: { title: "Choose countries to post from", text: "Pick whose trending stories get shared, for example Sri Lanka and the USA.", cta: "Choose countries", href: "/dashboard/distribution/queue", done: (names: string[]) => `${names.join(", ")} ${names.length === 1 ? "is" : "are"} on.` },
      route: { title: "Match countries to accounts", text: "Decide which accounts post each country’s stories, so Sri Lanka news goes to නවයුගයක පැතුමන් Sri Lanka.", cta: "Set up accounts", href: "/dashboard/distribution/accounts", done: (n: number) => `${n} account${n === 1 ? "" : "s"} tied to a country.` },
      hours: { title: "Set posting pace and limits", text: "Choose how many posts go out each hour and how far apart. We suggest 3 an hour, 20 minutes apart.", cta: "Set pace", href: "/dashboard/distribution/rules", done: (perHour: number, gap: number) => `${perHour} an hour, ${gap} minutes apart.` },
      go: { title: "Check the first queue and turn on autopilot", text: "See what would be posted in the next hour, then switch autopilot on.", cta: "Review and turn on", href: "/dashboard/distribution/queue", done: () => "Autopilot is on." },
    },
  },
  alert: {
    label: "Action needed", cta: "Review accounts",
    account: (name: string, platform: string, status: string, days: number | null) =>
      status === "expiring" ? `${platform} access for ${name} expires in ${days ?? 0} day${days === 1 ? "" : "s"}` : `${platform} (${name}) needs reconnecting`,
    affected: (n: number) => (n ? ` ${n} queued post${n === 1 ? " depends" : "s depend"} on ${n === 1 ? "it" : "them"}.` : ""),
  },
  kpi: {
    accounts: "Connected accounts", accountsValue: (c: number, total: number) => `${c} of ${total}`, accountsNote: (n: number) => (n ? `${n} need${n === 1 ? "s" : ""} attention` : "All healthy"),
    articles: "Articles distributed · 7d", articlesNote: (d: number) => (d === 0 ? "Same as last week" : `${d > 0 ? "+" : ""}${d} vs last week`),
    scheduled: "Scheduled posts", scheduledNote: (at: string | null) => (at ? `Next at ${at}` : "Nothing scheduled"),
    published: "Published posts · 7d", publishedNote: (rate: number | null) => (rate === null ? "No sends yet" : `${rate}% success`),
    failed: "Failed posts · 7d", failedNote: (missed: number) => (missed ? `${missed} missed while paused` : "Retry or edit"),
  },
  autopilotPaused: "Autopilot is paused: queued posts are held until you resume it on the Publishing queue.",
  upcomingTitle: "Upcoming queue · next 5", viewQueue: "View full queue", edit: "Edit", reschedule: "Reschedule",
  noUpcoming: "Nothing scheduled. The queue rebuilds every hour from trending keywords that have a published article.",
  state: { waiting: "Queued", paused: "Held", posting: "Posting…", posted: "Published", failed: "Failed" } as Record<string, string>,
  sendStatus: { published: "Published", failed: "Failed", missed: "Missed" } as Record<string, string>,
  tone: { Queued: "#ffdfea", Held: "#ffdf9e", "Posting…": "#f0c3d2", Published: "#ffe306", Failed: "#f4a09c", Missed: "#f4a09c" } as Record<string, string>,
  quickTitle: "Quick actions", quick: ["Connect account", "Add article", "Create post", "View queue"] as const,
  activityTitle: "Recent publishing activity", allPosts: "All posts", noActivity: "No posts have gone out yet.", untitled: "Article",
  perfTitle: "Platform activity · last 7 days", openAnalytics: "Open analytics",
  perfHead: ["Platform", "Accounts", "Published", "Failed"] as const,
  perfNote: "Counts come from නවයුගයක පැතුමන්’s own send log. Reach, engagement, clicks and website sessions aren’t collected yet.",
} as const;

/** Social distribution · Post composer (design board). SAMPLE DATA until the article, caption, limits and send APIs are wired (docs/distribution.md). */
export const composer = {
  metaTitle: "Post composer", kicker: "Social distribution", title: "Post", titleEm: "composer", back: "Back to queue", notBuilt: "Not built yet",
  s1: "1 · Article", s2: "2 · Destination accounts", s3: "3 · Caption for each platform", s4: "4 · Tracking link", s5: "5 · When to publish",
  articleLabel: "Article", articleMeta: "your-domain.example · Sri Lanka · Weather · Published Dec 8, 8:05 AM", articleSlug: "northeast-monsoon-rain",
  pinterestNote: "Pinterest is unavailable until the account is reconnected.",
  accounts: { facebook: "නවයුගයක පැතුමන් Sri Lanka", x: "@your_account", linkedin: "නවයුගයක පැතුමන්", instagram: "@your_account", reddit: "r/your_community" } as Record<string, string>,
  defaultDest: ["facebook", "x"] as Platform[],
  captions: {
    facebook: "🌧️ ඊසානදිග මෝසම නිසා උතුරු, නැගෙනහිර සහ උතුරු මැද පළාත්වලට වැසි ලැබේ. ගමනක් යන්න කලින් බලන්න ඕන දේවල් මෙන්න.",
    x: "මේ දවස්වල නැගෙනහිරට වැඩිපුර වහින්නේ ඇයි? ඊසානදිග මෝසම සරලව 👇",
    linkedin: "🌧️ ඊසානදිග මෝසම නිසා උතුරු, නැගෙනහිර සහ උතුරු මැද පළාත්වලට වැසි ලැබේ. ගමනක් යන්න කලින් බලන්න ඕන දේවල් මෙන්න.",
    instagram: "ඊසානදිග මෝසම ගැන සරල පැහැදිලි කිරීමක්. සම්පූර්ණ ලිපිය බයෝ එකේ සබැඳියෙන්.",
    reddit: "මේ දවස්වල නැගෙනහිරට වැඩිපුර වහින්නේ ඇයි?",
  } as Record<string, string>,
  suggest: {
    facebook: "නිවාඩුවට නැගෙනහිරට යනවාද? ඊසානදිග මෝසමෙන් වැසි වැඩි කාලයක්. යන්න කලින් අලුත්ම කාලගුණ නිවේදනය බලන්න.",
    x: "නැගෙනහිරට යනවාද? වැසි ගැන මේක කලින් බලන්න 👇",
  } as Record<string, string>,
  limits: {
    facebook: [63206, ["Link previews use the article’s featured image.", "Shorter posts (under 250 characters) tend to get more reach."]],
    x: [280, ["280 characters, and a link always counts as 23.", "Up to 4 images per post."]],
    linkedin: [3000, ["Only the first 210 characters show before “see more”.", "Posting as a Page needs admin access."]],
    instagram: [2200, ["An image is required, in 4:5 or 1.91:1.", "Links in captions aren’t clickable. Use “link in bio”.", "Up to 30 hashtags."]],
    reddit: [300, ["This is the post title, 300 characters at most.", "Posts to r/your_community as a link post.", "Check the community’s rules on self-promotion."]],
  } as Record<string, [number, string[]]>,
  copyAll: "Use this caption everywhere", suggestCap: "Suggest a caption", hashtags: "Hashtags", hashtagsValue: "#ශ්‍රීලංකා #කාලගුණය #මෝසම",
  cta: "Call to action", ctaOptions: ["Read the full story", "See the latest update", "Find out why it’s trending", "None"],
  image: { title: "Image: article’s featured image", note: "1200 × 630. Instagram will crop it to 4:5.", change: "Change image" },
  source: "Source", medium: "Medium", campaign: "Campaign", mediumValue: "social", campaignValue: "auto-distribution",
  when: [["now", "Publish now"], ["later", "Schedule for later"], ["queue", "Add to queue"]] as [string, string][],
  date: "Date", time: "Time", zone: "Time zone", zones: ["Asia/Colombo (GMT+5:30)", "America/New_York", "Europe/London"],
  saveDraft: "Save draft", none: "Choose at least one account",
  ctaFor: { now: "Publish now to ", later: "Schedule for ", queue: "Add to queue for " } as Record<string, string>,
  msg: { now: "Sending is not wired yet. Once it is, each account shows as Published only after the platform confirms.", later: "Scheduling is not wired yet. Nothing was saved.", queue: "The queue is not wired yet. Nothing was added." },
  previewTitle: "Live preview", previewNote: "A close preview, not pixel-exact. Each platform decides the final look.",
  dup: { title: "Duplicate check", text: "This article is already on Facebook (නවයුගයක පැතුමන්) and X. Sending it there again is blocked unless you turn on “Allow repost”." },
};

/** Social distribution · Calendar (design board). SAMPLE DATA for December 2026 until the schedule API is wired (docs/distribution.md). */
export const calendar = {
  metaTitle: "Publishing calendar", kicker: "Social distribution", title: "Publishing", titleEm: "calendar", notBuilt: "Not built yet",
  createPost: "Create post", month: "Month", week: "Week", prev: "Previous", next: "Next", today: "Today",
  monthTitle: "December 2026", weekTitle: "Dec 7 to 13, 2026", todayDay: 11, weekStart: 7,
  /** December 2026 starts on a Tuesday: one blank cell before the 1st, three after the 31st. */
  lead: 1, days: 31, trail: 3, weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  legend: ["Published", "Scheduled", "Failed", "Awaiting approval"] as const,
  tone: { Published: "#ffe306", Scheduled: "#f0c3d2", Failed: "#f4a09c", "Awaiting approval": "#ffdf9e" } as Record<string, string>,
  note: "Click a date to create a post. Drag a post to another day to reschedule it. Published and failed posts can’t be moved.",
  moved: "Moved on the sample calendar only. Nothing was rescheduled.",
  posts: [
    { day: 1, platform: "facebook", status: "Published" },
    { day: 2, platform: "x", status: "Published" },
    { day: 2, platform: "linkedin", status: "Published" },
    { day: 3, platform: "facebook", status: "Published" },
    { day: 3, platform: "instagram", status: "Published" },
    { day: 4, platform: "x", status: "Published" },
    { day: 5, platform: "linkedin", status: "Published" },
    { day: 5, platform: "x", status: "Published" },
    { day: 5, platform: "reddit", status: "Published" },
    { day: 7, platform: "instagram", status: "Failed", time: "7:00 AM", title: "“වසරේ හොඳම චිත්‍රපට” ලැයිස්තු එකිනෙකට වෙනස් වෙන්නේ ඇයි?" },
    { day: 7, platform: "facebook", status: "Published", time: "9:00 AM", title: "විදුලි බිල අඩු කරගන්න මුලින්ම බලන්න ඕන මොනවාද?" },
    { day: 7, platform: "x", status: "Published", time: "1:00 PM", title: "එකම මුරපදය හැම තැනම දාන එක භයානක ඇයි?" },
    { day: 8, platform: "facebook", status: "Published", time: "8:30 AM", title: "මේ දවස්වල නැගෙනහිරට වැඩිපුර වහින්නේ ඇයි?" },
    { day: 8, platform: "x", status: "Published", time: "8:30 AM", title: "මේ දවස්වල නැගෙනහිරට වැඩිපුර වහින්නේ ඇයි?" },
    { day: 8, platform: "linkedin", status: "Published", time: "12:00 PM", title: "එකම මුරපදය හැම තැනම දාන එක භයානක ඇයි?" },
    { day: 8, platform: "reddit", status: "Published", time: "5:00 PM", title: "මිනිසුන් නැවත සඳට යන්න උත්සාහ කරන්නේ ඇයි?" },
    { day: 9, platform: "facebook", status: "Published", time: "10:00 AM", title: "දෙසැම්බර් උල්කා වර්ෂාව බලන්න හැමෝම අහස දෙස බලන්නේ ඇයි?" },
    { day: 9, platform: "x", status: "Published", time: "10:05 AM", title: "දෙසැම්බර් උල්කා වර්ෂාව බලන්න හැමෝම අහස දෙස බලන්නේ ඇයි?" },
    { day: 10, platform: "linkedin", status: "Published", time: "9:00 AM", title: "විදුලි බිල අඩු කරගන්න මුලින්ම බලන්න ඕන මොනවාද?" },
    { day: 10, platform: "pinterest", status: "Failed", time: "3:00 PM", title: "“බොක්සින් ඩේ” කියන නම ආවේ කොහෙන්ද?" },
    { day: 11, platform: "facebook", status: "Scheduled", time: "2:00 PM", title: "මේ දවස්වල නැගෙනහිරට වැඩිපුර වහින්නේ ඇයි?" },
    { day: 11, platform: "x", status: "Scheduled", time: "2:00 PM", title: "මේ දවස්වල නැගෙනහිරට වැඩිපුර වහින්නේ ඇයි?" },
    { day: 11, platform: "reddit", status: "Scheduled", time: "4:30 PM", title: "මිනිසුන් නැවත සඳට යන්න උත්සාහ කරන්නේ ඇයි?" },
    { day: 11, platform: "linkedin", status: "Awaiting approval", time: "6:00 PM", title: "එකම මුරපදය හැම තැනම දාන එක භයානක ඇයි?" },
    { day: 12, platform: "facebook", status: "Scheduled", time: "9:00 AM", title: "“බොක්සින් ඩේ” කියන නම ආවේ කොහෙන්ද?" },
    { day: 12, platform: "instagram", status: "Scheduled", time: "9:00 AM", title: "“බොක්සින් ඩේ” කියන නම ආවේ කොහෙන්ද?" },
    { day: 12, platform: "x", status: "Scheduled", time: "11:00 AM", title: "දෙසැම්බර් උල්කා වර්ෂාව බලන්න හැමෝම අහස දෙස බලන්නේ ඇයි?" },
    { day: 13, platform: "linkedin", status: "Scheduled", time: "11:00 AM", title: "දෙසැම්බර් උල්කා වර්ෂාව බලන්න හැමෝම අහස දෙස බලන්නේ ඇයි?" },
    { day: 14, platform: "facebook", status: "Scheduled" },
    { day: 14, platform: "x", status: "Scheduled" },
    { day: 15, platform: "instagram", status: "Awaiting approval" },
    { day: 16, platform: "facebook", status: "Scheduled" },
    { day: 18, platform: "x", status: "Scheduled" },
    { day: 18, platform: "linkedin", status: "Scheduled" },
  ] as { day: number; platform: Platform; status: string; time?: string; title?: string }[],
};

/** Social distribution · Published posts (design board). SAMPLE DATA until the published-posts + platform metrics APIs are wired (docs/distribution.md). */
export const published = {
  metaTitle: "Published posts", kicker: "Social distribution", title: "Published", titleEm: "posts", notBuilt: "Not built yet",
  period: "Period", periods: ["Last 7 days", "Last 28 days"], exportCsv: "Export CSV",
  kpis: [
    { label: "Published · 7d", value: "112", note: "98.2% success", tone: "solid" },
    { label: "Total reach", value: "423K", note: "+14%", tone: "up" },
    { label: "Clicks to site", value: "11,314", note: "+9%", tone: "up" },
    { label: "Avg. clicks per post", value: "101", note: "Reddit leads", tone: "muted" },
  ] as const,
  cols: ["Article", "Platform", "Account", "Confirmed by platform"], numCols: ["Reach", "Engagement", "Clicks"],
  viewPost: "View post", duplicate: "Duplicate", pill: "#ffe306", status: "Published",
  note: "A post appears here only after the platform confirms it went live. Until then it stays in the queue as “Sending”.",
  rows: [
    { article: 1, platform: "facebook", account: "නවයුගයක පැතුමන් Sri Lanka", at: "Dec 11, 12:48 PM", reach: "18.4K", engagement: "1,204", clicks: "612" },
    { article: 1, platform: "x", account: "@your_account", at: "Dec 11, 12:48 PM", reach: "9.1K", engagement: "402", clicks: "288" },
    { article: 4, platform: "linkedin", account: "නවයුගයක පැතුමන්", at: "Dec 11, 11:30 AM", reach: "3.2K", engagement: "188", clicks: "240" },
    { article: 3, platform: "reddit", account: "r/your_community", at: "Dec 11, 10:15 AM", reach: "12.6K", engagement: "540", clicks: "902" },
    { article: 7, platform: "facebook", account: "නවයුගයක පැතුමන්", at: "Dec 9, 10:00 AM", reach: "31.0K", engagement: "2,140", clicks: "1,480" },
    { article: 7, platform: "x", account: "@your_account", at: "Dec 9, 10:05 AM", reach: "14.8K", engagement: "690", clicks: "510" },
    { article: 0, platform: "facebook", account: "නවයුගයක පැතුමන් Sri Lanka", at: "Dec 8, 8:30 AM", reach: "22.7K", engagement: "1,610", clicks: "940" },
  ] as { article: number; platform: Platform; account: string; at: string; reach: string; engagement: string; clicks: string }[],
};

/** Social distribution · Failed posts (design board). SAMPLE DATA until the failed-posts API is wired (docs/distribution.md). */
export const failed = {
  metaTitle: "Failed posts", kicker: "Social distribution", title: "Failed", titleEm: "posts", notBuilt: "Not built yet",
  retryAll: "Retry all", retry: "Retry", retrying: "Retrying…", edit: "Edit post", discard: "Discard",
  intro: "Nothing here was published. Each post shows the reason the platform gave and the quickest fix.",
  tried: "Tried", why: "Why it failed:", fix: "Suggested fix:",
  empty: "No failed posts. Everything went out.",
  retryMsg: "Retry is not wired yet. The post only shows as Retrying on this page.",
  confirm: { title: "Discard this failed post?", text: "It will be deleted and won’t be retried.", cta: "Discard post", cancel: "Cancel" },
  tone: { Failed: "#f4a09c", Retrying: "#f0c3d2" } as Record<string, string>,
  rows: [
    { id: "f1", article: 6, platform: "instagram", account: "@your_account", when: "Dec 11, 12:20 PM", reason: "Instagram needs an image in 4:5 or 1.91:1. This one is 21:9.", fix: "Fix the image, then retry" },
    { id: "f2", article: 5, platform: "pinterest", account: "නවයුගයක පැතුමන්", when: "Dec 10, 3:00 PM", reason: "Pinterest access was revoked. The account must be reconnected.", fix: "Reconnect Pinterest" },
    { id: "f3", article: 2, platform: "x", account: "@your_account", when: "Dec 9, 6:02 PM", reason: "X rejected the post as a duplicate of one sent 3 hours earlier.", fix: "Edit the caption or discard" },
  ] as { id: string; article: number; platform: Platform; account: string; when: string; reason: string; fix: string }[],
};

/** Social distribution · Analytics (design board). SAMPLE DATA until the platform-metrics + නවයුගයක පැතුමන් analytics APIs are wired (docs/distribution.md). */
export const analytics = {
  metaTitle: "Distribution analytics", kicker: "Social distribution", title: "Distribution", titleEm: "analytics", notBuilt: "Not built yet",
  range: "Date range", ranges: ["Last 7 days", "Last 28 days", "Last 90 days", "Custom…"], exportLabel: "Export",
  kpis: [
    { label: "Total social posts", value: "112", note: "+18 vs previous", tone: "solid" },
    { label: "Successful publishing", value: "98.2%", note: "2 failed, 1 retried", tone: "up" },
    { label: "Total clicks", value: "11,314", note: "+9%", tone: "up" },
    { label: "Website sessions from social", value: "9,869", note: "+11%", tone: "up" },
    { label: "Engagement rate", value: "4.1%", note: "+0.3 pt", tone: "up" },
  ] as const,
  days: ["Dec 5", "6", "7", "8", "9", "10", "11"],
  social: { title: "Social engagement", sub: "Reported by each platform. Happens on the platform.", chart: "Posts published per day", values: [14, 11, 15, 22, 19, 13, 18], color: "#c40a4b",
    metrics: [["Reach", "423K", 100], ["Reactions", "12,480", 62], ["Comments", "2,106", 24], ["Shares", "2,834", 30]] as [string, string, number][] },
  traffic: { title: "Website traffic", sub: "Measured on your-domain.example from tracking links.", chart: "Clicks to the website per day", values: [1180, 940, 1420, 2310, 2640, 1290, 1534], color: "#000000",
    metrics: [["Sessions", "9,869", 100], ["New visitors", "6,412", 65], ["Signups", "184", 12], ["Avg. time", "1m 42s", 48]] as [string, string, number][] },
  topArticles: { title: "Top-performing articles", cols: ["Article"], numCols: ["Posts", "Clicks", "Sessions"],
    rows: [
      { article: 7, title: "දෙසැම්බර් උල්කා වර්ෂාව බලන්න හැමෝම අහස දෙස බලන්නේ ඇයි?", meta: "Worldwide · Science", posts: "6", clicks: "3,402", sessions: "3,010" },
      { article: 0, title: "මේ දවස්වල නැගෙනහිරට වැඩිපුර වහින්නේ ඇයි?", meta: "Sri Lanka · Weather", posts: "4", clicks: "2,610", sessions: "2,304" },
      { article: 3, title: "මිනිසුන් නැවත සඳට යන්න උත්සාහ කරන්නේ ඇයි?", meta: "USA · Science", posts: "5", clicks: "1,984", sessions: "1,720" },
      { article: 1, title: "ඩෙංගු උණේ අනතුරු ලක්ෂණ මොනවාද?", meta: "Sri Lanka · Health", posts: "4", clicks: "1,540", sessions: "1,362" },
      { article: 4, title: "විදුලි බිල අඩු කරගන්න මුලින්ම බලන්න ඕන මොනවාද?", meta: "Sri Lanka · Money", posts: "3", clicks: "920", sessions: "811" },
    ] },
  platformsTitle: "Top platforms by sessions",
  platformRows: [["facebook", "4,105", 100], ["reddit", "2,402", 59], ["x", "1,930", 47], ["linkedin", "1,046", 25], ["instagram", "268", 7], ["pinterest", "118", 3]] as [Platform, string, number][],
  countriesTitle: "Traffic by country",
  countryRows: [["Sri Lanka", "4,310", 100], ["United States", "2,480", 58], ["India", "1,390", 32], ["United Kingdom", "820", 19], ["Australia", "410", 10], ["Other", "459", 11]] as [string, string, number][],
};

/** Social distribution · Automation rules (design board). SAMPLE DATA until the rules API is wired (docs/distribution.md). */
export const rules = {
  metaTitle: "Automation rules", kicker: "Social distribution", title: "Automation", titleEm: "rules", notBuilt: "Not built yet",
  newRule: "New rule", listTitle: "Rules", ruleName: "Rule name", add: "+ Add",
  list: [
    { name: "US tech to Facebook and X", status: "On", note: "Ran 14 times this week" },
    { name: "Sri Lanka weather alerts", status: "On", note: "Ran 6 times this week" },
    { name: "Gaming to Reddit", status: "Paused", note: "Paused Dec 6" },
    { name: "Everything to LinkedIn, with approval", status: "On", note: "Ran 9 times this week" },
  ],
  tone: { On: "#ffe306", Paused: "#eceaea" } as Record<string, string>,
  flow: [
    { label: "When (trigger)", color: "#c40a4b", items: ["A new article is published on නවයුගයක පැතුමන්"] },
    { label: "If (conditions)", color: "#ffdf9e", items: ["Country is <b>USA</b>", "Category is <b>Technology</b>", "Article status is <b>Published</b>", "Distribution is <b>enabled</b>"] },
    { label: "Then (actions)", color: "#000000", items: ["Generate a caption for each platform", "Send to {facebook} නවයුගයක පැතුමන් and {x} @your_account", "Add the post to the publishing queue", "Publish on the configured schedule"] },
  ],
  plain: "when a Technology article for the USA is published on නවයුගයක පැතුමන්, write a caption for each platform, add it to the queue for නවයුගයක පැතුමන් on Facebook and @your_account on X, and publish at the next free slot.",
  plainLead: "In plain words:",
  limitsTitle: "Limits and timing", maxPerDay: "Maximum posts per day", gap: "Minimum gap between posts",
  /** Live: saved to the queue rules (gap_minutes, per_hour). The API allows 5–60 minutes and at most 60 ÷ gap posts an hour. */
  gapOptions: [5, 10, 15, 20, 30, 45, 60] as const,
  gapLabel: (m: number) => (m === 60 ? "1 hour" : `${m} minutes`),
  perHour: "Posts per hour", perHourLabel: (n: number) => `${n} ${n === 1 ? "post" : "posts"} an hour`,
  paceSummary: (perHour: number, gap: number) => `Up to ${perHour} ${perHour === 1 ? "post" : "posts"} an hour, ${gap === 60 ? "1 hour" : `${gap} minutes`} apart.`,
  paceTooMuch: (max: number) => `At that gap, at most ${max} ${max === 1 ? "post fits" : "posts fit"} in an hour.`,
  maxPerDayOptions: [0, 3, 5, 8, 10, 12, 15, 20, 24, 30, 40, 50] as const,
  maxPerDayLabel: (n: number) => (n === 0 ? "No limit" : `${n} ${n === 1 ? "post" : "posts"} a day`),
  maxPerDayNote: (today: number, max: number) => (max ? `${today} of ${max} used today (US Eastern day). Once the limit is reached, the rest of the day’s slots stay empty.` : `${today} posted or scheduled today. No daily limit.`),
  paceSave: "Save timing", paceSaving: "Saving…", paceSaved: "Timing saved. The queue was rebuilt with it.",
  paceLive: "Live", paceUnavailable: "Couldn’t load the current timing from the API, so it can’t be changed here right now.",
  from: "Publish from", until: "Publish until", platforms: "Platforms", platformsOn: ["facebook", "x"] as Platform[], platformsAll: ["facebook", "x", "linkedin", "instagram", "reddit"] as Platform[],
  never: "Never share these categories", neverValue: "Obituaries, Sponsored", country: "Country-specific rule", countries: ["USA: post in US Eastern time", "Sri Lanka: post in Colombo time"],
  controlTitle: "Publishing control",
  toggles: [
    { key: "auto", title: "Publish automatically", text: "Posts go out on schedule without anyone clicking.", on: true },
    { key: "approve", title: "Require manual approval", text: "Posts wait in the queue until an editor approves them.", on: false },
    { key: "dup", title: "Block duplicates", text: "Never send the same article to the same account twice.", on: true },
    { key: "pause", title: "Pause on breaking-news alerts", text: "Hold the queue when a “Breaking” story is live.", on: true },
  ],
  conflict: "Both are on, so posts are queued automatically but publish only after approval.",
  save: "Save rule", test: "Test with last article",
};

/** Social distribution · Settings (design board). SAMPLE DATA until the settings API is wired (docs/distribution.md). */
export const dsettings = {
  metaTitle: "Distribution settings", kicker: "Social distribution", title: "Distribution", titleEm: "settings", notBuilt: "Not built yet",
  save: "Save changes",
  workspace: { title: "Workspace", name: "Workspace name", nameValue: "නවයුගයක පැතුමන්", site: "Website", siteValue: "https://your-domain.example", zone: "Default time zone", zones: ["Asia/Colombo (GMT+5:30)", "America/New_York", "Europe/London"], source: "Article source", sourceValue: "article system · checks every 5 minutes" },
  tracking: { title: "Default tracking link", medium: "utm_medium", mediumValue: "social", campaign: "utm_campaign", campaignValue: "auto-distribution", preview: "…?utm_source={platform}&utm_medium=social&utm_campaign=auto-distribution", note: "utm_source is filled in with the platform name for every post." },
  notifications: { title: "Notifications", sendTo: "Send alerts to", sendToPlaceholder: "alerts email address",
    toggles: [
      { key: "token", title: "Account access about to expire", text: "Email 7 days and 1 day before a connection expires.", on: true },
      { key: "fail", title: "A post fails", text: "Email and in-app alert with the reason.", on: true },
      { key: "digest", title: "Daily summary", text: "What was published, clicks and failures, every morning.", on: false },
    ] },
  team: { title: "Team", cols: ["Member", "Role"], change: "Change", invite: "Invite a teammate", note: "Editors can create and approve posts. Viewers see the queue and analytics only.",
    members: [{ name: "[Owner name]", role: "Owner" }, { name: "[Editor name]", role: "Editor" }, { name: "[Analyst name]", role: "Viewer" }],
    tone: { Owner: "#ffe306", Editor: "#ffdfea", Viewer: "#eceaea" } as Record<string, string> },
  defaults: { title: "Posting defaults", from: "Posting hours from", until: "Until", max: "Maximum posts per day", fail: "If a post fails", failOptions: ["Retry up to 3 times, then alert me", "Alert me straight away"] },
  danger: {
    title: "Danger zone",
    pause: { title: "Pause all publishing", text: "Nothing goes out until you resume. The queue is kept.", cta: "Pause", dialog: { title: "Pause all publishing?", text: "Nothing will go out until you resume. The queue is kept.", cta: "Pause publishing" } },
    clear: { title: "Clear the queue", text: "Removes every scheduled post. This can’t be undone.", cta: "Clear queue", dialog: { title: "Clear the whole queue?", text: "All 14 scheduled posts will be removed. This can’t be undone.", cta: "Clear queue" } },
    cancel: "Cancel", done: "This is not wired yet. Nothing was paused or removed.",
  },
};

/**
 * Post image design version, in the preview's /post-image URL. Must match CARD_DESIGN in ai_whytrends_api
 * app/modules/distribution/creator.py (the URL that gets posted). Bump both when src/app/post-image/[id]/templates.tsx
 * changes, so browsers, Cloudflare and platforms never show a cached old picture. Here, not in lib/distribution.ts:
 * that file is server-only (next/headers) and client components can't import values from it.
 */
export const POST_CARD_DESIGN = 2;

/** Social distribution · Post creation (Gemini), live from GET /api/v1/distribution/creator. */
export const creator = {
  metaTitle: "Post creation", kicker: "Autopilot", title: "Post", titleEm: "creation", loading: "Loading posts…",
  unavailable: { title: "Post creation is unavailable", text: "The API could not be reached, or its key lacks the distribution:queue scope. Check TRENDS_BACKEND_URL and TRENDS_BACKEND_API_KEY, then reload." },
  statusAuto: "Automatic publishing is on", statusManual: "Gemini writes on request", statusOff: "Gemini is not set up",
  noKey: "Add GEMINI_API_KEY to the API’s .env and restart it to have Gemini write posts. You can still write captions yourself.",
  paused: "Autopilot is paused. “Post now” here still publishes.", toQueue: "Open the publishing queue",
  autoControl: {
    run: "▶ Run auto publish", stop: "■ Stop auto publish", working: "Saving…",
    confirm: "Start automatic publishing? Gemini’s posts go out at their time slots without anyone reading them first.", confirmYes: "Yes, run it",
    started: "Automatic publishing is running.",
    stopped: "Automatic publishing is stopped. The publishing queue still posts its own version at each time slot; pause it there to stop all posting.",
    stoppedAll: "Automatic publishing is stopped. The publishing queue is paused too, so nothing goes out by itself.",
    held: "Automatic publishing is on, but the autopilot is paused, so nothing goes out until you resume it. “Post now” still publishes.",
  },
  intro: "Pick a queued story, write its post and press Post now. The publishing queue posts its own version (hashtag, title and article link) unless you post from here first.",
  introAuto: "Automatic publishing is on: these posts go out at their time slots. Pick one to check or change it first.", listLabel: "Queued posts", editLabel: "Edit post",
  empty: "No posts are queued. Turn on a country and build the queue first.",
  notWritten: "Not written yet",
  pick: "Pick a post to see and edit it", pickText: "Write it, check it, then post it.", close: "Close", moved: "moved",
  imageAlt: (headline: string) => `Post image: ${headline}`, noPhoto: "No photo", noCard: "The article photo. The post image appears once Gemini or you have written this post.",
  platformLabel: "Platform", captionLabel: (platform: string) => `Caption for ${platform}`,
  count: (n: number, limit: number) => `${n} / ${limit} characters`, byGemini: "written by Gemini", byYou: "your edit", byDefault: "default caption",
  save: "Save changes", postNow: "Post now", confirm: "Post to these accounts now?", confirmYes: "Yes, post it", cancel: "Cancel", posting: "Posting…", newVersion: "✦ New version", create: "✦ Create with Gemini", creating: "Writing…",
  more: "More options", styleLabel: "Image style", toneLabel: "Caption tone", headlineLabel: "Headline on the image",
  styles: [["photo", "Photo + headline"], ["facts", "Key facts"], ["brand", "Brand card"]] as const,
  templates: [["classic", "Headline post"], ["split", "Split + photo print"]] as const,
  tones: [["calm", "Clear and calm"], ["friendly", "Friendly"], ["punchy", "Short and punchy"]] as const,
  later: "Post 1 hour later", dontPost: "Don’t post this",
  linkFormat: "Link card: the platform shows the article’s own picture and title, so no post image is sent.",
  settings: {
    title: "Publishing settings", open: "Publishing settings", save: "Save settings", saved: "Publishing settings saved.",
    platforms: "Publish to", platformsHint: "Post now and automatic publishing use only these. The publishing queue still posts its own version to the others.",
    format: "Post format", formats: [["image", "Image post"], ["link", "Link card"]] as const,
    formatHint: "Image post sends your post image with the caption. Link card sends the caption with the article’s clickable card; Instagram and Pinterest get the article photo instead.",
    template: "Post image template",
    templateHint: "The layout of the post image. Headline post: the story photo across the top, then headline, summary, key figure and source. Split + photo print: lime band, the photo as a framed print, headline below. Applies to every post image, including ones already written.",
    style: "Default image style", tone: "Default caption tone",
    auto: "Automatic publishing", autoHint: "Gemini writes each queued story and it publishes at its time slot. Off: nothing from this screen goes out until you press Post now.",
    autoNoKey: "Needs GEMINI_API_KEY in the API.", autoWarning: "Once saved, Gemini’s posts go out without anyone reading them first. Only numbers are checked against the article.",
  },
  msg: {
    created: "Gemini made a new version. Press Post now to publish it.", style: "Image style saved.",
    saved: "Saved. Press Post now to publish it.", posted: "Posted.", postFailed: "It didn’t go out. Open the publishing queue to see why.", later: "Moved one hour later. The next keyword takes its slot.",
    skipped: (k: string) => `${k} won’t be posted this hour.`,
  },
  footnote: "Gemini is told to use only facts from the article; any line with a number the article doesn’t state is dropped. Check posts before they go out. The image uses the article’s photo or brand colours, never an AI picture.",
};
