import type { Metadata } from "next";
import Link from "next/link";
import { PageChrome } from "@/components/public/PageChrome";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { site } from "@/config/site";
import { fmtDate } from "@/lib/format";
import { getLatestGazettes, primaryFile, type GazetteFile, type GazetteItem } from "@/lib/gazette";
import { listMetadata } from "@/lib/seo";

const crumb = "රාජ්‍ය ගැසට් පත්‍ර";
const muted = { color: "var(--tl-ink-muted)" } as const;
const LANG_LABEL: Record<string, string> = { SINHALA: "සිංහල", TAMIL: "දෙමළ", ENGLISH: "ඉංග්‍රීසි" };
const langLabel = (l: string) => LANG_LABEL[l.toUpperCase()] ?? l;

export const metadata: Metadata = listMetadata({
  title: "රාජ්‍ය ගැසට් පත්‍ර", description: "ශ්‍රී ලංකා රජයේ නවතම ගැසට් පත්‍ර, documents.gov.lk වෙතින්.", path: "/gazette",
});

/** Opens the in-site viewer (/gazette/[id]) with this language pre-selected, not the raw PDF. */
function FileLink({ g, f }: { g: GazetteItem; f: GazetteFile }) {
  return (
    <Link href={`/gazette/${g.id}?lang=${encodeURIComponent(f.language.toLowerCase())}`} className="tl-btn tl-btn-outline" style={{ fontSize: 14, padding: "8px 14px" }}>
      {langLabel(f.language)} ({f.format})
    </Link>
  );
}

/** /gazette: Sri Lanka's official Government Gazette, newest first. Source: documents.gov.lk's own (undocumented) data API — see src/lib/gazette.ts. */
export default async function GazettePage() {
  const gazettes = await getLatestGazettes(20);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", "@id": `${site.url}/gazette`, url: `${site.url}/gazette`, name: crumb, isPartOf: { "@id": `${site.url}/#website` } },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "මුල් පිටුව", item: site.url }, { "@type": "ListItem", position: 2, name: crumb }] },
    ],
  };

  return (
    <PageChrome active="/gazette">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ name: crumb }]} />
      <section style={{ padding: "16px 0 8px", display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 className="tl-statement" style={{ fontSize: 48 }}>රාජ්‍ය <span className="tl-em">ගැසට් පත්‍ර</span></h1>
        <p style={{ margin: 0, maxWidth: 720, font: "400 18px/1.5 var(--tl-font-sans)", ...muted }}>
          ශ්‍රී ලංකා රජයේ නිල ගැසට් පත්‍ර, නවතම දින සඳහා. සම්පූර්ණ ලේඛනය බාගත කිරීමට භාෂාව තෝරන්න.
        </p>
      </section>

      {gazettes.length ? (
        <ol className="tl-stack" style={{ gap: 20, listStyle: "none", padding: 0, margin: "24px 0" }}>
          {gazettes.map((g) => {
            const lead = primaryFile(g);
            const others = g.files.filter((f) => f !== lead);
            return (
              <li key={g.id} style={{ border: "1px solid var(--tl-rule-soft)", borderRadius: "var(--tl-radius-md)", padding: 20, display: "flex", flexWrap: "wrap", gap: 16, justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <Link href={`/gazette/${g.id}`} style={{ textDecoration: "none" }}>
                    <p style={{ margin: 0, font: "600 20px/1.4 var(--tl-font-display)", color: "var(--tl-ink)" }}>{g.number ? `අංක ${g.number}` : fmtDate(g.date)}</p>
                  </Link>
                  <p style={{ margin: "4px 0 0", font: "400 15px/1.4 var(--tl-font-sans)", ...muted }}>ප්‍රකාශයට පත් කළ දිනය: {fmtDate(g.date)}</p>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <FileLink g={g} f={lead} />
                  {others.map((f) => <FileLink key={f.url} g={g} f={f} />)}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <div style={{ margin: "32px 0", padding: 24, border: "1px solid var(--tl-rule-soft)", borderRadius: "var(--tl-radius-md)", display: "flex", flexDirection: "column", gap: 12 }}>
          <p style={{ margin: 0, font: "400 16px/1.5 var(--tl-font-sans)", ...muted }}>
            ගැසට් පත්‍ර දත්ත මේ මොහොතේ ලබාගත නොහැක. සේවාව ප්‍රතිචාර දැක්වූ වහාම මෙම පිටුව පිරෙනු ඇත.
          </p>
          <a href="https://documents.gov.lk/web/gazettes" target="_blank" rel="noopener noreferrer" className="tl-btn tl-btn-outline" style={{ alignSelf: "flex-start" }}>
            documents.gov.lk හි ගැසට් පත්‍ර බලන්න ↗
          </a>
        </div>
      )}

      <p style={{ margin: "24px 0 0", font: "400 14px/1.5 var(--tl-font-sans)", ...muted }}>
        මූලාශ්‍රය: <a href="https://documents.gov.lk/web/gazettes" target="_blank" rel="noopener noreferrer">documents.gov.lk</a>. සම්පූර්ණ ලේඛන එම වෙබ් අඩවියට අයත් වේ.
      </p>
    </PageChrome>
  );
}
