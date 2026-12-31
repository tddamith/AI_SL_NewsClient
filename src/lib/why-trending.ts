import { cacheLife, cacheTag } from "next/cache";
import { fetchWithin } from "@/lib/fetch-within";

/**
 * "Why it is trending" copy for trend article pages, written by Claude from the trend + headline data only.
 * Env: ANTHROPIC_API_KEY (server only; optional: returns null when missing so the page keeps its template text),
 * WHY_TRENDING_MODEL (default claude-sonnet-5-5). Results are cached per story.
 */
export interface WhyTrending {
  headline_summary: string;
  why_trending: string;
  key_points: string[];
  who_is_involved: { name: string; role: string }[];
  coverage_angles: { source: string; angle: string }[];
  what_to_watch: string;
  faq: { q: string; a: string }[];
  confidence: "high" | "medium" | "low";
  seo: { meta_description: string; keywords: string[] };
}

export interface WhyInput {
  id: string; keyword: string; region: string; volume: string; status: string; duration: string; related: string[];
  main: { source: string; title: string; snippet?: string; publishedAt?: string };
  others: { source: string; title: string; snippet?: string; publishedAt?: string }[];
}

const SYSTEM = `You are the news desk writer of a Sinhala news site. You explain why a search term is trending, using ONLY the data provided. You never invent facts, numbers, quotes, scores, dates or people. You do not copy publisher text: write everything in your own words, and never quote more than 12 consecutive words from any source (at most one short quote per source, in quotation marks, attributed). If the data does not support a claim, leave it out. Write every value in clear, simple, neutral Sinhala (සිංහල) for a general reader in Sri Lanka; keep names, abbreviations and numbers as they appear in the data when they have no common Sinhala form. Keep the JSON keys and the confidence value in English. No hype, no clickbait, no emojis.`;

const SHAPE = `OUTPUT: return ONLY valid JSON in this exact shape:
{
  "headline_summary": "One sentence, max 25 words, plain-language answer to 'why is {{keyword}} trending?'",
  "why_trending": "2-3 short paragraphs (120-200 words total) separated by blank lines. Start with the trigger, then the context, then the search signal (volume, region, how long it has been trending).",
  "key_points": ["3-5 bullets, each under 20 words, each a distinct fact from the data"],
  "who_is_involved": [{"name": "...", "role": "one short line on who they are in this story"}],
  "coverage_angles": [{"source": "...", "angle": "one line on what this outlet focuses on, in your own words"}],
  "what_to_watch": "1-2 sentences, or empty string if the data gives nothing",
  "faq": [{"q": "a question a searcher would ask", "a": "1-2 sentence answer from the data only"}],
  "confidence": "high | medium | low (how sure you are of the link between the search term and the story)",
  "seo": { "meta_description": "max 155 characters", "keywords": ["5-8 terms taken from the data"] }
}

RULES
- Every fact must be traceable to the TREND DATA, MAIN STORY or OTHER COVERAGE above.
- Don't state scores, stats or results unless they appear in the data, word for word or as numbers.
- Make "faq" 2-4 items, and only include questions the data can answer.
- If the data is thin, write less, not more. A short accurate entry beats a long padded one.
- Don't mention that you are an AI, or refer to "the data provided", in the output text.`;

const line = (s: { source: string; title: string; snippet?: string; publishedAt?: string }) => `- ${s.source} | ${s.title} | ${s.snippet ?? ""} | ${s.publishedAt ?? ""}`;

function userPrompt(i: WhyInput): string {
  return `Write the "Why it is trending" content for this story page.

TREND DATA
- Search term: ${i.keyword}
- Region: ${i.region}
- Search volume: ${i.volume}
- Trend status: ${i.status}
- Trending for: ${i.duration}
- Related searches: ${i.related.join(", ")}
- Current time (UTC): ${new Date().toISOString()}

MAIN STORY
- Publisher: ${i.main.source}
- Headline: ${i.main.title}
- Snippet/description: ${i.main.snippet ?? ""}
- Published: ${i.main.publishedAt ?? ""}

OTHER COVERAGE (list)
${i.others.map(line).join("\n")}

TASKS
1. Work out how the search term connects to the story. The term may be a person, team, event or phrase that only appears in some headlines. If the connection is clear, explain it. If it is only likely, use cautious wording ("appears to be linked to..."). If you can't establish it, say people are searching for the term while it shows up in coverage of this story, and say nothing more.
2. Explain the trigger: what happened, roughly when, and why people are looking it up now.
3. Add background only if the provided data supports it.
4. List the separate angles the different outlets are covering, so readers know which link to open.
5. Note what to watch next, only if the data points to it.

${SHAPE.replace("{{keyword}}", i.keyword)}`;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const strs = (v: unknown) => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);
const pairs = <K extends string>(v: unknown, a: K, b: K) =>
  (Array.isArray(v) ? v : []).map((x) => ({ [a]: str((x as Record<string, unknown>)?.[a]), [b]: str((x as Record<string, unknown>)?.[b]) }) as Record<K, string>).filter((x) => x[a] && x[b]);

function parse(text: string): WhyTrending | null {
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  if (start < 0 || end < start) return null;
  try {
    const j = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
    const why = str(j.why_trending), summary = str(j.headline_summary);
    if (!why || !summary) return null;
    const conf = str(j.confidence);
    const seo = (j.seo ?? {}) as Record<string, unknown>;
    return {
      headline_summary: summary, why_trending: why, key_points: strs(j.key_points).slice(0, 5),
      who_is_involved: pairs(j.who_is_involved, "name", "role"), coverage_angles: pairs(j.coverage_angles, "source", "angle"),
      what_to_watch: str(j.what_to_watch), faq: pairs(j.faq, "q", "a").slice(0, 4),
      confidence: conf === "high" || conf === "medium" ? conf : "low",
      seo: { meta_description: str(seo.meta_description).slice(0, 155), keywords: strs(seo.keywords).slice(0, 8) },
    };
  } catch { return null; }
}

/** Generated once per story and cached; null when no API key is set, the call fails, or the reply is not valid JSON. */
export async function getWhyTrending(input: WhyInput): Promise<WhyTrending | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
  cacheTag(`why-${input.id}`);
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  try {
    const res = await fetchWithin("https://api.anthropic.com/v1/messages", 30000, {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: process.env.WHY_TRENDING_MODEL || "claude-sonnet-5-5", max_tokens: 1500, system: SYSTEM, messages: [{ role: "user", content: userPrompt(input) }] })
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { content?: { type: string; text?: string }[] };
    return parse(body.content?.find((c) => c.type === "text")?.text ?? "");
  } catch { return null; }
}
