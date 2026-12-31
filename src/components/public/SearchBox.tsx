"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

interface Suggestion { type: "keyword" | "story" | "country"; label: string; meta: string; href: string }
const KIND = { keyword: "ප්‍රවණතාව", story: "පුවත", country: "රට" } as const;

/**
 * Search field with autocomplete (WAI-ARIA combobox). Suggestions come from /api/search/suggest (trending keywords, stories, countries).
 * Works without JS: it is a plain GET form to /search. Hidden inputs keep the active filters.
 */
export function SearchBox({ defaultValue = "", label, placeholder, button, hidden = {} }: { defaultValue?: string; label: string; placeholder: string; button: string; hidden?: Record<string, string> }) {
  const router = useRouter();
  const id = useId();
  const [value, setValue] = useState(defaultValue);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = value.trim();
    if (q.length < 2) return;
    const ctl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`, { signal: ctl.signal });
        if (!res.ok) return;
        setItems(((await res.json()) as { items: Suggestion[] }).items);
        setActive(-1);
      } catch { /* aborted or offline: keep the plain form */ }
    }, 180);
    return () => { clearTimeout(timer); ctl.abort(); };
  }, [value]);

  useEffect(() => {
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, []);

  const shown = open && value.trim().length >= 2 ? items : [];
  const go = (href: string) => { setOpen(false); router.push(href); };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" && shown.length) { e.preventDefault(); setActive((a) => (a + 1) % shown.length); }
    else if (e.key === "ArrowUp" && shown.length) { e.preventDefault(); setActive((a) => (a <= 0 ? shown.length - 1 : a - 1)); }
    else if (e.key === "Escape") setOpen(false);
    else if (e.key === "Enter" && active >= 0 && shown[active]) { e.preventDefault(); go(shown[active].href); }
  };

  return (
    <form role="search" action="/search" method="get" style={{ display: "flex", gap: 8 }}>
      <div ref={box} style={{ position: "relative", flex: 1 }}>
        <label htmlFor={`${id}-q`} className="tl-sr-only">{label}</label>
        <input
          id={`${id}-q`} className="tl-input" type="search" name="q" value={value} placeholder={placeholder} maxLength={100} autoComplete="off" style={{ width: "100%", minHeight: 52, fontSize: 18 }}
          role="combobox" aria-expanded={shown.length > 0} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${id}-o${active}` : undefined}
          onChange={(e) => { setValue(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKey}
        />
        {shown.length ? (
          <ul id={`${id}-list`} role="listbox" aria-label={label} className="tl-suggest">
            {shown.map((s, i) => (
              <li key={s.type + s.label} id={`${id}-o${i}`} role="option" aria-selected={i === active} className={i === active ? "is-active" : undefined} onMouseDown={(e) => { e.preventDefault(); go(s.href); }} onMouseEnter={() => setActive(i)}>
                <span className="tl-suggest-label">{s.label}</span>
                <span className="tl-suggest-meta"><b>{KIND[s.type]}</b> · {s.meta}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button type="submit" className="tl-btn tl-btn-solid">{button}</button>
    </form>
  );
}
