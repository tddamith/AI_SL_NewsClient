import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Trend photos come from gstatic; Sinhala publisher photos (src/lib/sinhala-rss.ts) from the hosts named here — each
  // actually seen in that publisher's feed, not guessed; featured images of published articles come from the hosts
  // listed in IMAGE_HOSTS (comma separated, https only).
  images: { remotePatterns: [
    { protocol: "https", hostname: "**.gstatic.com" },
    { protocol: "https", hostname: "i.ytimg.com" },
    { protocol: "https", hostname: "ichef.bbci.co.uk" },
    { protocol: "https", hostname: "bmkltsly13vb.compat.objectstorage.ap-mumbai-1.oraclecloud.com" },
    { protocol: "https", hostname: "**.dinamina.lk" },
    { protocol: "https", hostname: "**.silumina.lk" },
    ...(process.env.IMAGE_HOSTS ?? "").split(",").map((h) => h.trim()).filter(Boolean).map((hostname) => ({ protocol: "https" as const, hostname })),
  ] },
  partialPrefetching: true,
  // Default is 1mb; gazette PDFs uploaded from /dashboard/gazette (src/app/dashboard/gazette/actions.ts) are bigger.
  experimental: { serverActions: { bodySizeLimit: "20mb" } },
  // Old story URLs (/science/northern-lights …) → the one article route.
  async redirects() {
    return [{ source: "/:section(world|science|money|weather|sport)/:slug", destination: "/news/:slug", permanent: true }];
  },
  // Filtered and paged views keep their public query URLs but render from their own static routes,
  // so the default page never waits on the query string and its content is plain HTML.
  async rewrites() {
    const q = (key: string) => ({ type: "query" as const, key, value: `(?<${key}>[a-z0-9]+)` });
    return {
      beforeFiles: [
        { source: "/news", has: [q("page")], destination: "/news/page/:page" },
        { source: "/category/:slug", has: [q("page")], destination: "/category/:slug/page/:page" },
        { source: "/country/:country", has: [q("page")], destination: "/country/:country/page/:page" },
        { source: "/sport", has: [q("sport"), q("day")], destination: "/sport/view/:sport/:day" },
        { source: "/sport", has: [q("sport")], destination: "/sport/view/:sport/today" },
        { source: "/sport", has: [q("day")], destination: "/sport/view/all/:day" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

/** In production the articles address follows TRENDS_BACKEND_URL unless it is set on its own. */
export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD || phase === PHASE_PRODUCTION_SERVER) {
    if (process.env.TRENDS_BACKEND_URL) process.env.NEWS_API_URL ||= `${process.env.TRENDS_BACKEND_URL.replace(/\/$/, "")}/api/public/v1/editorial`;
    // Share links, canonical URLs and JSON-LD all derive from this — the placeholder default must never ship.
    const url = process.env.NEXT_PUBLIC_SITE_URL;
    if (!url || url.includes("your-domain.example")) {
      throw new Error("NEXT_PUBLIC_SITE_URL is unset (or still the placeholder your-domain.example). Set it to the real production domain before building.");
    }
  }
  return nextConfig;
}
