/** Copy and fixed lists for the public news site. JSX only lays it out. */

/** "ශ්‍රී ලංකාව" → "ශ්‍රී ලංකාවේ": country names here end in a bare consonant, so the "in / of" form only adds the vowel sign. */
export const inCountry = (name: string) => `${name}\u0dda`;

/** Every hero headline and share card asks the same question about a search term. */
export const whyTitle = (term: string) => `${term} ගැන හැමෝම සොයන්නේ ඇයි?`;

export const publicCopy = {
  chrome: { updated: "සෑම විනාඩි 30කට වරක් යාවත්කාලීන වේ", edition: "අද ඇයි?", topics: "මේ පැයේ ප්‍රවණතා", sample: "මෙය නියැදි අන්තර්ගතයකි. මෙහි ඇති පුවත්, සෙවුම් සංඛ්‍යා සහ රූප සැබෑ ඒවා නොවේ." },
  hero: { after: "ගැන හැමෝම සොයන්නේ ඇයි?", cta: "වැඩි විස්තර" },
  minRead: (n: number) => `විනාඩි ${n}ක කියවීමක්`,
  /** Section pages: `title` is the browser/search title, `heading` + `em` make the one H1. */
  hubs: {
    tech: { title: "තාක්ෂණ පුවත්: AI, දුරකථන සහ යෙදුම්", heading: "තාක්ෂණ පුවත්,", em: "සරලව", description: "මිනිසුන් සොයන AI, දුරකථන, යෙදුම් සහ අන්තර්ජාල ආරක්ෂාව පිළිබඳ පුවත් සහ ඒවායින් ඔබට ඇති බලපෑම." },
    entertainment: { title: "විනෝදාස්වාද පුවත්: චිත්‍රපට, ටෙලිනාට්‍ය සහ සංගීතය", heading: "විනෝදාස්වාද පුවත්", em: "මේ මොහොතේ", description: "මිනිසුන් සොයන චිත්‍රපට, ටෙලිනාට්‍ය, සංගීතය සහ කලාකරුවන්, ඒ ඇයි කියලා මූලාශ්‍ර සමඟ." },
    weather: { title: "කාලගුණ අනාවැකිය, වායු තත්ත්වය සහ පුවත්", heading: "කාලගුණ අනාවැකිය", em: "සහ පුවත්", description: "ප්‍රධාන නගරවල අද සහ ඉදිරි සතියේ කාලගුණය, වායු තත්ත්වය සහ කාලගුණය ගැන පුවත්." },
    science: { title: "විද්‍යා පුවත් සරලව: අභ්‍යවකාශය සහ පරිසරය", heading: "විද්‍යා පුවත්,", em: "සරලව", description: "මිනිසුන් කුතුහලයෙන් සොයන අභ්‍යවකාශය, දේශගුණය සහ සොබාදහම පිළිබඳ පුවත් සරල සිංහලෙන්." },
  },
  news: { title: "නවතම පුවත් සහ ඒවාට හේතු", heading: "නවතම පුවත්", em: "සහ ඒවාට හේතු", description: "මිනිසුන් සොයන දේවල් පිටුපස ඇති පුවත්, මූලාශ්‍ර සමඟ සරල සිංහලෙන්.", lede: "අනුමත කළ සියලු පුවත්, අලුත්ම ඒවා මුලින්.", ledeLive: "මිනිසුන් මේ මොහොතේ සොයන පුවත්, අලුත්ම ඒවා මුලින්.", empty: "තවම පුවත් නොමැත.", count: (page: number, pages: number, total: number) => `පිටු ${pages}න් ${page} වන පිටුව · පුවත් ${total}` },
  category: {
    title: (name: string) => CATEGORIES.find((c) => c.name === name)?.title ?? `${name} පුවත්`,
    description: (name: string) => `නවතම ${CATEGORIES.find((c) => c.name === name)?.title ?? `${name} පුවත්`}: සිදු වූයේ කුමක්ද, මිනිසුන් ඒ ගැන සොයන්නේ ඇයි, මූලාශ්‍ර සමඟ.`,
    empty: "මෙම අංශයේ තවම පුවත් නොමැත.",
  },
  country: { description: (name: string) => `${inCountry(name)} මිනිසුන් සොයන පුවත් සහ ඒවාට හේතු, සරල සිංහලෙන් සහ මූලාශ්‍ර සමඟ.`, title: (name: string) => `${inCountry(name)} පුවත්`, empty: "මෙම රට සඳහා තවම පුවත් නොමැත.", trendingLink: (name: string) => `${inCountry(name)} ප්‍රවණතා බලන්න` },
  trending: {
    title: "අද ලෝකයේ වැඩිපුරම සොයන දේ", heading: "වැඩිපුරම සොයන දේ", em: "ලොව පුරා", description: "අප නිරීක්ෂණය කරන සෑම රටකම මිනිසුන් මේ මොහොතේ සොයන දේවල්, ආසන්න සෙවුම් ගණන සහ ඒ පිටුපස ඇති පුවත්.",
    lede: "සෑම රටකම මිනිසුන් මේ මොහොතේ සොයන දේ සහ ඒ පිටුපස ඇති පුවත්.", empty: "තවම ප්‍රවණතා නොමැත. ටික වේලාවකින් නැවත බලන්න.",
    updated: (time: string) => `${time}ට යාවත්කාලීන විය`, awaiting: "දත්ත එනතුරු", all: (name: string) => `${inCountry(name)} සියලු ප්‍රවණතා`,
  },
  trendingWorld: {
    title: "ලෝකයේ වැඩිපුරම සොයන දේ එකම ලැයිස්තුවක", heading: "ලොව පුරා", em: "ප්‍රවණතා", crumb: "ලොව පුරා",
    description: "අප නිරීක්ෂණය කරන සෑම රටකම වැඩිපුරම සොයන දේ එකම ලැයිස්තුවක, ඒ පිටුපස ඇති පුවත සමඟ.",
    lede: "අප නිරීක්ෂණය කරන සෑම රටකම වැඩිපුරම සොයන දේ එකම ලැයිස්තුවක, ඒ පිටුපස ඇති පුවත සමඟ.",
    note: "මෙය නිල ලෝක ශ්‍රේණිගත කිරීමක් නොවේ. සෙවුම් ගණන යනු එක් රටක වාර්තා වූ විශාලතම ආසන්න අගයයි.",
    stats: { topics: "මාතෘකා", countries: "රටවල්", updated: "යාවත්කාලීන", utc: "" },
    filterCategory: "අංශය", filterTime: "කාල සීමාව", all: "සියල්ල",
    ranges: [{ key: "4h", label: "පසුගිය පැය 4" }, { key: "24h", label: "පසුගිය පැය 24" }, { key: "7d", label: "පසුගිය දින 7" }],
    listLabel: "ලොව පුරා ප්‍රවණතා, පිළිවෙළින්", columns: { rank: "#", story: "සෙවුම සහ හේතුව", where: "රටවල්", searches: "සෙවුම්" },
    why: "ඇයි?", read: "පුවත කියවන්න", started: (ago: string) => `${ago}කට පෙර ඇරඹිණි`, countryCount: (n: number) => `රටවල් ${n}`,
    empty: (category: string) => `මෙම කාලය තුළ ${category ? `“${category}” අංශයේ ` : ""}ප්‍රවණතා නොමැත. දිගු කාලයක් තෝරා බලන්න.`,
    showing: (from: number, to: number, total: number) => `ප්‍රවණතා ${total}න් ${from}–${to}`,
    multi: ["රටවල් කිහිපයක", "ප්‍රවණතා"] as const,
    byCountry: ["රට", "අනුව"] as const, top: (term: string) => `ඉහළම: ${term}`, trendCount: (n: number) => `ප්‍රවණතා ${n}`, awaiting: "දත්ත එනතුරු", everyCountry: "සියලු රටවල් බලන්න",
    subscribe: { title: "දිනපතා සාරාංශය", text: "වැඩිපුරම සොයන පුවත්, සතියේ දිනවල සෑම උදෑසනකම ඔබේ ඊමේල් වෙත.", cta: "ලියාපදිංචි වන්න" },
    related: ["ආශ්‍රිත", "සෙවුම්"] as const,
    link: "ලොව පුරා ලැයිස්තුව බලන්න",
    topic: {
      title: whyTitle,
      description: (term: string) => `මිනිසුන් “${term}” ගැන සොයන රටවල් සහ ඒ පිටුපස ඇති පුවත්.`,
      before: "", after: "ගැන හැමෝම සොයන්නේ ඇයි?",
      lede: (term: string, n: number) => `රටවල් ${n}ක මිනිසුන් “${term}” ගැන සොයමින් සිටිති. ඒ පිටුපස ඇති පුවත් මෙන්න.`,
      empty: (term: string) => `“${term}” ගැන තවම පුවත් නොමැත.`, search: "වෙබ් අඩවියේ සොයන්න",
      where: "සොයන රටවල්", searches: "සෙවුම්", stories: "ඒ පිටුපස ඇති පුවත්",
    },
  },
  trendingCountry: { title: (name: string) => `${inCountry(name)} වැඩිපුරම සොයන දේ`, description: (name: string) => `${inCountry(name)} මිනිසුන් මේ මොහොතේ සොයන දේවල්, ආසන්න සෙවුම් ගණන සහ ඒ පිටුපස ඇති පුවත්.`, empty: "මේ මොහොතේ මෙම රට සඳහා ප්‍රවණතා නොමැත.", news: "පුවත්", searches: "සෙවුම්", all: "සියලු ප්‍රවණතා" },
  search: {
    title: "සොයන්න", description: "වෙබ් අඩවියේ පුවත් සොයන්න.", label: "වෙබ් අඩවියේ සොයන්න", placeholder: "පුවත්, ප්‍රවණතා සහ රටවල් සොයන්න", button: "සොයන්න", prompt: "පුවත්, සෙවුම් ප්‍රවණතා සහ රටවල් සෙවීමට වචනයක් යොදන්න.",
    empty: (q: string) => `“${q}” සඳහා කිසිවක් හමු නොවීය.`, count: (n: number, q: string) => ({ n: `ප්‍රතිඵල ${n}`, rest: ` · “${q}”` }),
    topKeywords: "මේ මොහොතේ ඉහළම සෙවුම්", topArticles: ["ජනප්‍රිය", "පුවත්"] as const,
    tabs: { all: "සියල්ල", news: "පුවත්", trends: "සෙවුම් ප්‍රවණතා", countries: "රටවල්" }, trending: "සෙවුම් ප්‍රවණතාව", related: "ආශ්‍රිත සෙවුම්", country: "රට අනුව", date: "දිනය", allCountries: "සියලු රටවල්",
    dates: [{ key: "any", label: "ඕනෑම දිනයක" }, { key: "24h", label: "පසුගිය පැය 24" }, { key: "week", label: "පසුගිය සතිය" }, { key: "month", label: "පසුගිය මාසය" }],
    trendIn: (country: string, traffic: string) => `${inCountry(country)} ප්‍රවණතාවක් · ${traffic}`, trendMore: (country: string) => `${inCountry(country)} ප්‍රවණතා පිටුවෙන් අදාළ පුවත් බලන්න`,
  },
  pagination: { label: "පිටු", previous: "පෙර", next: "ඊළඟ", page: (n: number) => `${n} වන පිටුව`, of: "/" },
  /** Share card for trending story pages (src/app/og/news/[slug]/route.tsx): what a Facebook / X / LinkedIn preview shows. */
  shareCard: {
    badge: (country: string, searches: string) => `${inCountry(country)} ප්‍රවණතාවක්${searches ? ` · සෙවුම් ${searches}` : ""}`,
    hook: whyTitle,
    cta: "හේතුව කියවන්න",
  },
  /** Headline pages from the trends feed. `archived` = the item has left the live feed. */
  trendArticle: {
    badge: (archived: boolean, country: string, traffic: string) => `${inCountry(country)} ${archived ? "පෙර " : ""}ප්‍රවණතාවක් · සෙවුම් ${traffic}`,
    liveDate: (ago: string) => `${ago}ක් තිස්සේ ප්‍රවණතාවේ`, archivedDate: "දැන් සජීවී ප්‍රවණතාවල නැත",
    whyHeading: (archived: boolean) => (archived ? "මිනිසුන් මේ ගැන සෙව්වේ ඇයි?" : "මිනිසුන් මේ ගැන සොයන්නේ ඇයි?"),
    why: (archived: boolean, term: string, country: string, traffic: string, source: string) =>
      archived ? `${inCountry(country)} “${term}” සඳහා සෙවුම් ${traffic} දක්වා ඉහළ ගියේය. ඒ ගැන වාර්තා කළ මාධ්‍ය අතර ${source} ද විය.` : `${inCountry(country)} “${term}” සඳහා සෙවුම් ${traffic} දක්වා ඉහළ ගොස් ඇත. ඒ ගැන වාර්තා කරන මාධ්‍ය අතර ${source} ද වේ.`,
  },
  notFound: {
    title: "පිටුව හමු නොවීය", heading: "මෙම පිටුව", em: "මෙහි නැත", lede: "සබැඳිය පැරණි විය හැක, නැතහොත් පුවත ඉවත් කර තිබිය හැක. එය සොයා බලන්න, නැතහොත් නවතම පුවතක් කියවන්න.",
    latest: "නවතම පුවත්", home: "මුල් පිටුවට යන්න",
  },
  article: {
    faq: "නිතර අසන ප්‍රශ්න", reportingNotes: "මෙම වාර්තාව ගැන සටහන්", why: "මිනිසුන් මේ ගැන සොයන්නේ ඇයි?", share: "මෙම පුවත බෙදාගන්න", published: "පළ කළේ", editedBy: "සංස්කරණය:", revision: "සංස්කරණ අංකය",
    keyPoints: "ප්‍රධාන කරුණු", background: "පසුබිම", sourceCard: "මූලාශ්‍රය", sourceAuthor: "මුල් ලේඛකයා", sourcePublished: "මුල් ප්‍රකාශන දිනය", readOriginal: "මුල් වාර්තාව කියවන්න", imageCredit: "ඡායාරූපය",
  },
  sidebar: { label: "පැති තීරුව", categories: "අංශ", countries: "රටවල්", mostRead: ["වැඩිපුරම", "කියවූ පුවත්"] as const, tags: "ජනප්‍රිය ටැග්", more: "තවත් අංශ", facts: "කෙටියෙන්" },
  breadcrumb: { label: "ඔබ සිටින තැන", home: "මුල් පිටුව", news: "පුවත්", trending: "ප්‍රවණතා" },
  breaking: "උණුසුම් පුවත්",
  rss: { title: "නවතම පුවත්", description: "නවතම පුවත්, මූලාශ්‍ර සමඟ." },
} as const;

