"use client";

import { useEffect, useState } from "react";

/** Fetch JSON from `url` (null = idle). Stale data stays visible while a new request is in flight; `loading` is derived, never set inside an effect. */
export function useApi<T>(url: string | null) {
  const [res, setRes] = useState<{ url: string; data?: T; error?: string }>();
  useEffect(() => {
    if (!url) return;
    const ac = new AbortController();
    fetch(url, { signal: ac.signal, cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error(await errorText(r));
        return (await r.json()) as T;
      })
      .then((data) => setRes({ url, data }))
      .catch((e: unknown) => { if (!(e instanceof DOMException && e.name === "AbortError")) setRes({ url, error: e instanceof Error ? e.message : "Could not load data." }); });
    return () => ac.abort();
  }, [url]);
  const fresh = res?.url === url;
  return { data: res?.data, error: fresh ? res?.error : undefined, loading: Boolean(url) && !fresh };
}

/** Re-render tick every `ms` (null = off). Used to poll. */
export function useTick(ms: number | null) {
  const [n, setN] = useState(0);
  useEffect(() => { if (ms === null) return; const id = setInterval(() => setN((x) => x + 1), ms); return () => clearInterval(id); }, [ms]);
  return n;
}

export function useDebounced(value: string, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => { const id = setTimeout(() => setV(value), ms); return () => clearTimeout(id); }, [value, ms]);
  return v;
}

/** Turn a backend/proxy error response into one readable line. */
export async function errorText(r: Response): Promise<string> {
  const j = (await r.json().catch(() => null)) as { detail?: unknown } | null;
  const d = j?.detail;
  if (typeof d === "string") return d;
  if (d && typeof d === "object" && "message" in d) return String((d as { message: unknown }).message);
  if (Array.isArray(d)) return d.map((x) => (x as { msg?: string }).msg ?? "invalid input").join("; ");
  return `Request failed (${r.status})`;
}

export const qs = (o: Record<string, string | number | boolean | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== "" && v !== false) p.set(k, String(v));
  return p.toString();
};
