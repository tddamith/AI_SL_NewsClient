import { connection, type NextRequest } from "next/server";
import sharp, { type Sharp } from "sharp";
import { site } from "@/config/site";
import { publicCopy } from "@/content/public";
import { pngResponse, textCard } from "@/lib/card";
import { getTrendArticle } from "@/lib/country-trends";
import { articleIdFromSlug } from "@/lib/news-link";

/**
 * Share card (1200×630) for a trending story page, /news/{title}-{id}. Its og:image / twitter:image point here (TrendArticleView),
 * because the story's own picture is a Google thumbnail of about 100px that Facebook and X drop from link previews.
 * When the picture loads, the card is that picture filling 1200×630; without one it is a text card.
 */
const t = publicCopy.shareCard;
const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);

/** The picture cropped to the card, or null: one that fails to load must not break the card. */
async function picture(url: string): Promise<Sharp | null> {
  if (!/^https:\/\//.test(url)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok || !/^image\/(png|jpe?g|webp|gif)/.test(res.headers.get("content-type") ?? "")) return null;
    const buf = await res.arrayBuffer();
    return buf.byteLength > 2_000_000 ? null : sharp(await sharp(Buffer.from(buf)).resize(1200, 630, { fit: "cover" }).png().toBuffer());
  } catch {
    return null;
  }
}

export async function GET(_req: NextRequest, ctx: RouteContext<"/og/news/[slug]">) {
  await connection(); // the trend feed changes: render on request, never at build time
  const { slug } = await ctx.params;
  const id = articleIdFromSlug(slug);
  const d = id ? await getTrendArticle(id) : null;
  if (!d) return pngResponse(await textCard({ title: site.tagline, text: site.description }));
  const pic = await picture(d.image || d.item.image || d.trend.image || "");
  return pngResponse(pic ?? (await textCard({ label: t.badge(d.country.name, d.trend.trafficLabel), title: t.hook(clip(d.trend.term, 48)), text: clip(d.item.title, 130), cta: t.cta })));
}
