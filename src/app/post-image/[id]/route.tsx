import type { NextRequest } from "next/server";
import { logoDataUri, renderCard } from "@/lib/card";
import { categoryByApi } from "@/content/public";
import { adminSample } from "@/lib/auth";
import { photoDataUri } from "@/lib/og-photo";
import { samplePostCard } from "@/lib/sample-admin";
import { TemplateCard, photoBox, type CardText, type Template } from "./templates";

/**
 * /post-image/{article id}: the card a social post shows (Post creation, docs/distribution.md). Public on purpose: the
 * platforms download it. Text comes from the API (GET /api/public/v1/post-cards/{id}); JPEG because Instagram accepts nothing else.
 * The drawing is in ./templates.tsx: the headline card by default, `?t=split` for the split layout.
 */
const SIZES = { square: [1080, 1080], portrait: [1080, 1350] } as const;

/** A sample story's card, while no API is set. */
function sampleCard(id: string): Card | null {
  const c = samplePostCard(id);
  return c && { headline: c.headline, tag: categoryByApi(c.story.category)?.name ?? "", facts: [], summary: c.story.excerpt, source: "නියැදි පුවත", date: new Date().toISOString(), style: c.style, image_url: c.image_url };
}

interface Card extends CardText { style: "photo" | "facts" | "brand"; image_url: string | null }

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const size = req.nextUrl.searchParams.get("size") === "portrait" ? "portrait" : "square";
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return new Response("Not found", { status: 404 });
  const base = (process.env.PUBLIC_API_URL || process.env.TRENDS_BACKEND_URL || "http://localhost:8000").replace(/\/$/, "");
  let card = adminSample() ? sampleCard(id) : null;
  if (!card) {
    const res = await fetch(`${base}/api/public/v1/post-cards/${id}`, { cache: "no-store", signal: AbortSignal.timeout(5000) }).catch(() => null);
    if (!res?.ok) return new Response("Not found", { status: res?.status === 404 ? 404 : 502 });
    card = (await res.json()) as Card;
  }

  const [width, height] = SIZES[size];
  const template: Template = req.nextUrl.searchParams.get("t") === "split" ? "split" : "headline";
  const [pw, ph] = photoBox(template, width, height);
  const [photo, logo] = await Promise.all([card.style !== "brand" && card.image_url ? photoDataUri(card.image_url, pw, ph) : null, logoDataUri()]);
  const image = await renderCard(<TemplateCard template={template} card={card} logo={logo} photo={photo} width={width} height={height} />, width, height);
  const jpg = await image.jpeg({ quality: 88 }).toBuffer();
  // the URL carries ?v={last change} (and ?t={template}), so a given URL never changes its picture
  const cache = req.nextUrl.searchParams.has("v") ? "public, max-age=86400" : "no-store";
  return new Response(new Uint8Array(jpg), { headers: { "content-type": "image/jpeg", "cache-control": cache } });
}
