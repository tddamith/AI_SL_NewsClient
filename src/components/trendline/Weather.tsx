"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { CityWeather, Sky } from "@/lib/weather";

/** Local extension: city picker, forecast panel and air-quality card for /weather. They share the selected city through context. */
const Ctx = createContext<{ cities: CityWeather[]; city: CityWeather; pick: (id: string) => void } | null>(null);
const use = () => { const v = useContext(Ctx); if (!v) throw new Error("Weather parts must be inside <WeatherProvider>"); return v; };

export function WeatherProvider({ cities, children }: { cities: CityWeather[]; children: ReactNode }) {
  const [id, setId] = useState(cities[0]?.id);
  const city = cities.find((c) => c.id === id) ?? cities[0];
  return <Ctx.Provider value={{ cities, city, pick: setId }}>{children}</Ctx.Provider>;
}

function SkyIcon({ sky, size }: { sky: Sky; size: number }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (sky === "sun") return <svg {...p}><circle cx="12" cy="12" r="4.5" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" /></svg>;
  const cloud = "M7 17a4 4 0 1 1 .9-7.9A5.5 5.5 0 0 1 18.5 10 3.5 3.5 0 0 1 18 17H7Z";
  if (sky === "rain") return <svg {...p}><path d="M7 14a4 4 0 1 1 .9-7.9A5.5 5.5 0 0 1 18.5 7 3.5 3.5 0 0 1 18 14H7Z" /><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3" /></svg>;
  if (sky === "storm") return <svg {...p}><path d="M7 14a4 4 0 1 1 .9-7.9A5.5 5.5 0 0 1 18.5 7 3.5 3.5 0 0 1 18 14H7Z" /><path d="M12.5 14l-2.5 4h3l-2 3.5" /></svg>;
  return <svg {...p}><path d={cloud} /></svg>;
}

export function CityTabs() {
  const { cities, city, pick } = use();
  return (
    <div role="group" aria-label="නගරය තෝරන්න" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 24 }}>
      {cities.map((c) => {
        const on = c.id === city.id;
        return (
          <button key={c.id} type="button" aria-pressed={on} onClick={() => pick(c.id)}
            style={{ minHeight: 44, padding: "0 16px", borderRadius: 0, font: "500 15px/1.4 var(--tl-font-sans)", cursor: "pointer", border: "1px solid var(--tl-rule)", background: on ? "var(--tl-ink)" : "transparent", color: on ? "var(--tl-paper)" : "var(--tl-ink)" }}>
            {c.name}
          </button>
        );
      })}
    </div>
  );
}

const dt = { font: "400 12px/1.4 var(--tl-font-sans)", color: "#d8cdd1" } as const;
const dd = { margin: "6px 0 0", font: "600 20px/1.4 var(--tl-font-sans)" } as const;
const h3 = { margin: "0 0 12px", font: "600 13px/1.4 var(--tl-font-sans)" };

