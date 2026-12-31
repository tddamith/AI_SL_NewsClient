import type { Metadata } from "next";
import { parsePage } from "@/lib/seo";
import { CategoryView, categoryMetadata } from "../../view";

/** Served at /category/x?page=n (rewrite in next.config.ts). */
type Props = { params: Promise<{ slug: string; n: string }> };

export const generateStaticParams = () => [{ slug: "world", n: "2" }];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  return categoryMetadata(p.slug, parsePage(p.n));
}

export default async function Page({ params }: Props) {
  const p = await params;
  return <CategoryView slug={p.slug} page={parsePage(p.n)} />;
}
