import type { Metadata } from "next";
import { CATEGORIES } from "@/content/public";
import { CategoryView, categoryMetadata } from "./view";

type Props = { params: Promise<{ slug: string }> };

/** The category list is fixed (content/public.ts), so every category page can be prerendered even when the API is unreachable at build time. */
export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => categoryMetadata((await params).slug, 1);

export default async function Page({ params }: Props) {
  return <CategoryView slug={(await params).slug} page={1} />;
}
