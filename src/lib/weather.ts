import { cacheLife, cacheTag } from "next/cache";
import { SAMPLE } from "@/config/site";
import { fetchWithin } from "@/lib/fetch-within";

export type Sky = "sun" | "cloud" | "rain" | "storm";
export interface WeatherHour { t: string; temp: number; rain: number; sky: Sky }
export interface WeatherDay { day: string; hi: number; lo: number; rain: number; sky: Sky }
export interface CityWeather {
  id: string; name: string; temp: number; feels: number; cond: string; sky: Sky; rain: number; humidity: number; wind: number;
  time: string; sunrise: string; sunset: string; aqi: number | null; hours: WeatherHour[]; days: WeatherDay[];
}

export const WEATHER_TAG = "weather";

/** Cities shown on /weather (Sri Lanka, as in the design). Coordinates are fixed; the forecast is live. */
const CITIES = [
  { id: "colombo", name: "කොළඹ", lat: 6.9271, lon: 79.8612 },
  { id: "kandy", name: "මහනුවර", lat: 7.2906, lon: 80.6337 },
  { id: "galle", name: "ගාල්ල", lat: 6.0535, lon: 80.221 },
  { id: "jaffna", name: "යාපනය", lat: 9.6615, lon: 80.0255 },
  { id: "nuwara-eliya", name: "නුවරඑළිය", lat: 6.9497, lon: 80.7891 },
  { id: "trincomalee", name: "ත්‍රිකුණාමලය", lat: 8.5874, lon: 81.2152 },
];

/** WMO weather code → label and icon family. https://open-meteo.com/en/docs */
function describe(code: number): { cond: string; sky: Sky } {
  if (code === 0) return { cond: "පැහැදිලි අහස", sky: "sun" };
  if (code === 1) return { cond: "බොහෝ දුරට පැහැදිලි", sky: "sun" };
  if (code === 2) return { cond: "අඩ වශයෙන් වලාකුළු", sky: "cloud" };
  if (code === 3) return { cond: "වලාකුළු සහිත", sky: "cloud" };
  if (code === 45 || code === 48) return { cond: "මීදුම", sky: "cloud" };
  if (code >= 51 && code <= 57) return { cond: "සිහින් වැසි", sky: "rain" };
  if (code >= 61 && code <= 67) return { cond: code >= 65 ? "තද වැසි" : "වැසි", sky: "rain" };
  if (code >= 71 && code <= 77) return { cond: "හිම", sky: "cloud" };
  if (code >= 80 && code <= 82) return { cond: "වරින් වර වැසි", sky: "rain" };
  if (code >= 85 && code <= 86) return { cond: "හිම වැසි", sky: "cloud" };
  if (code >= 95) return { cond: "ගිගුරුම් සහිත වැසි", sky: "storm" };
  return { cond: "වලාකුළු සහිත", sky: "cloud" };
}

interface Forecast {
  current: { time: string; temperature_2m: number; apparent_temperature: number; relative_humidity_2m: number; weather_code: number; wind_speed_10m: number };
  hourly: { time: string[]; temperature_2m: number[]; precipitation_probability: (number | null)[]; weather_code: number[] };
  daily: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: (number | null)[]; sunrise: string[]; sunset: string[] };
}

const clock = (iso: string) => {
  const [h, m] = iso.slice(11, 16).split(":").map(Number);
  return `${h < 12 ? "පෙ.ව." : "ප.ව."} ${h % 12 || 12}:${String(m).padStart(2, "0")}`;
};
const hourLabel = (iso: string) => iso.slice(11, 16);
const round = (n: number | null | undefined) => Math.round(n ?? 0);

