import Link from "next/link";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { site } from "@/config/site";
import type { TrustPageData } from "@/content/trust";
import { abs, breadcrumbLd } from "@/lib/seo";

/** Static information page (How it works, About, Editorial policy, Corrections, Privacy, Terms, Data deletion, Contact): breadcrumb, one h1, sections, and JSON-LD. */
export function TrustPage({ page }: { page: TrustPageData }) {
  const ld = { "@context": "https://schema.org", "@graph": [{ "@type": page.slug === "about" ? "AboutPage" : page.slug === "contact" ? "ContactPage" : "WebPage", "@id": `${abs(`/${page.slug}`)}#page`, url: abs(`/${page.slug}`), name: page.title, description: page.description, isPartOf: { "@id": `${site.url}/#website` } }, breadcrumbLd([{ name: "මුල් පිටුව", path: "/" }, { name: page.title }])] };
  const mail = site.contactEmail;
  return (
    <>
      <JsonLd data={ld} />
      <Breadcrumbs items={[{ name: page.title }]} />
      <article style={{ maxWidth: 720, padding: "16px 0 0", display: "flex", flexDirection: "column", gap: 28 }}>
        <header style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h1 className="tl-statement" style={{ fontSize: 56 }}>{page.title}</h1>
          <p style={{ margin: 0, font: "400 20px/1.5 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>{page.lede}</p>
        </header>
        {page.sections.map((s) => (
          <section key={s.h} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <h2 className="tl-section-title" style={{ fontSize: 28 }}>{s.h}</h2>
            {s.p.map((t) => <p key={t} style={{ margin: 0, font: "400 17px/1.65 var(--tl-font-sans)" }}>{t}</p>)}
            {s.links ? <p style={{ margin: 0, font: "500 15px/1.8 var(--tl-font-sans)" }}>{s.links.map((l, i) => <span key={l.href}>{i ? " · " : ""}<Link href={l.href}>{l.label}</Link></span>)}</p> : null}
          </section>
        ))}
        {page.slug === "contact" || page.slug === "corrections" || page.slug === "data-deletion" ? (
          <p style={{ margin: 0, font: "500 17px/1.5 var(--tl-font-sans)" }}>
            {mail ? <>ඊමේල්: <a href={`mailto:${mail}`}>{mail}</a></> : "අපගේ ලිපිනය තවම සකසමින් පවතින අතර එය මෙහි පළ වනු ඇත."}
          </p>
        ) : null}
        {page.slug !== "editorial-policy" ? <p style={{ margin: 0, font: "400 15px/1.5 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>මේවාත් බලන්න: <Link href="/editorial-policy">කතුවැකි ප්‍රතිපත්තිය</Link> · <Link href="/corrections">නිවැරදි කිරීම්</Link> · <Link href="/about">අප ගැන</Link></p> : null}
      </article>
    </>
  );
}
