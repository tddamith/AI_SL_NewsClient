"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";

/** Google Tag Manager on public pages only: third-party tags must never run beside the admin password and data. */
export function Analytics({ snippet }: { snippet: string }) {
  const path = usePathname();
  if (path.startsWith("/admin") || path.startsWith("/dashboard")) return null;
  return <Script id="gtm" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: snippet }} />;
}
