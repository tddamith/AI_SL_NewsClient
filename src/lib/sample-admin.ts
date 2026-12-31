import { platforms, type Platform } from "@/content/distribution";
import { sampleStories, type SampleStory } from "@/content/sample";
import type { CollectStatus, CountryRow, History, Stats, Top10, TrendDetail, TrendItem } from "@/lib/dashboard-types";
import type { Account, AccountsData, CallResult, CreatorData, CreatorSettings, DistributionOverviewData, QueueData } from "@/lib/distribution";
import type { Keyword, KeywordRun } from "@/lib/keyword-types";
import type { Article, Discovery, Report, ReportListItem, SourceRef } from "@/lib/research-types";
import type { SearchReport } from "@/lib/search-console";
import type { Row } from "@/lib/seo-report";
import type { Quality, SeoArticle, SeoContent, SeoFact, SeoListItem, SeoRevision } from "@/lib/seo-types";
import type { SocialList, SocialPost, SocialState } from "@/lib/social-types";

/**
 * Sample answers for the admin screens, in the API's shapes, used only while no API is set (lib/auth.ts adminSample()).
 * Every figure is invented. Changes are kept in this process's memory so the buttons can be tried; a restart clears them,
 * and nothing is ever sent, posted or stored. No Node or Next imports here: the module also runs in a browser preview.
 */
const HOUR = 3_600_000, MINUTE = 60_000, DAY = 24 * HOUR;
const RUN_MS = 4_000; // how long a pretend job shows as running
const iso = (t: number) => new Date(t).toISOString();
const label = (n: number) => (n >= 1_000_000 ? `${n / 1_000_000}M+` : n >= 1_000 ? `${n / 1_000}K+` : `${n}+`);
const image = (s: SampleStory) => `/img/sample/${s.image}.jpg`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** 24-hex ids like the API's: a letter for the kind, the story's number, and an optional part. */
const KIND = { trend: "a", article: "b", report: "c", keyword: "d", seo: "e" } as const;
const makeId = (kind: keyof typeof KIND, story: number, part = 0) => KIND[kind] + story.toString(16).padStart(11, "0") + part.toString(16).padStart(12, "0");
const storyOf = (id: string) => parseInt(id.slice(1, 12), 16);
const partOf = (id: string) => parseInt(id.slice(12), 16);
const storyAt = (id: string): SampleStory | undefined => sampleStories[storyOf(id)];

const COUNTRIES: [string, string][] = [["LK", "Sri Lanka"], ["IN", "India"], ["AE", "United Arab Emirates"], ["AU", "Australia"], ["GB", "United Kingdom"], ["US", "United States"]];
const nameOf = (code: string) => COUNTRIES.find(([c]) => c === code)?.[1] ?? code;
/** Every fourth story also trends in a second country (as on the public pages, lib/sample.ts). */
const alsoIn = (i: number) => (i % 4 === 0 ? COUNTRIES[(COUNTRIES.findIndex(([c]) => c === sampleStories[i].country) + 2) % COUNTRIES.length][0] : null);

const TRAFFIC_NOTE = "Sample data. Approximate searches are a lower-bound bucket, not exact volume.";
const SAMPLE_NOTE = "Sample data: every figure here is invented.";
const PUBLISHERS = [
  { name: "Sample News Agency", domain: "agency.example", tier: "high", score: 88 }, { name: "Sample Daily", domain: "daily.example", tier: "high", score: 81 },
  { name: "Sample Lanka Online", domain: "lanka.example", tier: "medium", score: 62 }, { name: "Sample Blog", domain: "blog.example", tier: "low", score: 34 },
] as const;

/* ------------------------------------------------------------------ state ------------------------------------------------------------------ */
interface Post { captions: Partial<Record<Platform, string>>; edited: Platform[]; headline: string | null; style: "photo" | "facts" | "brand"; tone: "calm" | "friendly" | "punchy"; generated_at: string | null; version: number }
type QueueItem = QueueData["hours"][number]["items"][number];
interface State {
  collectedAt: number; collectStarted: number;
  reports: { story: number; startedAt: number; attempt: number; status: "completed" | "needs_review" | "partial" }[];
  discovered: number[]; keywordRuns: Record<string, number>; selection: Record<string, "primary" | "secondary" | null>; seeds: Record<string, string[]>;
  seo: { article: SeoArticle; revisions: (SeoRevision & { content: SeoContent })[]; startedAt: number }[];
  paused: boolean; on: string[]; pace: { per_hour: number; gap_minutes: number; max_per_day: number }; hour: number; items: QueueItem[]; skipped: number[]; moved: string[];
  accounts: Account[]; settings: CreatorSettings; posts: Record<number, Post>; social: Record<string, SocialPost>;
}

const account = (id: string, platform: Platform, name: string, kind: string, workspace: string, status: Account["status"], days: number | null): Account => ({
  id, platform, name, kind, workspace, status, expires_in_days: days, access_until: days === null ? null : iso(Date.now() + days * DAY), last_sync_at: iso(Date.now() - 38 * MINUTE),
  connected_at: iso(Date.now() - 40 * DAY), last_error: status === "reconnect_needed" ? "Access was withdrawn on Reddit. Reconnect to keep posting." : null,
});

function fresh(): State {
  const now = Date.now();
  const s: State = {
    collectedAt: now - 22 * MINUTE, collectStarted: 0,
    reports: [{ story: 1, startedAt: now - 2 * HOUR, attempt: 1, status: "completed" }, { story: 2, startedAt: now - 5 * HOUR, attempt: 1, status: "completed" }, { story: 3, startedAt: now - 7 * HOUR, attempt: 1, status: "completed" },
      { story: 6, startedAt: now - 3 * HOUR, attempt: 1, status: "needs_review" }, { story: 9, startedAt: now - 9 * HOUR, attempt: 2, status: "partial" }],
    discovered: [1, 2, 3, 6, 9], keywordRuns: { [makeId("report", 1)]: now - 100 * MINUTE, [makeId("report", 2)]: now - 4 * HOUR, [makeId("report", 3)]: now - 6 * HOUR }, selection: {}, seeds: {}, seo: [],
    paused: false, on: ["LK", "IN", "WW"], pace: { per_hour: 3, gap_minutes: 20, max_per_day: 24 }, hour: 0, items: [], skipped: [], moved: [],
    accounts: [
      account("a1", "facebook", "නවයුගයක පැතුමන්", "Page", "Sri Lanka", "connected", 52), account("a2", "x", "@your_account", "Profile", "Worldwide", "connected", null),
      account("a3", "instagram", "@your_account", "Business account", "Sri Lanka", "expiring", 5), account("a4", "linkedin", "නවයුගයක පැතුමන්", "Page", "Worldwide", "connected", 48),
      account("a5", "reddit", "r/your_community", "Community", "Worldwide", "reconnect_needed", null),
    ],
    settings: { platforms: ["facebook", "x", "instagram"], format: "image", style: "photo", template: "headline", tone: "calm", auto: false }, posts: {}, social: {},
  };
  for (const [story, status, publication, hours] of [[2, "published", "published", 3], [1, "approved", "scheduled", 2], [3, "pending_review", "unpublished", 5], [6, "draft", "unpublished", 6], [9, "rejected", "unpublished", 9]] as const) {
    s.seo.push(newArticle(story, status, publication, now - hours * HOUR));
  }
  for (const r of ["1", "2", "3"]) { s.selection[makeId("keyword", Number(r), 0)] = "primary"; s.selection[makeId("keyword", Number(r), 1)] = "secondary"; }
  for (const i of [0, 1, 4]) s.posts[i] = writePost(i, "calm");
  s.social[makeId("seo", 2)] = { ...writeSocial(makeId("seo", 2), 2, ""), status: "posted", posted_at: iso(now - 2 * HOUR) };
  s.social[makeId("seo", 1)] = writeSocial(makeId("seo", 1), 1, "");
  return s;
}

