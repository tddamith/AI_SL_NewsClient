import type { Metadata, Viewport } from "next";
import { Kodchasan, Michroma, Noto_Sans_Sinhala, Yaldevi } from "next/font/google";
import { Suspense } from "react";
import { AdScript } from "@/components/public/AdScript";
import { Analytics } from "@/components/trendline/Analytics";
import { SAMPLE, site } from "@/config/site";
import { RSS_TYPES } from "@/lib/seo";
import "./globals.css";

/** The Figma fonts: Yaldevi headlines, Noto Sans Sinhala text, Kodchasan dates and labels, Michroma rank numbers. */
const yaldevi = Yaldevi({ variable: "--font-yaldevi", subsets: ["sinhala", "latin"], display: "swap" });
const noto = Noto_Sans_Sinhala({ variable: "--font-noto", subsets: ["sinhala", "latin"], display: "swap" });
const kodchasan = Kodchasan({ variable: "--font-kodchasan", weight: ["500", "700"], subsets: ["latin"], display: "swap", preload: false });
const michroma = Michroma({ variable: "--font-michroma", weight: "400", subsets: ["latin"], display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  alternates: { types: RSS_TYPES },
  openGraph: { type: "website", siteName: site.name, locale: site.locale, title: `${site.name}: ${site.tagline}`, description: site.description },
  twitter: { card: "summary_large_image", title: `${site.name}: ${site.tagline}`, description: site.description },
  robots: SAMPLE ? { index: false, follow: true } : { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
};

const THEME_INIT = `try{var t=localStorage.getItem("wt-theme");if(t==="dark"||t==="light")document.documentElement.classList.add(t)}catch(e){}`;

// Standard Google Tag Manager loader: the "gtm.js" event is what fires page view triggers.
const GTM_INIT = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f)})(window,document,'script','dataLayer','${site.gtmId}');`;

export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="si" suppressHydrationWarning className={`${yaldevi.variable} ${noto.variable} ${kodchasan.variable} ${michroma.variable}`}>
      <body suppressHydrationWarning>
        {/* Apply the saved theme before first paint (no flash). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
        {children}
        <Suspense fallback={null}><AdScript /></Suspense>
        {process.env.NODE_ENV === "production" && site.gtmId ? <Suspense fallback={null}><Analytics snippet={GTM_INIT} /></Suspense> : null}
      </body>
    </html>
  );
}