/** Live forecast for every city from Open-Meteo (free, no key). Cached 15 min. Returns [] if the service is unreachable. */
export async function getWeather(): Promise<CityWeather[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 900, expire: 3600 });
  cacheTag(WEATHER_TAG);

  const lat = CITIES.map((c) => c.lat).join(",");
  const lon = CITIES.map((c) => c.lon).join(",");
  try {
    const [fRes, aRes] = await Promise.all([
      fetchWithin(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=7`, 6000),
      fetchWithin(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi&timezone=auto`, 6000),
    ]);
    if (!fRes.ok) return sampleWeather();
    const forecasts = (await fRes.json()) as Forecast[];
    const air = aRes.ok ? ((await aRes.json()) as { current?: { us_aqi?: number | null } }[]) : [];
    return CITIES.map((c, i) => {
      const f = forecasts[i];
      const now = describe(f.current.weather_code);
      const from = Math.max(0, f.hourly.time.findIndex((t) => t > f.current.time));
      const hours: WeatherHour[] = f.hourly.time.slice(from, from + 8).map((t, k) => ({ t: hourLabel(t), temp: round(f.hourly.temperature_2m[from + k]), rain: round(f.hourly.precipitation_probability[from + k]), sky: describe(f.hourly.weather_code[from + k]).sky }));
      const days: WeatherDay[] = f.daily.time.map((d, k) => ({
        day: k === 0 ? "අද" : new Intl.DateTimeFormat("si-LK", { weekday: "long", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`)),
        hi: round(f.daily.temperature_2m_max[k]), lo: round(f.daily.temperature_2m_min[k]), rain: round(f.daily.precipitation_probability_max[k]), sky: describe(f.daily.weather_code[k]).sky,
      }));
      return {
        id: c.id, name: c.name, temp: round(f.current.temperature_2m), feels: round(f.current.apparent_temperature), cond: now.cond, sky: now.sky,
        rain: days[0]?.rain ?? 0, humidity: round(f.current.relative_humidity_2m), wind: round(f.current.wind_speed_10m), time: clock(f.current.time),
        sunrise: clock(f.daily.sunrise[0]), sunset: clock(f.daily.sunset[0]), aqi: air[i]?.current?.us_aqi ?? null, hours, days,
      };
    });
  } catch {
    return sampleWeather();
  }
}

/** Made-up figures so the page can be seen without the weather service. Only in sample mode; otherwise nothing is shown. */
function sampleWeather(): CityWeather[] {
  if (!SAMPLE) return [];
  const codes = [2, 61, 95, 3, 80, 1, 2, 61];
  const now = Date.now() + 5.5 * 3_600_000; // Sri Lanka is UTC+5:30
  const iso = (hours: number) => new Date(now + hours * 3_600_000).toISOString();
  return CITIES.map((c, i) => {
    const base = c.id === "nuwara-eliya" ? 17 : c.id === "kandy" ? 25 : 28, today = describe(codes[i]);
    const days = Array.from({ length: 7 }, (_, k): WeatherDay => ({
      day: k === 0 ? "අද" : new Intl.DateTimeFormat("si-LK", { weekday: "long", timeZone: "UTC" }).format(new Date(iso(24 * k))),
      hi: base + 2 + ((i + k) % 3), lo: base - 5 + (k % 2), rain: 20 + ((i * 17 + k * 23) % 70), sky: describe(codes[(i + k) % 8]).sky,
    }));
    return {
      id: c.id, name: c.name, temp: base, feels: base + 3, cond: today.cond, sky: today.sky, rain: days[0].rain, humidity: 74 + i, wind: 9 + i * 2, time: clock(iso(0)), sunrise: "පෙ.ව. 6:18", sunset: "ප.ව. 6:01", aqi: 48 + i * 9, days,
      hours: Array.from({ length: 8 }, (_, k): WeatherHour => ({ t: `${iso(k + 1).slice(11, 13)}:00`, temp: base + [0, 1, 1, 2, 1, 0, -1, -2][k], rain: 15 + ((i * 11 + k * 13) % 60), sky: describe(codes[(i + k) % 8]).sky })),
    };
  });
}