const holder = globalThis as unknown as { __sampleAdmin?: State };
const state = () => (holder.__sampleAdmin ??= fresh());

/* ------------------------------------------------------------------ trends ------------------------------------------------------------------ */
const trendCategory = (s: SampleStory) => (["weather", "world"].includes(s.category) ? "other" : s.category);

function trend(i: number, country = sampleStories[i].country): TrendItem {
  const s = sampleStories[i], first = country === s.country, traffic = first ? s.traffic : s.traffic / 10, seen = state().collectedAt;
  return {
    id: makeId("trend", i, first ? 0 : 1), keyword: s.term, country, category: trendCategory(s), category_source: i % 3 ? "feed" : "inferred", sources: ["google_trends_rss"],
    approx_traffic: traffic, approx_traffic_label: label(traffic), mentions: null, published_at: iso(Date.now() - s.hoursAgo * HOUR), first_seen: iso(Date.now() - s.hoursAgo * HOUR), last_seen: iso(seen),
    observation_count: 4 + (i % 9), frequency_24h: 3 + (i % 6), growth_pct: i % 5 === 4 ? null : [120, 45, 300, -10, 0, 80][i % 6], growth_status: i % 5 === 4 ? "insufficient_data" : "ok",
    news_count: 3, source_url: null, last_rank: 1 + (i % 10), image: image(s),
  };
}
const trends = () => sampleStories.flatMap((_, i) => { const second = alsoIn(i); return second ? [trend(i), trend(i, second)] : [trend(i)]; });
const trendById = (id: string) => trends().find((t) => t.id === id);

function trendList(q: URLSearchParams) {
  const words = (q.get("q") ?? "").toLowerCase(), sort = (q.get("sort") ?? "last_seen") as keyof TrendItem, down = q.get("order") !== "asc";
  const rows = trends().filter((t) => (!q.get("country") || t.country === q.get("country")) && (!q.get("category") || t.category === q.get("category")) && t.keyword.toLowerCase().includes(words));
  const value = (t: TrendItem) => t[sort] ?? -Infinity;
  rows.sort((a, b) => (value(a) < value(b) ? -1 : value(a) > value(b) ? 1 : 0) * (down ? -1 : 1));
  return { ...paged(rows, q), traffic_note: TRAFFIC_NOTE };
}

function paged<T>(rows: T[], q: URLSearchParams) {
  const size = Number(q.get("page_size") ?? 20), page = Number(q.get("page") ?? 1);
  return { items: rows.slice((page - 1) * size, page * size), total: rows.length, page, page_size: size, pages: Math.max(1, Math.ceil(rows.length / size)) };
}

const detail = (t: TrendItem): TrendDetail => ({
  ...t, traffic_note: TRAFFIC_NOTE, news: [0, 1, 2].map((n) => ({ title: articleTitle(storyOf(t.id), n), url: sourceUrl(storyOf(t.id), n), source: PUBLISHERS[n].name, image: t.image })),
});

function history(t: TrendItem): History {
  const n = 9, peak = t.approx_traffic ?? 0, shape = [0.1, 0.1, 0.2, 0.2, 0.5, 0.5, 1, 1, 1];
  return {
    id: t.id, keyword: t.keyword, country: t.country, hours: 168, first_seen: t.first_seen, last_seen: t.last_seen, observation_count: n,
    metrics: { frequency: n, growth_pct: t.growth_pct, growth_status: t.growth_status, observations_with_traffic: n, min_observations_required: 3 },
    points: shape.map((f, i) => ({ observed_at: iso(state().collectedAt - (n - 1 - i) * HOUR), approx_traffic: peak * f, traffic_label: label(peak * f), rank: 10 - i, mentions: null, news_count: 3, source: "google_trends_rss" })),
  };
}

function top10(): Top10 {
  const items = sampleStories.map((s, i) => ({ s, i, second: alsoIn(i) })).sort((a, b) => Number(Boolean(b.second)) - Number(Boolean(a.second)) || b.s.traffic - a.s.traffic).slice(0, 10).map(({ s, i, second }, at) => ({
    position: at + 1, keyword: s.term, country_count: second ? 2 : 1, related_news_count: second ? 6 : 3,
    countries: [trend(i), ...(second ? [trend(i, second)] : [])].map((t) => ({ country: t.country, topic_id: t.id, approx_traffic: t.approx_traffic, approx_traffic_label: t.approx_traffic_label, rank: t.last_rank })),
  }));
  return { items, window_hours: 24, tracked_countries: COUNTRIES.length, methodology: SAMPLE_NOTE, traffic_note: TRAFFIC_NOTE };
}

function countries(): { items: CountryRow[] } {
  const all = trends();
  return { items: COUNTRIES.map(([code, name]) => { const n = all.filter((t) => t.country === code).length; return { code, name, enabled: true, active_topics: n, total_topics: n * 14, last_seen: iso(state().collectedAt) }; }) };
}

function collectStatus(): CollectStatus {
  const s = state(), running = s.collectStarted > 0 && Date.now() - s.collectStarted < RUN_MS;
  if (s.collectStarted && !running) { s.collectedAt = s.collectStarted + RUN_MS; s.collectStarted = 0; }
  const at = iso(s.collectedAt);
  const source = (key: string, name: string, items: number, every: number) => ({ key, type: "rss", name, enabled: true, interval_minutes: every, last_run_at: at, last_status: "ok", last_error: null, last_items: items, consecutive_failures: 0 });
  return {
    running, sources: [source("google_trends_rss", "Google Trends: Trending now", trends().length, 60), source("publisher_rss", "Publisher feeds", 48, 30), { ...source("gdelt", "GDELT news index", 0, 60), last_status: "error", last_error: "Sample error: the service answered too slowly", consecutive_failures: 1 }],
    recent_runs: [...(running ? [{ run_id: "now", status: "running", trigger: "manual", started_at: iso(s.collectStarted), finished_at: null }] : []),
      { run_id: "last", status: "ok", trigger: "schedule", started_at: iso(s.collectedAt - 40_000), finished_at: at, summary: { tasks: 18, ok: 17, error: 1, new_topics: 6, new_snapshots: 26 } }],
    recent_logs: [{ run_id: "last", source: "gdelt", country: "LK", status: "error", error: "Sample error: the service answered too slowly", attempts: 3, started_at: at }],
  };
}

function stats(): Stats {
  const all = trends(), by = (key: (t: TrendItem) => string) => all.reduce<Record<string, number>>((m, t) => ({ ...m, [key(t)]: (m[key(t)] ?? 0) + 1 }), {});
  return { total_topics: all.length * 14, active_topics: all.length, total_snapshots: 4_812, by_country: by((t) => t.country), by_category: by((t) => t.category ?? "other"), by_source: { google_trends_rss: all.length }, last_collection: { run_id: "last", status: "ok", finished_at: iso(state().collectedAt) } };
}

