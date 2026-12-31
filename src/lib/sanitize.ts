import sanitizeHtml from "sanitize-html";

/**
 * Article HTML comes from our publishing API, which already sanitises it. This is a second, independent allow-list applied at render time,
 * so a compromised or misconfigured feed (NEWS_API_URL) still cannot inject script, styles, iframes or event handlers.
 */
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "h2", "h3", "ul", "ol", "li", "strong", "em", "a", "blockquote", "br"],
  allowedAttributes: { a: ["href", "rel"] },
  allowedSchemes: ["http", "https"],
  allowProtocolRelative: false,
  transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer nofollow" }) },
};

export const cleanHtml = (html: string): string => sanitizeHtml(html, OPTIONS);
