import { site } from "@/config/site";
import { pngResponse, textCard } from "@/lib/card";

export const alt = `${site.name}: ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The site's default social share card. */
export default async function OpengraphImage() {
  return pngResponse(await textCard({ title: site.tagline, text: site.description }));
}
