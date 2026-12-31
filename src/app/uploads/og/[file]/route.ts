import { readFile } from "node:fs/promises";
import path from "node:path";
import { uploadDir } from "@/lib/og-uploads";

/** GET /uploads/og/{file}: the saved news cards. File names carry a timestamp, so they never change. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[a-z0-9-]{1,100}\.jpg$/.test(file)) return new Response("Not found", { status: 404 });
  const bytes = await readFile(path.join(uploadDir(), file)).catch(() => null);
  if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(bytes), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } });
}
