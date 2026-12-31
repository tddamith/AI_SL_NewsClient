import type { Metadata } from "next";
import { COUNTRIES } from "@/content/public";
import { CountryView, countryMetadata } from "./view";

type Props = { params: Promise<{ country: string }> };

export function generateStaticParams() {
  return COUNTRIES.map((c) => ({ country: c.code.toLowerCase() }));
}

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => countryMetadata((await params).country, 1);

export default async function Page({ params }: Props) {
  return <CountryView country={(await params).country} page={1} />;
}
