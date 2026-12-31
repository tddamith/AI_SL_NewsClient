import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const MAX_PHOTO = 8 * 1024 * 1024;

/** A remote photo cropped to size as a JPEG data URI, or null (callers then use brand colours). Only public https hosts are
 *  fetched. `minWidth` skips pictures too small to enlarge (Google Trends thumbnails). Server only. */
export async function photoDataUri(url: string, width: number, height: number, minWidth = 0): Promise<string | null> {
  try {
    const sample = url.match(/^\/img\/sample\/([a-z]+)\.jpg$/)?.[1]; // the sample stories' own pictures
    if (sample) return `data:image/jpeg;base64,${(await sharp(await readFile(join(process.cwd(), "public/img/sample", `${sample}.jpg`))).resize(width, height, { fit: "cover" }).jpeg({ quality: 85 }).toBuffer()).toString("base64")}`;
    const u = new URL(url);
    if (u.protocol !== "https:" || !u.hostname.includes(".") || /^[\d.]+$|^\[|\.local$|\.internal$/.test(u.hostname)) return null;
    const res = await fetch(u, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!res.ok || !res.headers.get("content-type")?.startsWith("image/") || Number(res.headers.get("content-length") ?? 0) > MAX_PHOTO) return null;
    const bytes = await res.arrayBuffer();
    if (bytes.byteLength > MAX_PHOTO) return null;
    const image = sharp(Buffer.from(bytes));
    if (minWidth && ((await image.metadata()).width ?? 0) < minWidth) return null;
    const jpg = await image.resize(width, height, { fit: "cover" }).jpeg({ quality: 85 }).toBuffer();
    return `data:image/jpeg;base64,${jpg.toString("base64")}`;
  } catch {
    return null;
  }
}