/* ------------------------------------------------------------------ news + research ------------------------------------------------------------------ */
const sourceUrl = (i: number, n: number) => `https://${PUBLISHERS[n].domain}/${sampleStories[i].slug}`;
const articleTitle = (i: number, n: number) => [sampleStories[i].title, `${sampleStories[i].term}: දැනගත යුතු දේ`, `${sampleStories[i].term} ගැන සරල පැහැදිලි කිරීමක්`, `${sampleStories[i].term} ගැන මගේ අදහස`][n];

function newsArticle(i: number, n: number): Article {
  const s = sampleStories[i], p = PUBLISHERS[n], url = sourceUrl(i, n), paywalled = n === 2 && i % 2 === 0;
  return {
    id: makeId("article", i, n), url, final_url: url, canonical_url: url, domain: p.domain, registrable_domain: p.domain, publisher: p.name, title: articleTitle(i, n), description: s.excerpt, authors: n === 3 ? [] : ["Sample Reporter"],
    published_at: iso(Date.now() - (s.hoursAgo - n * 0.3) * HOUR), language: "si", excerpt: paywalled ? null : s.body[n % s.body.length], word_count: paywalled ? 0 : 420 + n * 90, content_hash: null,
    fetch_status: paywalled ? "paywalled" : "ok", fetch_error: null, fetched_at: iso(Date.now() - 90 * MINUTE), extraction_method: "readability", paywalled, paywall_reason: paywalled ? "The page says the full article is for subscribers." : null,
    ai_restricted: false, injection_suspected: false, wire_attribution: null, discovered_via: n < 3 ? "trend" : "gdelt", metadata_source: "page",
    reliability: { score: p.score, tier: p.tier, editor_prior: null, basis: SAMPLE_NOTE, signals: [{ points: 40, signal: "Names its publisher" }, { points: p.score - 40, signal: n === 3 ? "No author named" : "Names an author and a date" }] },
    copyright_note: "Only metadata and a short excerpt are kept.", trend_ids: [makeId("trend", i)],
  };
}

function discovery(i: number): Discovery {
  const s = state();
  if (!s.discovered.includes(i)) s.discovered.push(i);
  const articles = [0, 1, 2, 3].map((n) => ({ ...newsArticle(i, n), in_story: n !== 3, similarity: [1, 0.86, 0.81, 0.32][n], syndication_of: null, duplicate_kind: null }));
  return { topic: sampleStories[i].term, geo: sampleStories[i].country, trend_id: makeId("trend", i), gdelt_status: "ok", counts: { articles: 4, readable: articles.filter((a) => a.fetch_status === "ok").length, in_story: 3, duplicates: 0 }, articles, steps: [] };
}

const ref = (i: number, n: number, quote: string): SourceRef => ({ source_id: `S${n + 1}`, article_id: makeId("article", i, n), publisher: PUBLISHERS[n].name, url: sourceUrl(i, n), published_at: newsArticle(i, n).published_at, quote });
const reportEntry = (id: string) => state().reports.find((r) => r.story === storyOf(id));
const reportStatus = (r: State["reports"][number]) => (Date.now() - r.startedAt < RUN_MS ? "running" as const : r.status);

function report(r: State["reports"][number]): Report {
  const i = r.story, s = sampleStories[i], status = reportStatus(r), done = status !== "running", now = r.startedAt;
  const place = nameOf(s.country);
  return {
    id: makeId("report", i), trend_id: makeId("trend", i), topic: s.term, trend_country: s.country, approx_traffic: s.traffic, status, research_status: status, attempt: r.attempt,
    event: done ? s.title : null, category: cap(s.category), event_location: done ? place : null,
    event_location_detail: { name: done ? place : null, country: done ? place : null, status: done ? "grounded" : "unknown", evidence: done ? [ref(i, 0, s.body[0])] : [] },
    entities: { people: [], organizations: done ? PUBLISHERS.slice(0, 2).map((p, n) => ({ name: p.name, source_ids: [`S${n + 1}`], article_ids: [makeId("article", i, n)] })) : [], locations: done ? [{ name: place, source_ids: ["S1"], article_ids: [makeId("article", i, 0)] }] : [], events: done ? [{ name: s.term, source_ids: ["S1", "S2"], article_ids: [makeId("article", i, 0)] }] : [] },
    sources_count: done ? 4 : 0, independent_sources_count: done ? 3 : 0, syndicated_copies: 0,
    sources: done ? [0, 1, 2, 3].map((n) => {
      const a = newsArticle(i, n), used = a.fetch_status === "ok" && n !== 3;
      return { article_id: a.id, source_id: used ? `S${n + 1}` : null, url: a.url, title: a.title, publisher: a.publisher, domain: a.domain, published_at: a.published_at, fetch_status: a.fetch_status, discovered_via: a.discovered_via, in_story: n !== 3, similarity: null, syndication_of: null, duplicate_kind: null, reliability: { score: a.reliability.score, tier: a.reliability.tier }, used_for_analysis: used, excluded_reason: used ? null : n === 3 ? "different story" : "paywalled" };
    }) : [],
    verified_facts: done ? s.reasons.slice(0, 2).map((statement) => ({ statement, independent_sources: 2, sources: [ref(i, 0, statement), ref(i, 1, statement)] })) : [],
    single_source_facts: done ? s.reasons.slice(2).map((statement) => ({ statement, independent_sources: 1, sources: [ref(i, 0, statement)] })) : [],
    conflicting_facts: done && r.status === "partial" ? [{ topic: s.term, positions: [{ statement: s.reasons[0], sources: [ref(i, 0, s.reasons[0])] }, { statement: s.excerpt, sources: [ref(i, 1, s.excerpt)] }] }] : [],
    dropped_ungrounded: { facts: 0, conflicts: 0, entities: 0 }, summary: done ? `${s.excerpt} ${s.body[0]}` : null, ai_generated: true, model: "sample",
    disclaimer: "Sample report. A real one is written from the sources below and must be checked by an editor.", warnings: done && r.status === "partial" ? ["One source could not be read, so this report is partial."] : [], error: null,
    steps: ["Find articles", "Read articles", "Compare facts", "Write report"].map((step, n) => ({ step, status: done || n === 0 ? "ok" : "waiting", detail: "sample step", at: iso(now + n * 1000) })),
    requires_review: s.category === "health", review_reasons: s.category === "health" ? ["public_health", "category_health"] : [], review: s.category === "health" ? { status: "pending" } : null,
    created_at: iso(now), started_at: iso(now), finished_at: done ? iso(now + RUN_MS) : null,
  };
}

const reportRow = (r: State["reports"][number]): ReportListItem => { const x = report(r); return { id: x.id, trend_id: x.trend_id, topic: x.topic, trend_country: x.trend_country, event: x.event, category: x.category, event_location: x.event_location, status: x.status, sources_count: x.sources_count, requires_review: x.requires_review, created_at: x.created_at, finished_at: x.finished_at, attempt: x.attempt }; };

