import { plain } from "@/lib/si";

/** Pure helpers (safe in server and client code). A trending search has its page at /trending/worldwide/{slug}. */
export const topicSlug = (term: string) => plain(term).replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");

export const topicHref = (term: string) => `/trending/worldwide/${topicSlug(term)}`;
