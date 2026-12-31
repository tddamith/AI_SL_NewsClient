import type { Metadata } from "next";
import { parsePage } from "@/lib/seo";
import { CountryView, countryMetadata } from "../../view";

/** Served at /country/x?page=n (rewrite in next.config.ts). */
type Props = { params: Promise<{ country: string; n: string }> };

export const generateStaticParams = () => [{ country: "us", n: "2" }];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  return countryMetadata(p.country, parsePage(p.n));
}

export default async function Page({ params }: Props) {
  const p = await params;
  return <CountryView country={p.country} page={parsePage(p.n)} />;
}
