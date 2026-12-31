import { backend, backendPost } from "@/lib/backend";

/**
 * Per-article page views, stored by the collector API (`article_views` collection, /api/v1/views/{key}), so counts survive
 * deploys and are shared by every web server. Needs TRENDS_BACKEND_API_KEY with the news:read scope. When the API is
 * unavailable a count reads 0 and the view is not recorded (best effort: a page never breaks).
 * Key: the story slug, or the article id for API / trend articles.
 */
export const VIEW_ID = /^[a-z0-9][a-z0-9-]{0,199}$/;
interface Views { key: string; views: number }

export async function getViews(id: string): Promise<number> {
  return (await backend<Views>(`views/${encodeURIComponent(id)}`))?.views ?? 0;
}

/** Adds one view and returns the new total. */
export async function addView(id: string): Promise<number> {
  return (await backendPost<Views>(`views/${encodeURIComponent(id)}`))?.views ?? 0;
}
