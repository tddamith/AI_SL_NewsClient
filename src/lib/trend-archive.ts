import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { CountryTrend, CountryTrendsData, TrendNews } from "@/components/trendline";
import { backendPost } from "@/lib/backend";

/**
 * Keeps every trend headline the site has linked to, so its /news/{slug} page still opens after the item leaves the
 * live feed. Each one is saved in MongoDB through the collector API (permanent, found by the article id) and in a JSON file on the server (one Node process, see deploy.sh); TREND_ARCHIVE_FILE overrides the location.
 * Pages prerendered by `next build` link to headlines only the build machine has seen, so deploy.sh uploads that
 * machine's archive as *.build.json, which is read as a fallback.
 * Archiving is best effort: a read or write failure never breaks a page.
 */
export interface TrendArticle { country: CountryTrendsData; trend: CountryTrend; item: TrendNews; image: string }
type Archive = Record<string, TrendArticle & { savedAt: number }>;

const KEEP_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_ITEMS = 15_000;
const file = () => process.env.TREND_ARCHIVE_FILE || path.join(/* turbopackIgnore: true */ process.cwd(), ".data", "trend-archive.json");

const buildFile = () => file().replace(/\.json$/, ".build.json");

const memory = new Map<string, { mtime: number; data: Archive }>();
let queue: Promise<void> = Promise.resolve();

async function load(name: string): Promise<Archive> {
  try {
    const { mtimeMs } = await stat(name);
    let cached = memory.get(name);
    if (cached?.mtime !== mtimeMs) memory.set(name, (cached = { mtime: mtimeMs, data: JSON.parse(await readFile(name, "utf8")) as Archive }));
    return cached.data;
  } catch (e) {
    // a missing file is an empty archive; anything else must not be mistaken for one, or the next save would wipe it
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw e;
  }
}

const BATCH = 30; // the API takes at most 50 per call and 64 KB per request
// a page render waits this long for the database, then the save carries on by itself (a slow "use cache" fails the build)
const SAVE_WAIT_MS = 3000;

/** MongoDB copy (`headline_articles`); the API derives the id from the URL, the same way as trendNewsId(). */
async function saveToDatabase(items: [id: string, article: TrendArticle][]) {
  const rows = items.map(([, { country, trend, item, image }]) => ({
    url: item.url, title: item.title.slice(0, 500), source: item.source.slice(0, 200), image, country: country.code,
    keyword: trend.term.slice(0, 200), traffic: trend.traffic, traffic_label: trend.trafficLabel, trend_image: trend.image,
    published_at: new Date(trend.publishedAt).toISOString(),
  }));
  for (let i = 0; i < rows.length; i += BATCH) {
    if (await backendPost("headlines", { items: rows.slice(i, i + BATCH) })) continue;
    if (process.env.TRENDS_BACKEND_API_KEY) console.error(`trend archive: ${rows.length - i} headlines not saved to the database`);
    return; // API down or key without news:discover: the next refresh sends them again
  }
}

export async function archiveTrends(items: [id: string, article: TrendArticle][], now: number): Promise<void> {
  if (!items.length) return queue;
  const saved = saveToDatabase(items);
  queue = queue.then(async () => {
    const data: Archive = { ...(await load(file())) };
    for (const [id, a] of items) data[id] = { ...a, savedAt: now };
    const kept = Object.entries(data).filter(([, a]) => now - a.savedAt < KEEP_MS).sort(([, a], [, b]) => b.savedAt - a.savedAt).slice(0, MAX_ITEMS);
    const tmp = `${file()}.${randomUUID()}.tmp`;
    await mkdir(path.dirname(file()), { recursive: true });
    await writeFile(tmp, JSON.stringify(Object.fromEntries(kept)));
    await rename(tmp, file());
  }).catch((e) => console.error("trend archive: save failed", e));
  await Promise.all([queue, Promise.race([saved, new Promise((done) => setTimeout(done, SAVE_WAIT_MS))])]);
}

/** Everything archived (server file first, so it wins over the build machine's copy). */
export async function listArchivedTrends(): Promise<TrendArticle[]> {
  const [own, build] = await Promise.all([file(), buildFile()].map((name) => load(name).catch(() => ({}) as Archive)));
  return Object.values({ ...build, ...own });
}

export async function findArchivedTrend(id: string): Promise<TrendArticle | null> {
  for (const name of [file(), buildFile()]) {
    const found = await load(name).then((data) => data[id], () => undefined);
    if (found) return found;
  }
  return null;
}
