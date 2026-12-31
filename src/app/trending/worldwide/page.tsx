import type { Metadata } from "next";
import { publicCopy } from "@/content/public";
import { listMetadata } from "@/lib/seo";
import { WORLD_PATH, WorldwideView } from "./view";

const t = publicCopy.trendingWorld;

export const metadata: Metadata = listMetadata({ title: t.title, description: t.description, path: WORLD_PATH });

export default function TrendingWorldwidePage() {
  return <WorldwideView />;
}
