import type { Metadata } from "next";
import { PageChrome } from "@/components/public/PageChrome";
import { TrustPage } from "@/components/public/TrustPage";
import { trustPages } from "@/content/trust";
import { listMetadata } from "@/lib/seo";

const page = trustPages["data-deletion"];

export const metadata: Metadata = listMetadata({ title: page.metaTitle, description: page.description, path: "/data-deletion" });

export default function Page() {
  return <PageChrome><TrustPage page={page} /></PageChrome>;
}
