/** Pure helpers (safe in server and client code). API articles live at /news/{kebab-title}-{24-hex id}. */
const HEX24 = /([a-f0-9]{24})$/;

export function articleSlug(a: { id: string; title?: string | null }): string {
  const base = (a.title ?? "")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+$/, "");
  return base ? `${base}-${a.id}` : a.id;
}

export const articleHref = (a: { id: string; title?: string | null }) => `/news/${articleSlug(a)}`;

/** The collector's article id is the last 24 hex characters of the slug. */
export const articleIdFromSlug = (slug: string) => slug.match(HEX24)?.[1] ?? null;