/* ------------------------------------------------------------------ keywords ------------------------------------------------------------------ */
function keywordTexts(i: number): { text: string; type: Keyword["classification"]; volume: number | null; origin: string }[] {
  const s = sampleStories[i], v = s.traffic, seeds = state().seeds[makeId("report", i)] ?? [];
  return [
    { text: s.term, type: "primary", volume: v / 4, origin: "google_ads_keyword_planner" }, { text: `${s.term} අද`, type: "secondary", volume: v / 10, origin: "google_ads_keyword_planner" },
    { text: `${s.term} 2026`, type: "secondary", volume: v / 20, origin: "google_ads_keyword_planner" }, { text: `${s.term} කියන්නේ මොකක්ද`, type: "question", volume: v / 25, origin: "google_ads_keyword_planner" },
    { text: `${s.term} හේතු`, type: "long_tail", volume: null, origin: "story_rules" }, { text: `${s.term} ගැන සරලව`, type: "long_tail", volume: null, origin: "story_rules" },
    { text: `${s.term} ඇයි`, type: "question", volume: null, origin: "story_rules" }, { text: `${s.term} මිල`, type: "other", volume: null, origin: "story_rules" },
    ...s.tags.filter((t) => t !== s.term).map((t) => ({ text: t, type: "other" as const, volume: null, origin: "google_trends_rss" })), ...seeds.map((t) => ({ text: t, type: "other" as const, volume: null, origin: "editor_seed" })),
  ];
}

function keywordsOf(i: number, geo: string, language: string): Keyword[] {
  const ran = state().keywordRuns[makeId("report", i)];
  if (!ran) return [];
  return keywordTexts(i).map((k, n) => {
    const id = makeId("keyword", i, n), google = k.volume !== null, month = new Date();
    return {
      id, keyword: k.text, research_id: makeId("report", i), trend_id: makeId("trend", i), geo, language, origin: k.origin, ai_generated: false, google_metrics: google, metrics_source: google ? "sample" : null,
      metrics: google ? { avg_monthly_searches: k.volume, competition: (["LOW", "MEDIUM", "LOW", "HIGH"] as const)[n % 4], competition_index: [12, 41, 18, 70][n % 4], low_top_of_page_bid_micros: 40_000, high_top_of_page_bid_micros: 210_000 } : null, has_history: google,
      monthly_search_volumes: google ? Array.from({ length: 12 }, (_, m) => { const d = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - 12 + m, 1)); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, searches: Math.round((k.volume ?? 0) * [0.5, 0.45, 0.5, 0.6, 0.55, 0.7, 0.8, 0.7, 0.9, 1.1, 1.6, 2.6][m]) }; }) : [],
      trend_signal: k.origin === "google_trends_rss" ? { approx_traffic: 2000, approx_traffic_label: "2K+", last_seen: iso(state().collectedAt), note: "lower-bound bucket from the trends feed" } : null,
      intent: k.text.endsWith("මිල") ? "commercial" : "informational", intent_rule: "sample", classification: k.type, recommended: n === 0, recommendation_basis: n === 0 ? "highest opportunity" : null, selection: state().selection[id] ?? null,
      relevance: Math.max(20, 100 - n * 8), opportunity_score: google ? 92 - n * 11 : null, score_breakdown: google ? { search_volume: 40 - n * 4, competition: 25 - n * 2, relevance: 27 - n * 5, note: SAMPLE_NOTE } : null,
      country_signal: null, seed_why: "Named in the story", research_date: iso(ran),
    };
  });
}

function keywordRows(q: URLSearchParams): Keyword[] {
  const id = q.get("research_id") ?? "", sort = q.get("sort") ?? "opportunity_score", find = (q.get("q") ?? "").toLowerCase();
  const kind = (k: Keyword) => (k.google_metrics ? "google" : k.origin === "google_trends_rss" ? "trends_rss" : "generated");
  const value = (k: Keyword) => (sort === "keyword" ? k.keyword : sort === "avg_monthly_searches" ? (k.metrics?.avg_monthly_searches ?? -1) : sort === "relevance" ? k.relevance : (k.opportunity_score ?? k.relevance / 1000));
  const rows = storyAt(id) ? keywordsOf(storyOf(id), q.get("geo") || "LK", q.get("language") || "si") : [];
  return rows.filter((k) => (!q.get("kind") || kind(k) === q.get("kind")) && (!q.get("classification") || k.classification === q.get("classification")) && (!q.get("intent") || k.intent === q.get("intent")) && k.keyword.toLowerCase().includes(find))
    .sort((a, b) => { const x = value(a), y = value(b); return (x < y ? -1 : x > y ? 1 : 0) * (sort === "keyword" ? 1 : -1); });
}

function runKeywords(body: Record<string, unknown>): KeywordRun | null {
  const id = String(body.research_id ?? ""), i = storyOf(id);
  if (!storyAt(id)) return null;
  const s = state(), geo = String(body.geo || "LK"), language = String(body.language || "si");
  s.keywordRuns[id] = Date.now();
  s.seeds[id] = Array.isArray(body.extra_seeds) ? body.extra_seeds.map(String) : [];
  const rows = keywordsOf(i, geo, language), google = rows.filter((k) => k.google_metrics).length;
  return {
    run_id: "sample", research_id: id, geo, language, research_date: iso(Date.now()), recommendation_basis: "highest opportunity", primary: sampleStories[i].term,
    providers: [{ name: "google_ads_keyword_planner", status: "ok", message: "sample figures" }, { name: "google_trends_api", status: "not_configured", message: "sample" }, { name: "trends_rss_fallback", status: "used", message: "sample" }],
    counts: { keywords: rows.length, with_google_metrics: google, generated_suggestions_without_metrics: rows.length - google, trends_rss_candidates: sampleStories[i].tags.length, low_relevance_ideas_dropped: 0, seeds: 2 + s.seeds[id].length },
    seeds: [{ keyword: sampleStories[i].term, origin: "trend", generated: false, why: "The trend itself" }, ...sampleStories[i].tags.slice(0, 2).map((t) => ({ keyword: t, origin: "story_entity", generated: true, why: "Named in the story" }))],
  };
}

const csv = (rows: Keyword[]) => ["keyword,type,intent,avg_monthly_searches,competition,country,language", ...rows.map((k) => [`"${k.keyword.replaceAll('"', '""')}"`, k.classification, k.intent, k.metrics?.avg_monthly_searches ?? "", k.metrics?.competition ?? "", k.geo, k.language].join(","))].join("\n");

/* ------------------------------------------------------------------ articles (SEO editor) ------------------------------------------------------------------ */
const words = (html: string) => html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
const CATEGORY_NAMES: Record<string, string> = { weather: "Weather", business: "Business", technology: "Technology", sports: "Sports", entertainment: "Entertainment", health: "Health", science: "Science", world: "World" };

function content(i: number): SeoContent {
  const s = sampleStories[i], near = sampleStories.filter((x) => x !== s && x.category === s.category).slice(0, 2);
  const facts: SeoFact[] = s.reasons.map((statement, n) => ({ id: `F${n + 1}`, tier: n < 2 ? "verified" : "single_source", statement, sources: (n < 2 ? [0, 1] : [0]).map((p) => ({ publisher: PUBLISHERS[p].name, url: sourceUrl(i, p), published_at: newsArticle(i, p).published_at, quote: statement, article_id: makeId("article", i, p) })) }));
  return assemble({
    headline: s.title, seo_title: s.title.slice(0, 60), meta_description: s.excerpt.slice(0, 155), slug: s.slug, primary_keyword: s.term, secondary_keywords: [`${s.term} අද`], search_intent: "informational", h1: s.title,
    intro_html: `<p>${s.excerpt}</p>`,
    sections: [
      { id: "s1", heading: `${s.term}: හැමෝම සොයන්නේ ඇයි?`, level: 2, html: `<ul>${s.reasons.map((r) => `<li>${r}</li>`).join("")}</ul>`, fact_ids: ["F1", "F2", "F3"] },
      { id: "s2", heading: "සරලව කිව්වොත්", level: 2, html: s.body.map((b) => `<p>${b}</p>`).join(""), fact_ids: ["F1"] },
      { id: "s3", heading: s.tipsTitle, level: 2, html: `<ul>${s.tips.map((x) => `<li>${x}</li>`).join("")}</ul>`, fact_ids: [] },
    ],
    excerpt: s.excerpt, tags: s.tags, category: CATEGORY_NAMES[s.category] ?? "Other", category_slug: s.category, faqs: [{ question: `${s.term} කියන්නේ මොකක්ද?`, answer_html: `<p>${s.excerpt}</p>` }],
    internal_links: near.map((x) => ({ kind: "article" as const, slug: x.slug, title: x.title, anchor: x.term, reason: "Same category" })),
    image_brief: { description: `A clear photo that shows “${s.term}”, without text on it`, alt_text: s.term, style: "news photo", caption: s.excerpt.slice(0, 90) }, featured_image: null, uncertainty_notes: [], facts, conflicts: [],
    sources: [0, 1].map((p) => ({ article_id: makeId("article", i, p), publisher: PUBLISHERS[p].name, title: articleTitle(i, p), url: sourceUrl(i, p), published_at: newsArticle(i, p).published_at })), body_html: "", word_count: 0, reading_minutes: 1,
  });
}

