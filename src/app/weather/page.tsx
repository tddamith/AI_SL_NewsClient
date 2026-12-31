import type { Metadata } from "next";
import { PageChrome } from "@/components/public/PageChrome";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { AirQualityCard, ArticleCard, CityTabs, ForecastPanel, Media, SubscribeForm, WeatherProvider } from "@/components/trendline";
import { site } from "@/config/site";
import { publicCopy } from "@/content/public";
import { listMetadata } from "@/lib/seo";
import { searches } from "@/lib/si";
import { getCategoryFeed } from "@/lib/category-feed";
import { getWeather } from "@/lib/weather";

const hub = publicCopy.hubs.weather;
const crumb = "කාලගුණය";
const muted = { color: "var(--tl-ink-muted)" } as const;
/** The backend has no weather category, so weather trends are found by search words. */
const WEATHER_WORDS = ["වැසි", "කාලගුණ", "ගංවතුර", "සුළි", "rain", "storm", "weather", "flood"];

export const metadata: Metadata = listMetadata({ title: hub.title, description: hub.description, path: "/weather" });

/** /weather (Phase 7). Forecast + air quality: Open-Meteo (lib/weather.ts). Trending/news: collector API (lib/category-feed.ts). */
export default async function WeatherPage() {
  const [cities, f] = await Promise.all([getWeather(), getCategoryFeed("", WEATHER_WORDS)]);
  const top = f.featured[0];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", "@id": `${site.url}/weather`, url: `${site.url}/weather`, name: hub.title, dateModified: f.updatedAt, isPartOf: { "@id": `${site.url}/#website` } },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "මුල් පිටුව", item: site.url }, { "@type": "ListItem", position: 2, name: crumb }] },
    ],
  };

  return (
    <PageChrome active="/weather">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ name: crumb }]} />
          <section style={{ padding: "16px 0 8px", display: "flex", flexDirection: "column", gap: 12 }}>
            <h1 className="tl-statement" style={{ fontSize: 64 }}>{hub.heading} <span className="tl-em">{hub.em}</span></h1>
            <p style={{ margin: 0, maxWidth: 720, font: "400 18px/1.5 var(--tl-font-sans)", ...muted }}>අද කාලගුණය, ඉදිරි සතිය සහ කාලගුණය ගැන මිනිසුන් සොයන පුවත්.</p>
          </section>

          <WeatherProvider cities={cities}>
            {cities.length ? (
              <>
                <CityTabs />
                <ForecastPanel />
              </>
            ) : (
              <p style={{ margin: "32px 0", font: "400 16px/1.5 var(--tl-font-sans)", ...muted }}>කාලගුණ අනාවැකිය මේ මොහොතේ ලබාගත නොහැක. සේවාව ප්‍රතිචාර දැක්වූ වහාම එය නැවත පෙන්වයි.</p>
            )}

            <div className="tl-split tl-split-rule" style={{ marginTop: 48 }}>
              <div className="tl-stack" style={{ gap: 48 }}>
                {top ? (
                  <section aria-labelledby="tw-h" className="tl-stack">
                    <div className="tl-section-head"><h2 id="tw-h" className="tl-section-title">කාලගුණ <span className="tl-em">ප්‍රවණතා</span></h2></div>
                    <article style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 28, alignItems: "start", border: "2px solid var(--tl-ink)", padding: 24 }}>
                      <a href={top.top.url} target="_blank" rel="noopener noreferrer" aria-label={top.top.title} style={{ display: "block" }}><Media src={top.image} alt={top.term} ratio="16 / 10" /></a>
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, font: "400 14px/1.4 var(--tl-font-sans)", ...muted }}>
                          <span className="tl-kicker tl-kicker-trend">කාලගුණ අංක 1</span>
                          <strong style={{ color: "var(--tl-ink)", fontWeight: 600 }}>{searches(top.traffic)}</strong>
                        </div>
                        <p style={{ margin: 0, font: "600 12px/1.4 var(--tl-font-sans)", color: "var(--tl-brand-ink)" }}>{top.term}</p>
                        <a href={top.top.url} target="_blank" rel="noopener noreferrer" style={{ font: "600 28px/1.4 var(--tl-font-display)", textDecoration: "none" }}>{top.top.title}</a>
                        <span style={{ font: "400 13px/1.4 var(--tl-font-sans)", ...muted }}>{top.top.source}</span>
                        {top.more.length ? (
                          <ul aria-label={`තවත් පුවත්: ${top.term}`} style={{ listStyle: "none", margin: "4px 0 0", padding: 0 }}>
                            {top.more.map((m) => (
                              <li key={m.url} style={{ padding: "10px 0", borderTop: "1px solid var(--tl-rule-soft)", font: "400 15px/1.4 var(--tl-font-sans)" }}>
                                <a href={m.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>{m.title}</a> <span style={muted}>· {m.source}</span>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    </article>
                  </section>
                ) : null}

                {f.latest.length ? (
                  <section aria-labelledby="lw-h" className="tl-stack">
                    <div className="tl-section-head"><h2 id="lw-h" className="tl-section-title">නවතම <span className="tl-em">කාලගුණ පුවත්</span></h2></div>
                    {f.latest.map((a) => <ArticleCard key={a.href} {...a} />)}
                  </section>
                ) : null}
              </div>

              <aside className="tl-stack" aria-label="පැති තීරුව" style={{ gap: 32 }}>
                {cities.length ? <AirQualityCard /> : null}
                <div id="subscribe"><SubscribeForm id="sub-weather" title="උදෑසන අනාවැකිය" text="ඔබේ නගරයේ කාලගුණය සහ අනතුරු ඇඟවීම්, සෑම උදෑසනකම 6ට." cta={publicCopy.trendingWorld.subscribe.cta} /></div>
              </aside>
            </div>
          </WeatherProvider>
    </PageChrome>
  );
}
