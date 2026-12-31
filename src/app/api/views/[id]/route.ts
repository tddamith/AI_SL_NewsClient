import { NextResponse } from "next/server";
import { addView, getViews, VIEW_ID } from "@/lib/view-counts";

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|curl|wget|python-requests/i;
type Ctx = { params: Promise<{ id: string }> };

/** GET /api/views/{id}: current count. POST: count one view (ignored for crawlers) and return the new total. Never cached. */
export async function GET(_: Request, { params }: Ctx) {
  const { id } = await params;
  if (!VIEW_ID.test(id)) return NextResponse.json({ views: 0 }, { status: 400 });
  return NextResponse.json({ views: await getViews(id) }, { headers: { "cache-control": "no-store" } });
}

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!VIEW_ID.test(id)) return NextResponse.json({ views: 0 }, { status: 400 });
  const views = BOT.test(req.headers.get("user-agent") ?? "") ? await getViews(id) : await addView(id);
  return NextResponse.json({ views }, { headers: { "cache-control": "no-store" } });
}
