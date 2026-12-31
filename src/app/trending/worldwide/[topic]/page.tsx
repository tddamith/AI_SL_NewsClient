import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicCopy } from "@/content/public";
import { topicSlug } from "@/lib/topic-link";
import { getWorldTopic } from "@/lib/world-topic";
import { getWorldTrends } from "@/lib/worldwide-trends";
import { WORLD_PATH, WorldwideView } from "../view";

type Props = { params: Promise<{ topic: string }> };
const t = publicCopy.trendingWorld.topic;

export async function generateStaticParams() {
  const slugs = (await getWorldTrends()).rows.slice(0, 5).map((r) => ({ topic: topicSlug(r.term) }));
  return slugs.length ? slugs : [{ topic: "today" }];
}

async function load(params: Props["params"]) {
  let raw = (await params).topic;
  try { raw = decodeURIComponent(raw); } catch { /* not percent-encoded */ }
  const slug = topicSlug(raw);
  if (!slug) notFound();
  const topic = await getWorldTopic(slug);
  return { slug, topic, term: topic?.term ?? slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") };
}

/** Headlines and links only, so these pages are noindex (like trend headline pages). */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, term } = await load(params);
  return { title: t.title(term), description: t.description(term), alternates: { canonical: `${WORLD_PATH}/${slug}` }, robots: { index: false, follow: true } };
}

export default async function TrendingTopicPage({ params }: Props) {
  return <WorldwideView selected={await load(params)} />;
}
