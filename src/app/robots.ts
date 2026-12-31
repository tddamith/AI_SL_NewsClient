import type { MetadataRoute } from "next";
import { SAMPLE, site } from "@/config/site";

/** AI search, assistant and training crawlers we explicitly welcome. */
const AI_AGENTS = [
  "OAI-SearchBot", "ChatGPT-User", "GPTBot",
  "Claude-SearchBot", "Claude-User", "ClaudeBot",
  "PerplexityBot", "Perplexity-User",
  "Google-Extended",
  "Applebot", "Applebot-Extended",
  "Amazonbot",
  "meta-externalagent", "meta-externalfetcher",
  "MistralAI-User",
  "DuckAssistBot",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  if (SAMPLE) return { rules: { userAgent: "*", disallow: "/" } }; // sample stories must not reach search engines
  // A named group replaces "*" for that bot, so both groups carry the same disallow list.
  const access = { allow: "/", disallow: ["/api/", "/dev/", "/dashboard", "/admin", "/search"] };
  return {
    rules: [
      { userAgent: "*", ...access },
      { userAgent: AI_AGENTS, ...access },
    ],
    sitemap: [`${site.url}/sitemap.xml`, `${site.url}/news-sitemap.xml`],
    host: site.url,
  };
}
