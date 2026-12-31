/** Sidebar of the admin shell (design boards "Admin · …"). Only pages that exist are listed. */
export const admin = {
  label: "Admin", navLabel: "Admin", viewSite: "View site",
  sample: "Sample data: every figure here is invented. You can try the buttons, but nothing is saved, sent or posted until the API is connected.",
  nav: [
    { href: "/dashboard", label: "Trends" }, { href: "/dashboard/news", label: "News & research" }, { href: "/dashboard/keywords", label: "Keyword research" },
    { href: "/dashboard/seo", label: "Articles" }, { href: "/dashboard/search-console", label: "Search performance" }, { href: "/dashboard/marketing", label: "Marketing" }, { href: "/dashboard/distribution", label: "Social distribution" },
    { href: "/dashboard/gazette", label: "Gazette upload" }, { href: "/dashboard/jobs", label: "Jobs upload" },
  ],
} as const;
