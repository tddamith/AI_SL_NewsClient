import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageChrome } from "@/components/public/PageChrome";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { site } from "@/config/site";
import { fmtDate } from "@/lib/format";
import { applicationFile, getJob, noticeFile } from "@/lib/jobs";

type Props = { params: Promise<{ id: string }> };

/** No generateStaticParams here (job ids aren't known at build time): render on demand rather than require static prerendering. */
export const instant = false;

const muted = { color: "var(--tl-ink-muted)" } as const;

async function load(id: string) {
  return getJob(id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const j = await load((await params).id);
  if (!j) return {};
  return { title: j.title, description: `${j.title} — ${j.department}. අයදුම් කළ යුතු අවසන් දිනය: ${fmtDate(j.closingDate)}.`, alternates: { canonical: `/jobs/${j.id}` } };
}

/** /jobs/[id]: one government job vacancy — the notice viewable in-page, and a direct download for its application form. */
export default async function JobPage({ params }: Props) {
  const j = await load((await params).id);
  if (!j) notFound();

  const notice = noticeFile(j);
  const application = applicationFile(j);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "JobPosting", title: j.title, datePosted: j.publishedDate, validThrough: j.closingDate,
        hiringOrganization: { "@type": "GovernmentOrganization", name: j.department },
        jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressCountry: "LK" } },
      },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "මුල් පිටුව", item: site.url },
        { "@type": "ListItem", position: 2, name: "රජයේ රැකියා අවස්ථා", item: `${site.url}/jobs` },
        { "@type": "ListItem", position: 3, name: j.title },
      ] },
    ],
  };

  return (
    <PageChrome active="/jobs">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ name: "රජයේ රැකියා අවස්ථා", path: "/jobs" }, { name: j.title }]} />

      <section style={{ padding: "16px 0 8px", display: "flex", flexDirection: "column", gap: 8 }}>
        <h1 className="tl-statement" style={{ fontSize: 36 }}>{j.title}</h1>
        <p style={{ margin: 0, font: "600 16px/1.5 var(--tl-font-sans)" }}>{j.department}</p>
        <p style={{ margin: 0, font: "400 15px/1.5 var(--tl-font-sans)", ...muted }}>
          ප්‍රකාශයට පත් කළ දිනය: {fmtDate(j.publishedDate)} · අයදුම් කළ යුතු අවසන් දිනය: {fmtDate(j.closingDate)}
        </p>
      </section>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "16px 0" }}>
        {application ? (
          <a href={application.url} target="_blank" rel="noopener noreferrer" className="tl-btn tl-btn-solid">අයදුම් පත්‍රය බාගත කරන්න ({application.format})</a>
        ) : null}
        {notice ? (
          <a href={notice.url} target="_blank" rel="noopener noreferrer" className="tl-btn tl-btn-outline">දැන්වීම PDF එක විවෘත කරන්න</a>
        ) : null}
      </div>

      {notice ? (
        <div style={{ border: "1px solid var(--tl-rule-soft)", borderRadius: "var(--tl-radius-md)", overflow: "hidden", margin: "8px 0 24px" }}>
          {notice.format === "PDF" ? (
            <iframe src={notice.url} title={j.title} style={{ width: "100%", height: "85vh", border: "none", display: "block" }} />
          ) : (
            <p style={{ margin: 0, padding: 24, font: "400 15px/1.5 var(--tl-font-sans)", ...muted }}>මෙම ලේඛනය පිටුව තුළ පෙන්විය නොහැක ({notice.format}).</p>
          )}
        </div>
      ) : (
        <p style={{ margin: "0 0 24px", font: "400 15px/1.5 var(--tl-font-sans)", ...muted }}>මෙම පුරප්පාඩුව සඳහා වෙනම දැන්වීම් ලේඛනයක් දක්වා නැත.</p>
      )}

      <Link href="/jobs" style={{ font: "600 14px/1.4 var(--tl-font-sans)" }}>← සියලු රැකියා අවස්ථා</Link>
    </PageChrome>
  );
}
