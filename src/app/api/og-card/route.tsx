import { timingSafeEqual } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { site } from "@/config/site";
import { CARD, HEAD, logoDataUri, renderCard, TEXT } from "@/lib/card";
import { photoDataUri } from "@/lib/og-photo";
import { cardFileName, uploadDir } from "@/lib/og-uploads";
import { TemplateCard, photoBox } from "@/app/post-image/[id]/templates";

/**
 * POST /api/og-card  with header `x-og-secret: $OG_RENDER_SECRET`, body { slug, headline, kicker, image, summary?, highlight? }.
 * The API calls it for a social post (docs/social-posts.md): renders the 1200×630 news card with satori (lib/card.tsx), saves it
 * as a JPEG and answers { url, path, post_url, post_path }. `url` is the link-preview card (og:image, 1200×630); `post_url` is
 * the 1080×1080 Facebook post image in the post template (src/app/post-image/[id]/templates.tsx), which the API posts as a photo. Satori draws text as text (no HTML is parsed) and
 * has no CSS variables.
 */
const W = 1200, H = 630, PAD = 64;
const POST_SIZE = 1080;   // the Facebook post image, square

function authorised(given: string | null): boolean {
  const secret = process.env.OG_RENDER_SECRET || process.env.SHARED_SECRET;
  if (!secret || !given) return false;
  const a = Buffer.from(given), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Largest size at which the headline wraps to 3 lines or fewer (estimate: Sinhala letters average about 0.62 em). */
function headlineSize(text: string): number {
  for (const size of [76, 68, 60, 52]) {
    const perLine = Math.floor((W - PAD * 2) / (size * 0.62));
    let lines = 1, used = 0;
    for (const word of text.split(" ")) {
      if (used && used + 1 + word.length > perLine) { lines += 1; used = word.length; }
      else used += (used ? 1 : 0) + word.length;
    }
    if (lines <= 3) return size;
  }
  return 48;
}

export async function POST(req: Request) {
  if (!authorised(req.headers.get("x-og-secret"))) return Response.json({ ok: false }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { slug?: unknown; headline?: unknown; kicker?: unknown; image?: unknown; summary?: unknown; highlight?: unknown } | null;
  const headline = typeof body?.headline === "string" ? body.headline.trim().slice(0, 100) : "";
  if (!headline) return Response.json({ ok: false, detail: "headline is required" }, { status: 422 });
  const kicker = typeof body?.kicker === "string" ? body.kicker.trim().slice(0, 24) : "";
  const summary = typeof body?.summary === "string" ? body.summary.trim().slice(0, 170) : "";
  const highlight = typeof body?.highlight === "string" ? body.highlight.trim().slice(0, 60) : "";
  const slug = (typeof body?.slug === "string" ? body.slug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") : "").slice(0, 80) || "card";

  const [pw, ph] = photoBox("headline", POST_SIZE, POST_SIZE);
  const [background, postPhoto, logo] = await Promise.all([
    typeof body?.image === "string" ? photoDataUri(body.image, W, H, 600) : Promise.resolve(null),
    typeof body?.image === "string" ? photoDataUri(body.image, pw, ph, 400) : Promise.resolve(null),
    logoDataUri(),
  ]);
  const size = headlineSize(headline);

  const png = await renderCard(
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", backgroundImage: `linear-gradient(135deg, ${CARD.brand} 0%, ${CARD.black} 80%)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- satori draws plain <img> */}
        {background ? <img src={background} width={W} height={H} alt="" style={{ position: "absolute", top: 0, left: 0 }} /> : null}
        <div style={{ position: "absolute", top: 0, left: 0, width: W, height: H, display: "flex", backgroundImage: "linear-gradient(180deg, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,0.95) 100%)" }} />
        <div style={{ boxSizing: "border-box", position: "absolute", top: 0, left: 0, width: W, height: H, display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: PAD }}>
          {kicker ? (
            <div style={{ display: "flex", marginBottom: 22 }}>
              <div style={{ display: "flex", background: CARD.yellow, color: CARD.black, borderRadius: 0, padding: "10px 22px", fontFamily: TEXT, fontSize: 24 }}>{kicker}</div>
            </div>
          ) : null}
          <div style={{ display: "block", lineClamp: 3, fontFamily: HEAD, fontSize: size, lineHeight: 1.35, color: CARD.white }}>{headline}</div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 34 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} width={84} height={82} alt="" />
            <div style={{ display: "flex", marginLeft: 16, fontFamily: TEXT, fontSize: 28, color: CARD.white }}>{site.name}</div>
          </div>
        </div>
      </div>
    , W, H);
  const post = await renderCard(
    <TemplateCard template="headline" logo={logo} photo={postPhoto} width={POST_SIZE} height={POST_SIZE}
      card={{ headline, tag: kicker, facts: [], highlight, summary, date: new Date().toISOString() }} />,
    POST_SIZE, POST_SIZE);

  const [jpg, postJpg] = await Promise.all([png, post].map((img) => img.jpeg({ quality: 88, mozjpeg: true }).toBuffer()));
  const file = cardFileName(slug);
  const postFile = file.replace(/\.jpg$/, "-post.jpg");
  const target = path.join(uploadDir(), file);
  const postTarget = path.join(uploadDir(), postFile);
  await mkdir(uploadDir(), { recursive: true });
  await Promise.all([writeFile(target, jpg), writeFile(postTarget, postJpg)]);
  const base = `${site.url.replace(/\/$/, "")}/uploads/og`;
  return Response.json({ url: `${base}/${file}`, path: target, bytes: jpg.length, post_url: `${base}/${postFile}`, post_path: postTarget });
}
