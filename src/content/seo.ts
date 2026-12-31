/** Copy for the AI SEO editor (/dashboard/seo). JSX only lays it out. */
export const seo = {
  nav: "SEO articles",
  list: {
    metaTitle: "SEO articles", title: "SEO articles", lede: "Turn a completed research report with keyword research into an editable article. Facts come only from the verified research; every number and quotation is checked against it.",
    generate: "Generate an article", report: "Completed research report", none: "No completed research reports yet.", button: "Generate article", running: "Starting…",
    needKeywords: "This report needs keyword research first.", openKeywords: "Run keyword research", articles: "Articles", empty: "No articles yet.", cols: { headline: "Article", status: "Status", quality: "Quality", publication: "On the site", updated: "Updated" },
    open: "Open editor",
  },
  status: { draft: "Draft", pending_review: "Pending review", approved: "Approved", rejected: "Rejected", published: "Published" } as Record<string, string>,
  publication: { unpublished: "Not live", scheduled: "Scheduled", published: "Live" } as Record<string, string>,
  editor: {
    metaTitle: "SEO editor", title: "SEO article editor", back: "All articles", missing: "No article selected.", generating: "Writing the article…", generationFailed: "Generation failed",
    saveDraft: "Save draft", saving: "Saving…", saved: "Saved.", regenerate: "Regenerate", regenerating: "Regenerating…", regenerateConfirm: "Regenerate replaces the text with a new version. The current text is kept in the revision history. Continue?",
    instructions: "Editor preference (optional, style only, never a source of facts)", checkQuality: "Run quality check", checking: "Checking…", submit: "Submit for review", submitted: "Submitted for review.",
    reviewNote: "Approving and publishing use separate API keys (seo:review, seo:publish) that this dashboard does not hold. See docs/seo-editor.md.",
    stale: "Edited since the last quality check. Run it again.", conflict: "Someone else changed this article. Reload to continue.", reload: "Reload",
    unpublishedChanges: "This article is live; your edits are not public until they are approved and published again.",
    fields: {
      headline: "Headline", seoTitle: "SEO title", meta: "Meta description", slug: "URL slug", h1: "H1", intro: "Introduction", sections: "Sections and headings", excerpt: "Excerpt", tags: "Tags (comma separated)",
      category: "Category", slugLive: "This article is live. Changing the slug changes its public URL. Visitors are redirected from the old address, but search engines can take time to follow, so avoid renaming published articles.", intent: "Search intent", primary: "Primary keyword", secondary: "Secondary keywords", faqs: "FAQs", imageBrief: "Image brief", imageAlt: "Alt text", imageDescription: "Description",
      imageCaption: "Caption", featuredImage: "Featured image URL (https, allowed host)", heading: "Heading", level: "Level", body: "Text",
    },
    counters: { chars: "characters", ideal: "ideal", tooLong: "too long" },
    actions: { addSection: "Add section", remove: "Remove", up: "Move up", down: "Move down", addFaq: "Add FAQ", question: "Question", answer: "Answer" },
    toolbar: { bold: "Bold", italic: "Italic", link: "Link", ul: "Bulleted list", ol: "Numbered list", quote: "Quote", paragraph: "Paragraph", linkPrompt: "Link address (https://…)" },
    checklist: "SEO checklist", checklistHint: "Failing items block approval. Warnings are advice.", score: "Score", noQuality: "No quality check yet.",
    sources: "Source references", sourcesHint: "Every fact below was found in these publishers' reporting.", facts: "Facts used", verified: "Verified (2+ publishers)", single: "Single source: attribute in the text",
    conflicts: "Reports differ on", preview: "Preview", previewHint: "Approximately how the article will look to readers.", serp: "Search result preview",
    links: "Internal link suggestions", revisions: "Revisions", restore: "Restore", words: "words", outline: "Outline",
    generationMode: { ai: "Written by AI from the verified facts", rules_no_ai: "Fact sheet only (no AI key configured)" } as Record<string, string>,
  },
  errors: { load: "Could not load data.", start: "Could not start that action." },
} as const;
