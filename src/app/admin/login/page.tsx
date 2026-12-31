import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Logo } from "@/components/trendline/Logo";
import { site } from "@/config/site";
import { login as t } from "@/content/login";
import { accessAllowed, adminSample } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: t.metaTitle, robots: { index: false, follow: false } };

async function SetupNotice() {
  await connection(); // read the server's env, not the build machine's
  if (adminSample() && (await accessAllowed(undefined))) return <p className="tl-login-notice" role="status">{t.sample} <Link href="/dashboard">{t.sampleOpen}</Link></p>;
  return null;
}

export default function Page() {
  if (!dashboardEnabled()) notFound();
  return (
    <div className="tl-login">
      <section className="tl-login-about" aria-label={`${t.aboutLabel} ${site.name}`}>
        <div className="tl-adm-brand"><Logo size={96} href={false} /><small>{t.admin}</small></div>
        <div>
          <h1 className="tl-login-headline">{t.headline} <em>{t.headlineEm}</em></h1>
          <ul className="tl-login-features">{t.features.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
        <p className="tl-dash-muted">{site.footerNote} · <Link href="/privacy">{t.privacy}</Link> · <Link href="/terms">{t.terms}</Link></p>
      </section>
      <main className="tl-login-main">
        <div className="tl-login-box">
          <Suspense fallback={null}><SetupNotice /></Suspense>
          <Suspense fallback={null}><LoginForm /></Suspense>
          <p className="tl-dash-muted">{t.footnote}</p>
        </div>
      </main>
    </div>
  );
}
