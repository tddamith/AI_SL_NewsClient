import { DAYS, SPORTS } from "@/content/sport";
import { SportView, sportMetadata } from "../../../view";

/** Served at /sport?sport=…&day=… (rewrites in next.config.ts). */
export const metadata = sportMetadata;

export function generateStaticParams() {
  return ["all", ...SPORTS.map((s) => s.key)].flatMap((sport) => DAYS.map((d) => ({ sport, day: d.key })));
}

export default async function Page({ params }: { params: Promise<{ sport: string; day: string }> }) {
  return <SportView {...await params} />;
}