export function ForecastPanel() {
  const { city: c } = use();
  const lows = c.days.map((d) => d.lo), highs = c.days.map((d) => d.hi);
  const min = Math.min(...lows), max = Math.max(...highs), span = Math.max(1, max - min);
  return (
    <section aria-label={`${c.name}: කාලගුණ අනාවැකිය`} style={{ marginTop: 20, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", border: "2px solid var(--tl-ink)" }}>
      <div style={{ padding: 28, background: "#000", color: "#fff", display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
          <h2 style={{ margin: 0, font: "600 28px/1.4 var(--tl-font-display)" }}>{c.name}</h2>
          <span style={{ ...dt, fontSize: 13 }}>දැන් · {c.time}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20, color: "#ffe306" }}>
          <SkyIcon sky={c.sky} size={72} />
          <span style={{ font: "500 88px/1.25 var(--tl-font-display)", color: "#fff" }}>{c.temp}°</span>
        </div>
        <p style={{ margin: 0, font: "500 20px/1.4 var(--tl-font-sans)" }}>{c.cond} · දැනෙන උණුසුම {c.feels}°</p>
        <dl style={{ margin: 0, display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12, borderTop: "1px solid #40363a", paddingTop: 16 }}>
          <div><dt style={dt}>වැසි හැකියාව</dt><dd style={dd}>{c.rain}%</dd></div>
          <div><dt style={dt}>ආර්ද්‍රතාව</dt><dd style={dd}>{c.humidity}%</dd></div>
          <div><dt style={dt}>සුළඟ</dt><dd style={dd}>{c.wind} <small>කි.මී./පැ.</small></dd></div>
        </dl>
      </div>
      <div style={{ padding: "24px 28px", display: "flex", flexDirection: "column", gap: 20 }}>
        <div>
          <h3 style={h3}>ඉදිරි පැය</h3>
          <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(52px, 1fr))", gap: 6, textAlign: "center" }}>
            {c.hours.map((h) => (
              <li key={h.t} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: "10px 0", background: "var(--tl-paper-raised)" }}>
                <span style={{ font: "400 12px/1.4 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>{h.t}</span>
                <SkyIcon sky={h.sky} size={24} />
                <span style={{ font: "600 16px/1.4 var(--tl-font-sans)" }}>{h.temp}°</span>
                <span style={{ font: "400 11px/1.4 var(--tl-font-sans)", color: "var(--tl-brand-ink)" }}>{h.rain}%</span>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h3 style={{ ...h3, marginBottom: 4 }}>ඉදිරි දින 7</h3>
          <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {c.days.map((d) => (
              <li key={d.day} className="tl-wx-day" style={{ display: "grid", gap: 12, alignItems: "center", padding: "8px 0", borderTop: "1px solid var(--tl-rule-soft)", font: "400 15px/1.4 var(--tl-font-sans)" }}>
                <span style={{ fontWeight: 600 }}>{d.day}</span>
                <span style={{ display: "inline-flex", color: "var(--tl-brand-ink)" }}><SkyIcon sky={d.sky} size={22} /></span>
                <span style={{ fontSize: 13, color: "var(--tl-brand-ink)" }}>වැසි {d.rain}%</span>
                <span aria-hidden="true" className="tl-wx-bar" style={{ position: "relative", height: 6, background: "var(--tl-rule-soft)", borderRadius: 0 }}>
                  <span style={{ position: "absolute", top: 0, bottom: 0, borderRadius: 0, background: "linear-gradient(90deg, #f0c3d2, #c40a4b)", left: `${Math.round(((d.lo - min) / span) * 100)}%`, right: `${Math.round(((max - d.hi) / span) * 100)}%` }} />
                </span>
                <span style={{ textAlign: "right", fontWeight: 600 }}>{d.hi}°<span style={{ fontWeight: 400, color: "var(--tl-ink-muted)" }}>/{d.lo}°</span></span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

const band = (aqi: number) => (aqi <= 50 ? ["හොඳයි", "var(--tl-sport)"] : aqi <= 100 ? ["මධ්‍යස්ථයි", "#ffd98a"] : aqi <= 150 ? ["සංවේදී අයට අහිතකරයි", "#ffb877"] : ["අහිතකරයි", "#ff9a8f"]);

export function AirQualityCard() {
  const { city: c } = use();
  const [label, bg] = c.aqi == null ? ["දත්ත නොමැත", "var(--tl-paper)"] : band(c.aqi);
  return (
    <section aria-labelledby="aq-h" style={{ display: "flex", flexDirection: "column", gap: 10, background: "var(--tl-paper-raised)", padding: 20 }}>
      <h2 id="aq-h" className="tl-sidenav-title" style={{ margin: 0 }}>වායු තත්ත්වය · {c.name}</h2>
      <span style={{ font: "600 40px/1.4 var(--tl-font-display)" }}>{c.aqi ?? "–"}</span>
      <span style={{ alignSelf: "flex-start", font: "600 13px/1.4 var(--tl-font-sans)", padding: "6px 10px", borderRadius: 0, background: bg, color: "#000" }}>{label}</span>
      <span style={{ font: "400 13px/1.4 var(--tl-font-sans)", color: "var(--tl-ink-muted)" }}>හිරු උදාව {c.sunrise} · හිරු බැසීම {c.sunset}</span>
    </section>
  );
}
