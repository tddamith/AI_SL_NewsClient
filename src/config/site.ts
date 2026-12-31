/** Single source of truth for brand + SEO identity. Change the name, address and logo here and in public/img/logo.png. */
const url = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const name = "නවයුගයක පැතුමන්";

export const site = {
  name,
  domain: new URL(url).host,
  url,
  tagline: "හැමෝම සොයන දේ, ඒ ඇයි කියලා",
  description: "ශ්‍රී ලංකාව සහ ලෝකය මේ මොහොතේ සොයන දේවල්, ඒවාට හේතු සහ මූලාශ්‍ර සමඟ සරල සිංහලෙන්.",
  /** Google Tag Manager container (GTM-…), loaded in production only. Empty = no measurement script. */
  gtmId: process.env.NEXT_PUBLIC_GTM_ID ?? "",
  locale: "si_LK",
  lang: "si-LK",
  timeZone: "Asia/Colombo",
  editionLabel: "ශ්‍රී ලංකා සංස්කරණය",
  /** Public contact address for corrections and press. Set NEXT_PUBLIC_CONTACT_EMAIL; pages show a notice until it is set. */
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
  footerNote: `© 2026 ${name}. සියලු හිමිකම් ඇවිරිණි.`,
  nav: [
    { label: "මුල් පිටුව", href: "/" }, { label: "ප්‍රවණතා", href: "/trending" }, { label: "ක්‍රීඩා", href: "/sport" }, { label: "මුදල්", href: "/money" },
    { label: "තාක්ෂණය", href: "/tech" }, { label: "විනෝදාස්වාදය", href: "/entertainment" }, { label: "කාලගුණය", href: "/weather" }, { label: "විද්‍යාව", href: "/science" },
    { label: "රාජ්‍ය ගැසට් පත්‍ර", href: "/gazette" }, { label: "රජයේ රැකියා", href: "/jobs" },
  ],
  footer: [
    { label: "භාවිත කරන ආකාරය", href: "/how-it-works" }, { label: "අප ගැන", href: "/about" }, { label: "කතුවැකි ප්‍රතිපත්තිය", href: "/editorial-policy" }, { label: "නිවැරදි කිරීම්", href: "/corrections" },
    { label: "RSS සංග්‍රහය", href: "/feed.xml" }, { label: "පෞද්ගලිකත්වය", href: "/privacy" }, { label: "කොන්දේසි", href: "/terms" }, { label: "දත්ත මකා දැමීම", href: "/data-deletion" }, { label: "අප අමතන්න", href: "/contact" },
  ],
};

/**
 * Pages show the sample stories in lib/sample.ts, with a notice, and nothing is indexed. Setting an API address ends this,
 * and so does LIVE_TRENDS=1: real Google Trends searches and headlines with no API (your own articles still need one).
 */
export const SAMPLE = !(process.env.PUBLIC_API_URL || process.env.TRENDS_BACKEND_URL || process.env.LIVE_TRENDS === "1");
