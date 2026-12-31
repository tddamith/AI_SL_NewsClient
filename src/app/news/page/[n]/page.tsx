import type { Metadata } from "next";
import { parsePage } from "@/lib/seo";
import { NewsView, newsMetadata } from "../../view";

/** Served at /news?page=n (rewrite in next.config.ts). */
type Props = { params: Promise<{ n: string }> };

export const generateStaticParams = () => [{ n: "2" }];
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => newsMetadata(parsePage((await params).n));

export default async function Page({ params }: Props) {
  return <NewsView page={parsePage((await params).n)} />;
}