function assemble(c: SeoContent): SeoContent {
  const body_html = c.intro_html + c.sections.map((x) => `<h${x.level}>${x.heading}</h${x.level}>${x.html}`).join("");
  const word_count = words(body_html);
  return { ...c, body_html, word_count, reading_minutes: Math.max(1, Math.round(word_count / 180)) };
}

function quality(c: SeoContent, revision: number): Quality {
  const check = (id: string, text: string, pass: boolean, detail: string, soft = false) => ({ id, label: text, status: pass ? "pass" as const : soft ? "warn" as const : "fail" as const, detail });
  const checks = [
    check("title", "SEO title length", c.seo_title.length > 0 && c.seo_title.length <= 60, `${c.seo_title.length} of 60 characters`), check("meta", "Meta description length", c.meta_description.length > 0 && c.meta_description.length <= 155, `${c.meta_description.length} of 155 characters`),
    check("keyword", "Main keyword in the headline or intro", (c.headline + c.intro_html).includes(c.primary_keyword), c.primary_keyword, true), check("sources", "At least two sources", c.sources.length > 1, `${c.sources.length} sources`),
    check("words", "Long enough to be useful", c.word_count >= 120, `${c.word_count} words`, true), check("image", "Featured image set", Boolean(c.featured_image?.url), c.featured_image?.url ? "Image set" : "Add an image address before publishing", true),
  ];
  const fails = checks.filter((x) => x.status === "fail").length, warnings = checks.filter((x) => x.status === "warn").length;
  return { passed: !fails, score: Math.max(0, 100 - fails * 20 - warnings * 8), fails, warnings, checks, word_count: c.word_count, revision, checked_at: iso(Date.now()) };
}

function newArticle(i: number, status: SeoArticle["status"], publication: SeoArticle["publication"]["state"], at: number, startedAt = 0): State["seo"][number] {
  const c = content(i), s = sampleStories[i], health = s.category === "health";
  const article: SeoArticle = {
    id: makeId("seo", i), research_id: makeId("report", i), geo: s.country, language: "si", slug: c.slug, status, revision: 1, content: c, quality: quality(c, 1),
    generation: { state: "done", mode: "ai", model: "sample", warnings: health ? ["Health story: an editor must check it before it goes live."] : [], error: null, attempt: 1 },
    publication: { state: publication, scheduled_at: publication === "scheduled" ? iso(at + 6 * HOUR) : null, published_at: publication === "published" ? iso(at) : null },
    review: status === "rejected" ? { status: "rejected", by: "Editor", at: iso(at), note: "Add one more independent source." } : null, has_unpublished_changes: false, created_at: iso(at), updated_at: iso(at),
    keyword_options: [s.term, `${s.term} අද`, `${s.term} 2026`, `${s.term} හේතු`].map((keyword, n) => ({ id: makeId("keyword", i, n), keyword, classification: n === 3 ? "long_tail" : n ? "secondary" : "primary", selection: null, google_metrics: n < 3, avg_monthly_searches: n < 3 ? s.traffic / [4, 10, 20][n] : null })),
  };
  return { article, startedAt, revisions: [{ rev: 1, reason: "Generated", saved_by: "AI", saved_at: iso(at), headline: c.headline, word_count: c.word_count, content: c }] };
}

const seoEntry = (id: string) => state().seo.find((x) => x.article.id === id);
const seoView = (x: State["seo"][number]): SeoArticle => (Date.now() - x.startedAt < RUN_MS ? { ...x.article, content: null, quality: null, generation: { ...x.article.generation, state: "running" } } : x.article);
const seoRow = (x: State["seo"][number]): SeoListItem => {
  const a = seoView(x);
  return { id: a.id, headline: a.content?.headline ?? null, slug: a.slug, status: a.status, category: a.content?.category ?? null, geo: a.geo, language: a.language, primary_keyword: a.content?.primary_keyword ?? null, word_count: a.content?.word_count ?? null, quality_score: a.quality?.score ?? null, generation_state: a.generation.state, publication_state: a.publication.state, revision: a.revision, updated_at: a.updated_at, research_id: a.research_id };
};

function saveArticle(x: State["seo"][number], patch: Partial<SeoContent>, reason: string) {
  const a = x.article, c = assemble({ ...(a.content as SeoContent), ...patch }), revision = a.revision + 1, at = iso(Date.now());
  // Like the API: an approved article that is edited goes back to draft; one that is live keeps its public version.
  x.article = { ...a, content: c, slug: c.slug, revision, updated_at: at, status: a.status === "approved" || a.status === "rejected" ? "draft" : a.status, review: null, has_unpublished_changes: a.publication.state === "published" };
  x.revisions.unshift({ rev: revision, reason, saved_by: "You", saved_at: at, headline: c.headline, word_count: c.word_count, content: c });
}

/* ------------------------------------------------------------------ /api/dashboard/* ------------------------------------------------------------------ */
export interface SampleAnswer { status: number; body: unknown; csv?: boolean }
const ok = (body: unknown, status = 200): SampleAnswer => ({ status, body });
const missing: SampleAnswer = { status: 404, body: { detail: "Not found" } };

