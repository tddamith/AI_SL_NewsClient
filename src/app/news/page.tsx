import type { Metadata } from "next";
import { NewsView, newsMetadata } from "./view";

export const generateMetadata = (): Promise<Metadata> => newsMetadata(1);

export default function Page() {
  return <NewsView page={1} />;
}
