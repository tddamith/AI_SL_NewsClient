/**
 * Keyword categoriser for trend headlines (the Google Trends feed has no category). First matching rule wins; no match → "world".
 * Slugs are the web category slugs in `src/content/public.ts` (CATEGORIES), so `/category/{slug}` exists for every group.
 */
const RULES: [string, RegExp][] = [
  ["sport", /\b(cricket|football|soccer|nba|nfl|mlb|nhl|tennis|rugby|golf|chess|f1|formula 1|grand prix|ufc|boxing|wrestling|olympics?|premier league|champions league|world cup|odi|t20|ipl|match|vs\.?|fixtures?|transfer|coach|goal|touchdown|quarterback|wicket|innings|playoffs?|league|tournament)\b/i],
  ["money", /\b(stocks?|shares?|nasdaq|dow jones|s&p|wall street|market|bitcoin|crypto|inflation|interest rates?|fed|bank|economy|economic|gdp|tax(es)?|fuel|petrol|diesel|gas prices?|oil prices?|price|prices|salary|wages?|layoffs?|tariffs?|exports?|imports?|rupee|dollar|exchange rate|earnings|ipo|budget|deficit|recession)\b/i],
  ["technology", /\b(ai|chatgpt|openai|google|apple|iphone|android|microsoft|meta|tesla|nvidia|amazon|software|app|cyber|hack|hacked|data breach|chip|semiconductor|robot|smartphone|launch(es)?|update|startup|gadget|windows|samsung|spacex|starlink)\b/i],
  ["entertainment", /\b(movie|film|netflix|disney|actor|actress|singer|album|song|concert|tour|celebrity|oscars?|grammys?|emmys?|box office|trailer|season|episode|tv show|series finale|bollywood|hollywood|k-?pop|music video|streaming|death of|dies at|dead at)\b/i],
  ["health", /\b(flu|virus|covid|vaccine|cancer|disease|symptoms?|hospital|health|doctor|outbreak|medicine|diet|mental health|fda|drug)\b/i],
  ["weather", /\b(weather|storm|hurricane|cyclone|typhoon|tornado|snow|blizzard|flood|flooding|rain|heatwave|forecast|monsoon|warning|wildfire|tsunami|earthquake)\b/i],
  ["science", /\b(nasa|space|rocket|moon|mars|asteroid|comet|telescope|climate|species|fossil|scientists?|research|study|discovery|eclipse|meteor|northern lights|aurora)\b/i],
  ["politics", /\b(election|vote|voters|president|prime minister|congress|senate|parliament|minister|government|trump|biden|policy|law|bill|court|supreme court|sanctions|war|ceasefire|protest|treaty|campaign|mp\b|mps\b)\b/i],
  ["crime", /\b(police|arrest(ed)?|murder|shooting|stabbing|robbery|fraud|trial|sentenced|charged|prison|killed|suspect|investigation)\b/i],
];

/** Sinhala word stems (no \b: JavaScript word boundaries only know Latin letters). Checked before the English rules. */
const SINHALA: [string, RegExp][] = [
  ["sport", /ක්‍?රිකට්|පාපන්දු|රගර්|ක්‍?රීඩා|ක්‍?රීඩක|තරග|ටෙස්ට්|කඩුලු|ඔලිම්පික්|වොලිබෝල්|DRS/],
  ["weather", /කාලගුණ|වැසි|වහින්නේ|මෝසම|සුළි|කුණාටු|ගංවතුර|නායයෑම්|උණුසුම් රැල්ල/],
  ["health", /සෞඛ්‍?ය|ඩෙංගු|රෝග|රෝහල|වෛද්‍?ය|එන්නත|වෛරස/],
  ["technology", /තාක්ෂණ|දුරකථන|බැටරි|මුරපද|පරිගණක|අන්තර්ජාල|කෘත්‍?රිම බුද්ධි|(^|\s)AI(\s|$)/],
  ["money", /රන් මිල|බිල|බදු|බැංකු|ඩොලර්|රුපියල|ඉන්ධන|උද්ධමන|පොලී අනුපාත|කොටස් වෙළඳ|ආර්ථික|මුදල්/],
  ["entertainment", /චිත්‍?රපට|ගීත|සංගීත|ගායක|ගායිකා|නළු|නිළි|ටෙලිනාට්‍?ය|විනෝද/],
  ["science", /විද්‍?යා|උල්කා|අභ්‍?යවකාශ|සඳ |ග්‍?රහලෝක|චන්ද්‍?රිකා|කෙටිම දවස/],
  ["politics", /ජනාධිපති|අගමැති|පාර්ලිමේන්තු|මැතිවරණ|ඡන්ද|ඇමති/],
  ["crime", /පොලිස|අත්අඩංගු|ඝාතන|මංකොල්ල|අධිකරණ/],
];

export const categoryOf = (text: string): string => [...SINHALA, ...RULES].find(([, re]) => re.test(text))?.[0] ?? "world";
