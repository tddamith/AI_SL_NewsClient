/** GET /api/v1/distribution/social-posts/{id} (ai_whytrends_api app/modules/social_posts). Dates are ISO strings. */
export interface SocialPost {
  article_id: string; title: string | null; url: string | null; status: "pending" | "generating" | "ready" | "failed" | "posted";
  error: string | null; warning: string | null; caption: string | null; hashtags: string[]; card_url: string | null; card_headline: string | null;
  /** The 1080×1080 post image (headline post template) posted to Facebook as a photo; null for posts drawn before it existed. Absent from older APIs. */
  post_card_url?: string | null;
  model: string | null; input_tokens: number | null; output_tokens: number | null; fb_post_id: string | null; fb_post_url: string | null;
  fb_uncertain: boolean; generated_at: string | null; posted_at: string | null;
}
export interface SocialState { configured: boolean; article: { id: string; kind: "article" | "headline"; title: string; url: string; published: boolean }; post: SocialPost | null }
export interface SocialList { configured: boolean; items: SocialPost[]; usage: { day: string; calls: number; input_tokens: number; output_tokens: number }[] }
