import { connection, type NextRequest } from "next/server";
import sharp from "sharp";
import { site } from "@/config/site";
import { SECTION_LABEL } from "@/content/stories";
import { pngResponse, textCard } from "@/lib/card";
import { photoDataUri } from "@/lib/og-photo";
import { getStory } from "@/lib/stories";

/**
 * Share card (1200×630) for a written article, /news/{slug}: its og:image / twitter:image when it has no news card
 * (StoryView, shareImage in lib/seo.ts). The featured picture is cropped to 1200×630; pictures under 600px wide would look
 * blurry enlarged, so those, and articles without one, get a text card.
 */
const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);

export async function GET(_req: NextRequest, ctx: RouteContext<"/og/story/[slug]">) {
  await connection(); // articles change: render on request, never at build time
  const { slug } = await ctx.params;
  const s = await getStory(slug);
  const pic = s?.image?.url ? await photoDataUri(s.image.url, 1200, 630, 600) : null;
  if (pic) return pngResponse(sharp(Buffer.from(pic.slice(pic.indexOf(",") + 1), "base64")));
  return pngResponse(await textCard(s ? { label: s.categoryName ?? SECTION_LABEL[s.section], title: clip(s.seoTitle, 110), text: clip(s.dek, 130) } : { title: site.tagline }));
}
