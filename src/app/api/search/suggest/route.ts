import { NextResponse } from "next/server";
import { COUNTRIES } from "@/content/public";
import { getTrendingGroups } from "@/lib/trending-groups";
import { plain, searches } from "@/lib/si";
import { searchArticles } from "@/lib/public-api";

export interface Suggestion { type: "keyword" | "story" | "country"; label: string; meta: string; href: string }

/** GET /api/search/suggest?q=ba → { q, items: Suggestion[] } : matching trending keywords, story headlines and countries (max 8). */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
  if (q.length < 2) return NextResponse.json({ q, items: [] });
  const words = plain(q).split(" ");
  const has = (s: string) => { const l = plain(s); return words.every((w) => l.includes(w)); };
  const [{ keywords, groups }, api] = await Promise.all([getTrendingGroups(), searchArticles(q, 1)]);

  const items: Suggestion[] = [];
  const seen = new Set<string>();
  const push = (s: Suggestion) => { const k = s.type + s.label.toLowerCase(); if (!seen.has(k)) { seen.add(k); items.push(s); } };
  // starts-with keywords first, then contains
  const kw = keywords.filter((k) => has(k.term)).sort((a, b) => Number(plain(b.term).startsWith(plain(q))) - Number(plain(a.term).startsWith(plain(q))) || b.traffic - a.traffic);
  for (const k of kw.slice(0, 4)) push({ type: "keyword", label: k.term, meta: `${searches(k.trafficLabel)} · ${k.country}`, href: `/search?q=${encodeURIComponent(k.term)}` });
  for (const c of COUNTRIES.filter((c) => has(c.name)).slice(0, 2)) push({ type: "country", label: c.name, meta: "පුවත්", href: `/country/${c.code.toLowerCase()}` });
  for (const a of (api?.items ?? []).slice(0, 3)) push({ type: "story", label: a.headline, meta: a.category, href: `/news/${a.slug}` });
  for (const g of groups) for (const s of g.items) if (items.length < 8 && has(`${s.title} ${s.term}`)) push({ type: "story", label: s.title, meta: `${g.name} · ${s.source}`, href: s.href });

  return NextResponse.json({ q, items: items.slice(0, 8) }, { headers: { "cache-control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