/** Answers the paths that src/app/api/dashboard/[...path] would forward to the API. */
export function sampleDashboard(method: string, path: string, q: URLSearchParams, body: Record<string, unknown> = {}): SampleAnswer {
  const s = state(), [area, id = "", action = "", rev = ""] = path.split("/");
  if (method === "GET") {
    switch (path) {
      case "trends": return ok(trendList(q));
      case "trends/worldwide/top10": return ok(top10());
      case "trends/countries": return ok(countries());
      case "trends/statistics": return ok(stats());
      case "trends/collect/status": return ok(collectStatus());
      case "news": { const i = storyOf(q.get("trend_id") ?? ""); return ok(paged(s.discovered.includes(i) ? [0, 1, 2, 3].map((n) => newsArticle(i, n)) : [], q)); }
      case "research": { const items = s.reports.filter((r) => (!q.get("trend_id") || r.story === storyOf(q.get("trend_id") ?? "")) && (!q.get("status") || reportStatus(r) === q.get("status"))).map(reportRow); return ok({ items, total: items.length }); }
      case "keywords": return ok({ ...paged(keywordRows(q), q), note: SAMPLE_NOTE });
      case "keywords/opportunities": return ok({ metrics_available: true, ranked_by: "opportunity_score", items: keywordRows(q).slice(0, 5), note: SAMPLE_NOTE });
      case "keywords/export": return { status: 200, body: csv(keywordRows(q)), csv: true };
      case "seo": return ok(paged([...s.seo].sort((a, b) => b.article.updated_at.localeCompare(a.article.updated_at)).map(seoRow), q));
    }
    if (area === "trends") { const t = trendById(id === "history" ? action : id); return t ? ok(id === "history" ? history(t) : detail(t)) : missing; }
    if (area === "news") return storyAt(id) && partOf(id) < 4 ? ok(newsArticle(storyOf(id), partOf(id))) : missing;
    if (area === "research") { const r = reportEntry(id); return r ? ok(report(r)) : missing; }
    if (area === "seo") { const x = seoEntry(id); return !x ? missing : action === "revisions" ? ok({ items: x.revisions.map((r) => ({ rev: r.rev, reason: r.reason, saved_by: r.saved_by, saved_at: r.saved_at, headline: r.headline, word_count: r.word_count })) }) : ok(seoView(x)); }
    return missing;
  }
  if (path === "trends/collect") { if (Date.now() - s.collectStarted < RUN_MS) return { status: 409, body: { detail: "A collection is already running" } }; s.collectStarted = Date.now(); return ok({ run_id: "now" }, 202); }
  if (path === "news/discover") return storyAt(String(body.trend_id ?? "")) ? ok(discovery(storyOf(String(body.trend_id)))) : missing;
  if (path === "news/extract") return { status: 422, body: { detail: "Sample mode does not open web pages. Connect the API to preview a real article." } };
  if (area === "research") {
    if (!storyAt(id)) return missing;
    const at = s.reports.findIndex((r) => r.story === storyOf(id)), old = s.reports[at];
    if (action !== "retry" && old) return { status: 409, body: { detail: { message: "This trend already has a report", research_id: makeId("report", old.story) } } };
    const next = { story: storyOf(id), startedAt: Date.now(), attempt: (old?.attempt ?? 0) + 1, status: storyAt(id)?.category === "health" ? "needs_review" as const : "completed" as const };
    if (old) s.reports[at] = next; else s.reports.unshift(next);
    if (!s.discovered.includes(next.story)) s.discovered.push(next.story);
    return ok({ research_id: makeId("report", next.story), status: "queued" }, 202);
  }
  if (path === "keywords/research") { const run = runKeywords(body); return run ? ok(run) : missing; }
  if (area === "keywords" && action === "selection") {
    const role = body.role === "primary" || body.role === "secondary" ? body.role : null;
    if (role === "primary") for (const k of Object.keys(s.selection)) if (storyOf(k) === storyOf(id) && s.selection[k] === "primary") s.selection[k] = null;
    s.selection[id] = role;
    return ok({ id, selection: role });
  }
  if (path === "seo/generate") {
    const report = String(body.research_id ?? ""), i = storyOf(report);
    if (!storyAt(report)) return missing;
    if (!s.keywordRuns[report]) return { status: 409, body: { detail: "This report needs keyword research first." } };
    const at = s.seo.findIndex((x) => x.article.id === makeId("seo", i));
    if (at < 0) s.seo.unshift(newArticle(i, "draft", "unpublished", Date.now(), Date.now()));
    return ok({ id: makeId("seo", i) }, 202);
  }
  const x = area === "seo" ? seoEntry(id) : undefined;
  if (!x) return missing;
  if (method === "PUT") {
    if (body.expected_revision !== x.article.revision) return { status: 409, body: { detail: "This article changed since you opened it" } };
    const patch = { ...body };
    delete patch.expected_revision;
    saveArticle(x, patch as Partial<SeoContent>, "Edited");
  } else if (action === "quality-check") x.article = { ...x.article, quality: quality(x.article.content as SeoContent, x.article.revision) };
  else if (action === "status") x.article = { ...x.article, status: "pending_review", updated_at: iso(Date.now()) };
  else if (action === "regenerate") { saveArticle(x, content(storyOf(id)), "Written again"); x.startedAt = Date.now(); }
  else if (action === "revisions" && rev) { const old = x.revisions.find((r) => r.rev === Number(rev)); if (!old) return missing; saveArticle(x, old.content, `Restored version ${rev}`); }
  else return missing;
  return ok(x.article);
}

/* ------------------------------------------------------------------ social distribution ------------------------------------------------------------------ */
const COUNTRY_CHIPS: [string, string][] = [["WW", "Worldwide"], ...COUNTRIES];
/** The accounts that post one country's stories: its own, plus the worldwide ones while Worldwide is on. */
const accountsFor = (code: string) => state().accounts.filter((a) => a.workspace === (code === "WW" ? "Worldwide" : nameOf(code)));
const senders = (code: string) => [...accountsFor(code), ...(state().on.includes("WW") ? accountsFor("WW") : [])];
const hourStart = () => Math.floor(Date.now() / HOUR) * HOUR;

function buildQueue(): QueueItem[] {
  const s = state(), start = hourStart(), slots: number[] = [];
  for (let h = 0; h < 3; h++) for (let n = 0; n < s.pace.per_hour; n++) slots.push(start + h * HOUR + n * s.pace.gap_minutes * MINUTE);
  const pick = sampleStories.map((x, i) => ({ x, i })).filter(({ x, i }) => s.on.includes(x.country) && !s.skipped.includes(i) && senders(x.country).length).sort((a, b) => b.x.traffic - a.x.traffic || a.x.hoursAgo - b.x.hoursAgo);
  const limit = s.pace.max_per_day || Infinity;
  return slots.slice(0, limit).flatMap((slot, n) => {
    const hit = pick[n];
    if (!hit) return [];
    const { x, i } = hit, past = slot < Date.now(), failed = past && n === 1, use = senders(x.country).filter((a) => a.status !== "reconnect_needed"), left = senders(x.country).filter((a) => a.status === "reconnect_needed");
    const status = failed ? "failed" as const : past ? "published" as const : s.paused ? "held" as const : "queued" as const;
    return [{
      id: `q${i}`, rank: n + 1, slot_at: iso(slot), keyword_id: makeId("trend", i), keyword: x.term, country: x.country, country_name: nameOf(x.country), traffic_label: label(x.traffic), growth_pct: trend(i).growth_pct, score: 96 - n * 4,
      parts: { traffic: 40, growth: 30, freshness: 26 }, pinned: false, locked: past && !failed, preview: false, article: { id: makeId("seo", i), slug: x.slug, headline: x.title, image_url: image(x), source: "article" as const },
      sends: use.map((a, k) => ({ id: `q${i}-${a.id}`, account_id: a.id, platform: a.platform, account_name: a.name, at: iso(slot + k * MINUTE), status, post_url: null, error: failed ? "Sample error: the platform did not answer in time" : null })),
      not_sent: left.map((a) => ({ account_id: a.id, platform: a.platform, account_name: a.name, reason: "Needs reconnecting" })), state: failed ? "failed" as const : past ? "posted" as const : s.paused ? "paused" as const : "waiting" as const,
    }];
  });
}

const rebuild = () => { const s = state(); s.hour = hourStart(); s.items = buildQueue(); };
function items(): QueueItem[] {
  const s = state();
  if (s.hour !== hourStart()) { s.skipped = []; rebuild(); }
  return s.items;
}
const hours = () => {
  const all = items(), start = hourStart();
  return [0, 1, 2].map((h) => ({ start: iso(start + h * HOUR), end: iso(start + (h + 1) * HOUR), kind: h ? "provisional" as const : "now" as const, items: all.filter((q) => { const t = Date.parse(q.slot_at); return t >= start + h * HOUR && t < start + (h + 1) * HOUR; }) }));
};

