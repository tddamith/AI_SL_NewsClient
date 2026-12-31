import type { Metadata } from "next";
import { PageChrome } from "@/components/public/PageChrome";
import { TrustPage } from "@/components/public/TrustPage";
import { trustPages } from "@/content/trust";
import { listMetadata } from "@/lib/seo";

const page = trustPages["editorial-policy"];

export const metadata: Metadata = listMetadata({ title: page.metaTitle, description: page.description, path: "/editorial-policy" });

export default function Page() {
  return <PageChrome><TrustPage page={page} /></PageChrome>;
}
