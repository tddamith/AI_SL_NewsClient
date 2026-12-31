import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/trendline/AdminShell";
import { MarketingHeader } from "@/components/trendline/MarketingHeader";
import { SocialSearch } from "@/components/trendline/SocialSearch";
import { marketing as m } from "@/content/marketing";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { getArticles } from "@/lib/public-api";

const t = m.social;
export const metadata: Metadata = { title: t.metaTitle, robots: { index: false, follow: false } };

export default async function Page() {
  // Internal: hidden in production unless ENABLE_DASHBOARD is set (docs/dashboard.md).
  if (!dashboardEnabled()) notFound();
  const articles = await getArticles({ page_size: 30 });
  return (
    <AdminShell current="/dashboard/marketing">
      <MarketingHeader current="/dashboard/marketing/social" kicker={t.kicker} title={t.title} titleEm={t.titleEm} />
      {articles ? null : <p className="tl-dash-error">{m.unreachable}</p>}
      {/* the client component reads ?article= via useSearchParams, which must sit inside Suspense */}
      <Suspense fallback={<p className="tl-dash-muted">{m.loading}</p>}><SocialSearch articles={articles?.items ?? []} /></Suspense>
    </AdminShell>
  );
}
