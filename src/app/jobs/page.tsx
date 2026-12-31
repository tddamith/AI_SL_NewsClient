import type { Metadata } from "next";
import Link from "next/link";
import { PageChrome } from "@/components/public/PageChrome";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { site } from "@/config/site";
import { fmtDate } from "@/lib/format";
import { applicationFile, getLatestJobs } from "@/lib/jobs";
import { listMetadata } from "@/lib/seo";

const crumb = "රජයේ රැකියා අවස්ථා";
const muted = { color: "var(--tl-ink-muted)" } as const;

export const metadata: Metadata = listMetadata({
  title: "රජයේ රැකියා අවස්ථා", description: "ශ්‍රී ලංකා රජයේ දෙපාර්තමේන්තු විසින් නිකුත් කරන ලද නවතම රැකියා පුරප්පාඩු සහ අයදුම් පත්‍ර.", path: "/jobs",
});

/** /jobs: admin-published government job vacancies (src/lib/jobs.ts), newest closing date first. */
export default async function JobsPage() {
  const jobs = await getLatestJobs(50);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", "@id": `${site.url}/jobs`, url: `${site.url}/jobs`, name: crumb, isPartOf: { "@id": `${site.url}/#website` } },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "මුල් පිටුව", item: site.url }, { "@type": "ListItem", position: 2, name: crumb }] },
    ],
  };

  return (
    <PageChrome active="/jobs">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ name: crumb }]} />
      <section style={{ padding: "16px 0 8px", display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 className="tl-statement" style={{ fontSize: 48 }}>රජයේ <span className="tl-em">රැකියා අවස්ථා</span></h1>
        <p style={{ margin: 0, maxWidth: 720, font: "400 18px/1.5 var(--tl-font-sans)", ...muted }}>
          රජයේ දෙපාර්තමේන්තු විසින් නිකුත් කරන ලද රැකියා පුරප්පාඩු. විස්තර බැලීමට හෝ අයදුම් පත්‍රය බාගත කිරීමට තෝරන්න.
        </p>
      </section>

      {jobs.length ? (
        <ol className="tl-stack" style={{ gap: 20, listStyle: "none", padding: 0, margin: "24px 0" }}>
          {jobs.map((j) => {
            const application = applicationFile(j);
            return (
              <li key={j.id} style={{ border: "1px solid var(--tl-rule-soft)", borderRadius: "var(--tl-radius-md)", padding: 20, display: "flex", flexWrap: "wrap", gap: 16, justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <Link href={`/jobs/${j.id}`} style={{ textDecoration: "none" }}>
                    <p style={{ margin: 0, font: "600 20px/1.4 var(--tl-font-display)", color: "var(--tl-ink)" }}>{j.title}</p>
                  </Link>
                  <p style={{ margin: "4px 0 0", font: "400 15px/1.4 var(--tl-font-sans)", ...muted }}>{j.department}</p>
                  <p style={{ margin: "4px 0 0", font: "400 14px/1.4 var(--tl-font-sans)", ...muted }}>අයදුම් කළ යුතු අවසන් දිනය: {fmtDate(j.closingDate)}</p>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <Link href={`/jobs/${j.id}`} className="tl-btn tl-btn-outline" style={{ fontSize: 14, padding: "8px 14px" }}>විස්තර බලන්න</Link>
                  {application ? (
                    <a href={application.url} target="_blank" rel="noopener noreferrer" className="tl-btn tl-btn-solid" style={{ fontSize: 14, padding: "8px 14px" }}>
                      අයදුම් පත්‍රය බාගත කරන්න
                    </a>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <div style={{ margin: "32px 0", padding: 24, border: "1px solid var(--tl-rule-soft)", borderRadius: "var(--tl-radius-md)", display: "flex", flexDirection: "column", gap: 12 }}>
          <p style={{ margin: 0, font: "400 16px/1.5 var(--tl-font-sans)", ...muted }}>
            මේ මොහොතේ ප්‍රකාශයට පත් කළ රැකියා පුරප්පාඩු නොමැත. රජයේ රැකියා දැන්වීම් බොහෝ විට රාජ්‍ය ගැසට් පත්‍රයේ පළ වේ.
          </p>
          <Link href="/gazette" className="tl-btn tl-btn-outline" style={{ alignSelf: "flex-start" }}>
            රාජ්‍ය ගැසට් පත්‍ර බලන්න →
          </Link>
        </div>
      )}
    </PageChrome>
  );
}
