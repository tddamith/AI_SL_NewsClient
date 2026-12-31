"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";

/**
 * Third-party advertising script, loaded once per visit on public pages only (same rule as Analytics: nothing third-party beside
 * the admin password or data). Google AdSense when NEXT_PUBLIC_ADSENSE_CLIENT is set (ca-pub-XXXXXXXXXXXXXXXX) — Auto ads, so
 * Google's own script finds and places ad units on the page; no AdSlot wiring needed. Falls back to the generic
 * NEXT_PUBLIC_AD_SCRIPT_URL for another network when that isn't set. OFF unless one of those is set at build time, and only in
 * production; change the env var and rebuild to turn it off/on. `data-cfasync="false"` keeps Cloudflare Rocket Loader from
 * rewriting or delaying it; AdSense's script additionally needs `crossOrigin="anonymous"` (its own documented snippet).
 * Next's <Script id> is de-duplicated across navigation, so the script is added once. It cannot be unloaded after a visitor
 * navigates into a private page, but it never loads there first.
 */
const CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";
const ADSENSE = /^ca-pub-\d+$/.test(CLIENT);
const GENERIC = process.env.NEXT_PUBLIC_AD_SCRIPT_URL ?? "";
const SRC = ADSENSE ? `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}` : GENERIC;
const ENABLED = process.env.NODE_ENV === "production" && (ADSENSE || /^https:\/\/[a-z0-9.-]+\/[\w./-]+$/i.test(GENERIC));
const PRIVATE = /^\/(admin|dashboard|dev|api)(\/|$)/;

export function AdScript() {
  const path = usePathname();
  if (!ENABLED || PRIVATE.test(path)) return null;
  return <Script id="ad-script" src={SRC} strategy="afterInteractive" data-cfasync="false" crossOrigin={ADSENSE ? "anonymous" : undefined} />;
}