/** Category pages. `api` is the publishing API's category slug (the web URL slug differs for sport/money); `title` is the page heading. */
export const CATEGORIES: { slug: string; api: string; name: string; title: string }[] = [
  { slug: "world", api: "world", name: "ලෝකය", title: "ලෝක පුවත්" }, { slug: "politics", api: "politics", name: "දේශපාලනය", title: "දේශපාලන පුවත්" }, { slug: "money", api: "business", name: "මුදල්", title: "මුදල් පුවත්" },
  { slug: "technology", api: "technology", name: "තාක්ෂණය", title: "තාක්ෂණ පුවත්" }, { slug: "sport", api: "sports", name: "ක්‍රීඩා", title: "ක්‍රීඩා පුවත්" }, { slug: "entertainment", api: "entertainment", name: "විනෝදාස්වාදය", title: "විනෝදාස්වාද පුවත්" },
  { slug: "health", api: "health", name: "සෞඛ්‍යය", title: "සෞඛ්‍ය පුවත්" }, { slug: "science", api: "science", name: "විද්‍යාව", title: "විද්‍යා පුවත්" }, { slug: "weather", api: "weather", name: "කාලගුණය", title: "කාලගුණ පුවත්" },
  { slug: "crime", api: "crime", name: "අපරාධ", title: "අපරාධ පුවත්" }, { slug: "disaster", api: "disaster", name: "ආපදා", title: "ආපදා පුවත්" }, { slug: "other", api: "other", name: "වෙනත් පුවත්", title: "වෙනත් පුවත්" },
];
export const categoryBySlug = (slug: string) => CATEGORIES.find((c) => c.slug === slug);
export const categoryByApi = (api: string) => CATEGORIES.find((c) => c.api === api);

/** Countries we cover (ISO code -> name). Same list the collector tracks by default. */
export const COUNTRIES: { code: string; name: string }[] = [
  { code: "LK", name: "ශ්‍රී ලංකාව" }, { code: "IN", name: "ඉන්දියාව" }, { code: "AE", name: "එක්සත් අරාබි එමීර් රාජ්‍යය" }, { code: "AU", name: "ඕස්ට්‍රේලියාව" }, { code: "GB", name: "එක්සත් රාජධානිය" },
  { code: "US", name: "එක්සත් ජනපදය" }, { code: "CA", name: "කැනඩාව" }, { code: "JP", name: "ජපානය" }, { code: "SG", name: "සිංගප්පූරුව" }, { code: "DE", name: "ජර්මනිය" },
  { code: "FR", name: "ප්‍රංශය" }, { code: "PK", name: "පාකිස්තානය" }, { code: "BR", name: "බ්‍රසීලය" },
];
export const countryByCode = (code: string) => COUNTRIES.find((c) => c.code === code.toUpperCase());
