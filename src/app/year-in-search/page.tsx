import { permanentRedirect } from "next/navigation";

/** The Year in Search page moved to /2026 (Rewind). */
export default function YearInSearchRedirect() {
  permanentRedirect("/2026");
}