const autopilot = (): QueueData["autopilot"] => ({
  paused: state().paused, last_run_at: iso(hourStart()), next_rebuild_at: iso(hourStart() + HOUR), published_today: 9 + items().filter((q) => q.state === "posted").length, failed_today: items().filter((q) => q.state === "failed").length,
  site_url_set: true, preview: false, scheduler_running: true, posts_today: 12,
});

function queue(): QueueData {
  const s = state(), all = items();
  return {
    autopilot: autopilot(), rules: { weights: { traffic: 40, growth: 30, freshness: 30 }, threshold: 50, ...s.pace, hours_ahead: 3, source: "trending", top_n: 10 },
    countries: COUNTRY_CHIPS.map(([code, name]) => ({ code, name, on: s.on.includes(code), accounts: accountsFor(code).map((a) => ({ id: a.id, platform: a.platform, name: a.name })), trending: sampleStories.filter((x) => x.country === code).length })),
    hours: hours(), skipped: s.skipped.map((i) => ({ keyword_id: makeId("trend", i), keyword: sampleStories[i].term, score: 50, reason: "You skipped it for this hour" })), skipped_total: s.skipped.length,
    rising: sampleStories.slice(-2).map((x, n) => ({ keyword_id: `r${n}`, keyword: x.term, score: 48 - n, country: x.country })), runs: [{ at: iso(hourStart()), trigger: "schedule", scored: sampleStories.length, queued: all.length, skipped: s.skipped.length }],
  };
}

const PLATFORM_KIND: Record<Platform, string> = { facebook: "Facebook Page", instagram: "Instagram Business", x: "X profile", linkedin: "LinkedIn Page", pinterest: "Pinterest board", reddit: "Reddit community" };
/** Connect/reconnect only ever exist for Facebook and X (docs/distribution.md). */
const CONNECTABLE: Platform[] = ["facebook", "x"];
function accountList(): AccountsData {
  const list = state().accounts, count = (status: Account["status"]) => list.filter((a) => a.status === status).length;
  return {
    accounts: list, platforms: CONNECTABLE.map((platform) => ({ platform, name: platforms[platform].name, kind: PLATFORM_KIND[platform], configured: true })),
    summary: { total: list.length, connected: count("connected"), expiring: count("expiring"), reconnect_needed: count("reconnect_needed"), platforms_connected: new Set(list.map((a) => a.platform)).size, platforms_total: CONNECTABLE.length },
  };
}

function overview(): DistributionOverviewData {
  const s = state(), all = items(), waiting = all.filter((q) => q.state === "waiting" || q.state === "paused"), list = accountList();
  return {
    autopilot: { paused: s.paused, last_run_at: iso(hourStart()), next_rebuild_at: iso(hourStart() + HOUR) },
    accounts: { summary: list.summary, queued_affected: waiting.filter((q) => q.not_sent.length).length, attention: s.accounts.flatMap((a) => (a.status === "connected" ? [] : [{ id: a.id, platform: a.platform, name: a.name, status: a.status, expires_in_days: a.expires_in_days }])) },
    kpis: { articles_7d: 64, articles_prev_7d: 51, scheduled: waiting.length, next_at: waiting[0]?.slot_at ?? null, published_7d: 148, failed_7d: 3, missed_7d: 0, success_rate: 98 },
    upcoming: waiting.slice(0, 5).map((q) => ({ id: q.id, slot_at: q.slot_at, keyword: q.keyword, country: q.country, country_name: q.country_name, article: q.article, platforms: [...new Set(q.sends.map((x) => x.platform))], state: q.state })),
    activity: sampleStories.slice(8, 14).map((x, n) => ({ id: `act${n}`, platform: (["facebook", "x", "linkedin", "instagram", "facebook", "x"] as const)[n], account_name: "Sample account", status: n === 3 ? "failed" : "published", at: iso(hourStart() - (n + 1) * 47 * MINUTE), headline: x.title, slug: x.slug, post_url: null, error: n === 3 ? "Sample error: the image was refused" : null })),
    platforms: (Object.keys(platforms) as Platform[]).filter((p) => s.accounts.some((a) => a.platform === p)).map((p, n) => ({ platform: p, name: platforms[p].name, accounts: s.accounts.filter((a) => a.platform === p).length, published_7d: [58, 31, 47, 12, 0][n] ?? 0, failed_7d: [0, 2, 1, 0, 0][n] ?? 0 })),
    setup: { accounts_connected: list.summary.connected, countries_chosen: s.on.length > 0, countries_on: s.on.map((c) => (c === "WW" ? "Worldwide" : nameOf(c))), routed_accounts: s.accounts.filter((a) => a.workspace !== "Worldwide").length, rules_saved: true, rules: { per_hour: s.pace.per_hour, gap_minutes: s.pace.gap_minutes, hours_ahead: 3 }, autopilot_on: !s.paused },
  };
}

const LIMITS: Record<Platform, number> = { facebook: 3000, instagram: 2200, x: 280, linkedin: 3000, pinterest: 500, reddit: 300 };
const hashtag = (x: SampleStory) => `#${x.tags[0].replace(/\s+/g, "")}`;
function writePost(i: number, tone: Post["tone"]): Post {
  const x = sampleStories[i], open = { calm: "", friendly: "ඔබත් මේ ගැන හිතුවද? ", punchy: "මේක දැනගන්නම ඕන! " }[tone];
  const text = `${open}${x.excerpt}\n\n${x.reasons[0]}\n\n${hashtag(x)}`;
  return { captions: { facebook: text, instagram: text, linkedin: text, x: `${open}${x.title} ${hashtag(x)}`.slice(0, 280), reddit: x.title }, edited: [], headline: x.title.slice(0, 70), style: "photo", tone, generated_at: iso(Date.now()), version: Date.now() };
}

function creator(): CreatorData {
  const s = state();
  return {
    gemini: { configured: true, model: "sample" }, settings: s.settings, autopilot: autopilot(),
    hours: hours().map((h) => ({ ...h, items: h.items.map((q) => {
      const i = Number(q.id.slice(1)), post = s.posts[i], x = sampleStories[i], chosen = [...new Set(q.sends.map((y) => y.platform))].filter((p) => s.settings.platforms.includes(p));
      return {
        id: q.id, slot_at: q.slot_at, keyword: q.keyword, country_name: q.country_name, state: q.state, locked: q.locked, preview: false, moved: s.moved.includes(q.id), article: q.article, sends: q.sends, targets: q.sends.filter((y) => chosen.includes(y.platform)).map((y) => `${platforms[y.platform].name} (${y.account_name})`),
        posts: (chosen.length ? chosen : s.settings.platforms).map((p) => ({ platform: p, name: platforms[p].name, limit: LIMITS[p], text: post?.captions[p] ?? `${x.title} ${hashtag(x)}`, caption: post?.captions[p] ?? null })),
        creation: post ? { captions: post.captions, edited: post.edited, headline: post.headline, style: post.style, tone: post.tone, error: null, generated_at: post.generated_at, version: post.version } : null,
      };
    }) })),
  };
}

