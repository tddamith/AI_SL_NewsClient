import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { getTrendArticle } from "@/lib/country-trends";
import { getApiArticle } from "@/lib/news-api";
import { articleIdFromSlug } from "@/lib/news-link";
import { getRedirect } from "@/lib/public-api";
import { getAllStories } from "@/lib/stories";
import { ApiArticleView, apiArticleMetadata } from "./ApiArticleView";
import { TrendArticleView, trendArticleMetadata } from "./TrendArticleView";
import { StoryView, hasStory, storyMetadata } from "./StoryView";

/**
 * /news/[slug]: the one article route. A slug is either an editorial story (content/stories.ts or the editorial feed)
 * or a collector-API article ("{title}-{24-hex id}", see lib/news-link.ts). Editorial slugs are prerendered;
 * API articles render on demand and are cached/revalidated by tag (docs/news-page.md).
 */
type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const slugs = (await getAllStories()).map((s) => ({ slug: s.slug }));
  return slugs.length ? slugs : [{ slug: "latest" }]; // Next.js needs at least one; before the first story is published this one is "not found"
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (await hasStory(slug)) return storyMetadata(slug);
  return (await apiArticleMetadata(slug)) ?? (await trendArticleMetadata(slug)) ?? { title: "Story not found", robots: { index: false } };
}

export default async function NewsArticlePage({ params }: Props) {
  const { slug } = await params;
  if (await hasStory(slug)) return <StoryView slug={slug} />;
  // an article whose URL slug was changed after publishing: permanent redirect to the new URL (keeps rankings and inbound links)
  const moved = await getRedirect(slug);
  if (moved) permanentRedirect(`/news/${moved}`);
  // a headline from the live trends feed (country sections, lead stories): shown here, never linked straight to the publisher
  const id = articleIdFromSlug(slug);
  if (id && !(await getApiArticle(id)) && (await getTrendArticle(id))) return <TrendArticleView slug={slug} />;
  return <ApiArticleView slug={slug} />;
}
