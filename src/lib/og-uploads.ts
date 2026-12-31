import path from "node:path";

/** Where the news cards are written. Outside public/ and .next/, so a deploy never removes them. Server only. */
export const uploadDir = () => process.env.OG_UPLOAD_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), "uploads", "og");

/** A new name for each render: a changed card gets a new URL, so platforms do not keep showing the old one. */
export const cardFileName = (slug: string) => `${slug}-${Date.now()}.jpg`;