const publish = (id: string) => { const q = items().find((x) => x.id === id); if (q) { q.state = "posted"; q.locked = true; q.sends = q.sends.map((x) => ({ ...x, status: "published", at: iso(Date.now()), error: null })); } };
/** Swaps the item's time with the next one that has not gone out. */
function later(id: string) {
  const all = items(), open = all.filter((q) => !q.locked && q.state !== "posted"), at = open.findIndex((q) => q.id === id), next = open[at + 1];
  if (at < 0 || !next) return;
  const move = (q: QueueItem, slot: string) => { q.slot_at = slot; q.sends = q.sends.map((x, k) => ({ ...x, at: iso(Date.parse(slot) + k * MINUTE) })); };
  const mine = open[at].slot_at;
  move(open[at], next.slot_at); move(next, mine);
  all.sort((a, b) => a.slot_at.localeCompare(b.slot_at)).forEach((q, n) => { q.rank = n + 1; });
  state().moved.push(id);
}

function writeSocial(id: string, i: number, instructions: string): SocialPost {
  const x = sampleStories[i];
  return {
    article_id: id, title: x.title, url: `/news/${x.slug}`, status: "ready", error: null, warning: null, caption: `${x.excerpt}\n\n${x.reasons.slice(0, 2).join(" ")}${instructions ? `\n\n(${instructions})` : ""}`, hashtags: x.tags.slice(0, 3).map((t) => `#${t.replace(/\s+/g, "")}`),
    card_url: `/og/story/${x.slug}`, card_headline: x.title, post_card_url: `/post-image/${id}?v=1`, model: "sample", input_tokens: 2140, output_tokens: 380, fb_post_id: null, fb_post_url: null, fb_uncertain: false, generated_at: iso(Date.now()), posted_at: null,
  };
}
const socialState = (id: string): SocialState => ({ configured: true, article: { id, kind: "article", title: sampleStories[storyOf(id)].title, url: `/news/${sampleStories[storyOf(id)].slug}`, published: true }, post: state().social[id] ?? null });

/** Answers the paths that lib/distribution.ts distributionCall() would send to the API. */
export function sampleDistribution<T>(method: string, path: string, body: unknown): CallResult<T> {
  const s = state(), b = (body ?? {}) as Record<string, unknown>, [area, id = "", action = "", verb = ""] = path.split("/");
  const good = (data: unknown): CallResult<T> => ({ ok: true, data: structuredClone(data) as T });
  const bad = (detail: string, status = 404): CallResult<T> => ({ ok: false, status, detail });
  if (area === "overview") return good(overview());
  if (area === "queue") {
    if (id === "pause") { s.paused = b.paused === true; for (const q of items()) if (q.state === "waiting" || q.state === "paused") { q.state = s.paused ? "paused" : "waiting"; q.sends = q.sends.map((x) => ({ ...x, status: s.paused ? "held" : "queued" })); } }
    else if (id === "countries") { s.on = b.on ? [...new Set([...s.on, action])] : s.on.filter((c) => c !== action); rebuild(); }
    else if (id === "rules") { s.pace = { per_hour: Number(b.per_hour), gap_minutes: Number(b.gap_minutes), max_per_day: Number(b.max_per_day) }; rebuild(); }
    else if (id === "rebuild") rebuild();
    else if (id === "items" && verb === "skip") { s.skipped.push(Number(action.slice(1))); rebuild(); }
    else if (id === "items" && verb === "publish-now") publish(action);
    return good(queue());
  }
  if (area === "accounts") {
    if (id === "connect" || action === "reconnect") return good({ status: "not_configured", detail: "This is sample data. Connect the API to link a real account" });
    const a = s.accounts.find((x) => x.id === id);
    if (id && !a) return bad("Unknown account");
    if (a && action === "sync") { a.last_sync_at = iso(Date.now()); return good({ result: "ok", account: a }); }
    if (a && method === "PATCH") { a.workspace = String(b.workspace); rebuild(); return good(a); }
    if (a && method === "DELETE") { s.accounts = s.accounts.filter((x) => x !== a); rebuild(); return good({ deleted: true, revoked_at_platform: true }); }
    return good(accountList());
  }
  if (area === "creator") {
    if (id === "settings") s.settings = b as unknown as CreatorSettings;
    if (id === "items") {
      const i = Number(action.slice(1)), post = s.posts[i];
      if (!items().some((q) => q.id === action)) return bad("That post is no longer in the queue");
      if (verb === "generate") s.posts[i] = writePost(i, (b.tone as Post["tone"]) ?? post?.tone ?? s.settings.tone);
      else if (verb === "publish") publish(action);
      else if (verb === "later") later(action);
      else if (verb === "skip") { s.skipped.push(i); rebuild(); }
      else {
        const base = post ?? { ...writePost(i, s.settings.tone), captions: {}, generated_at: null }, captions = (b.captions ?? {}) as Post["captions"];
        s.posts[i] = { ...base, captions: { ...base.captions, ...captions }, edited: [...new Set([...base.edited, ...(Object.keys(captions) as Platform[])])], headline: typeof b.headline === "string" ? b.headline : base.headline, style: (b.style as Post["style"]) ?? base.style, version: Date.now() };
      }
    }
    return good(creator());
  }
  if (area === "social-posts") {
    if (!id) return good({ configured: true, items: Object.values(s.social), usage: [0, 1, 2].map((n) => ({ day: iso(Date.now() - n * DAY).slice(0, 10), calls: 6 - n, input_tokens: 12_840 - n * 2140, output_tokens: 2280 - n * 380 })) } satisfies SocialList);
    if (!storyAt(id)) return bad("Unknown article");
    const post = s.social[id];
    if (action === "generate") s.social[id] = writeSocial(id, storyOf(id), String(b.instructions ?? ""));
    else if (action === "post" && post) s.social[id] = { ...post, status: "posted", posted_at: iso(Date.now()) };
    else if (method === "PATCH" && post) s.social[id] = { ...post, caption: String(b.caption ?? ""), hashtags: (b.hashtags as string[]) ?? [] };
    return good(socialState(id));
  }
  return bad("Not found");
}

/** The text and photo of one post image (/post-image/{id}); null when the id is not a sample story. */
export function samplePostCard(id: string) {
  const x = /^[a-f0-9]{24}$/.test(id) ? storyAt(id) : undefined;
  if (!x) return null;
  const post = state().posts[storyOf(id)];
  return { story: x, headline: post?.headline ?? x.title, style: post?.style ?? "photo", image_url: image(x) };
}

/** Search performance: the last 28 days Google would have, three days behind. */
export function sampleSearchReport(siteUrl: string): SearchReport {
  const row = (keys: string[], impressions: number, ctr: number, position: number): Row => ({ keys, impressions, clicks: Math.round(impressions * ctr), ctr, position });
  const day = (n: number) => iso(Date.now() - n * DAY).slice(0, 10), page = (x: SampleStory) => `${siteUrl}/news/${x.slug}`;
  return {
    status: "ok", from: day(30), to: day(3),
    queries: sampleStories.slice(0, 12).map((x, n) => { const r = row([x.term], 9800 - n * 640, 0.09 - n * 0.004, 2.1 + n * 0.6); return { ...r, previousClicks: Math.round(r.clicks * [0.7, 1.2, 0.9, 0.5][n % 4]) }; }),
    striking: sampleStories.slice(3, 9).map((x, n) => row([`${x.term} අද`, page(x)], 4200 - n * 380, 0.021, 5.2 + n * 1.4)), lowCtr: sampleStories.slice(9, 13).map((x, n) => row([page(x)], 3600 - n * 410, 0.012 + n * 0.002, 2.4 + n * 0.5)),
  };
}
