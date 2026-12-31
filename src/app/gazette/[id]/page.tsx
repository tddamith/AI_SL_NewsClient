import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageChrome } from "@/components/public/PageChrome";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { site } from "@/config/site";
import { fmtDate } from "@/lib/format";
import { getGazette, primaryFile, type GazetteFile, type GazetteItem } from "@/lib/gazette";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ lang?: string }> };

/** No generateStaticParams here (gazette ids aren't known at build time): render on demand rather than require static prerendering. */
export const instant = false;

const muted = { color: "var(--tl-ink-muted)" } as const;
const LANG_LABEL: Record<string, string> = { SINHALA: "සිංහල", TAMIL: "දෙමළ", ENGLISH: "ඉංග්‍රීසි" };
const langLabel = (l: string) => LANG_LABEL[l.toUpperCase()] ?? l;
const title = (g: GazetteItem) => (g.number ? `ගැසට් පත්‍රය අංක ${g.number}` : `ගැසට් පත්‍රය — ${fmtDate(g.date)}`);

async function load(id: string) {
  const g = await getGazette(id);
  return g;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = await load((await params).id);
  if (!g) return {};
  return { title: title(g), description: `${title(g)}, ${fmtDate(g.date)} දින ප්‍රකාශයට පත් කරන ලදී.`, alternates: { canonical: `/gazette/${g.id}` } };
}

/** /gazette/[id]: one gazette, viewable in-page (embedded PDF, language switch via ?lang=) and linkable to the original on documents.gov.lk. */
export default async function GazettePage({ params, searchParams }: Props) {
  const [g, sp] = await Promise.all([load((await params).id), searchParams]);
  if (!g) notFound();

  const selected = (sp.lang && g.files.find((f) => f.language.toLowerCase() === sp.lang!.toLowerCase())) || primaryFile(g);
  const crumb = title(g);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "GovernmentService", name: crumb, datePublished: g.date, provider: { "@type": "GovernmentOrganization", name: "ශ්‍රී ලංකා රජය" } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "මුල් පිටුව", item: site.url },
        { "@type": "ListItem", position: 2, name: "රාජ්‍ය ගැසට් පත්‍ර", item: `${site.url}/gazette` },
        { "@type": "ListItem", position: 3, name: crumb },
      ] },
    ],
  };

  return (
    <PageChrome active="/gazette">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ name: "රාජ්‍ය ගැසට් පත්‍ර", path: "/gazette" }, { name: crumb }]} />

      <section style={{ padding: "16px 0 8px", display: "flex", flexDirection: "column", gap: 8 }}>
        <h1 className="tl-statement" style={{ fontSize: 36 }}>{crumb}</h1>
        <p style={{ margin: 0, font: "400 16px/1.5 var(--tl-font-sans)", ...muted }}>ප්‍රකාශයට පත් කළ දිනය: {fmtDate(g.date)}</p>
      </section>

      {g.files.length > 1 ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "16px 0" }}>
          {g.files.map((f) => (
            <Link key={f.url} href={`/gazette/${g.id}?lang=${encodeURIComponent(f.language.toLowerCase())}`}
              className="tl-btn" aria-current={f === selected ? "true" : undefined}
              style={f === selected ? { background: "var(--tl-ink)", color: "var(--tl-paper)" } : { border: "1px solid var(--tl-rule-soft)" }}>
              {langLabel(f.language)}
            </Link>
          ))}
        </div>
      ) : null}

      <div style={{ border: "1px solid var(--tl-rule-soft)", borderRadius: "var(--tl-radius-md)", overflow: "hidden", margin: "8px 0 24px" }}>
        {selected.format === "PDF" ? (
          <iframe src={selected.url} title={crumb} style={{ width: "100%", height: "85vh", border: "none", display: "block" }} />
        ) : (
          <p style={{ margin: 0, padding: 24, font: "400 15px/1.5 var(--tl-font-sans)", ...muted }}>මෙම ලේඛනය පිටුව තුළ පෙන්විය නොහැක ({selected.format}).</p>
        )}
      </div>

      <FileBar selected={selected} />

      <p style={{ margin: "24px 0 0", font: "400 14px/1.5 var(--tl-font-sans)", ...muted }}>
        මූලාශ්‍රය: <a href="https://documents.gov.lk/web/gazettes" target="_blank" rel="noopener noreferrer">documents.gov.lk</a>. සම්පූර්ණ ලේඛනය එම වෙබ් අඩවියට අයත් වේ.
      </p>
    </PageChrome>
  );
}

function FileBar({ selected }: { selected: GazetteFile }) {
  return (
    <p style={{ margin: 0, font: "400 14px/1.5 var(--tl-font-sans)" }}>
      පිටුව තුළ පෙන්වීම ලැබෙන්නේ නැද්ද? <a href={selected.url} target="_blank" rel="noopener noreferrer">{langLabel(selected.language)} PDF එක සෘජුව විවෘත කරන්න</a>.
    </p>
  );
}
