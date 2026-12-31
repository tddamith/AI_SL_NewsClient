"use client";

import { useState } from "react";
import { creator as t, platforms, type Platform } from "@/content/distribution";
import type { CreatorData, CreatorSettings } from "@/lib/distribution";

/** Post creation's own publishing settings. Nothing changes until Save; the publishing queue's rules are a separate screen. */
export function PostCreatorSettings({ saved, gemini, busy, onSave }: { saved: CreatorSettings; gemini: CreatorData["gemini"]["configured"]; busy: boolean; onSave: (s: CreatorSettings) => void }) {
  const [draft, setDraft] = useState(saved);
  const s = t.settings;
  const set = (patch: Partial<CreatorSettings>) => setDraft((d) => ({ ...d, ...patch }));
  const toggle = (p: Platform) => set({ platforms: draft.platforms.includes(p) ? draft.platforms.filter((x) => x !== p) : [...draft.platforms, p] });
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  const choice = <K extends "format" | "style" | "template" | "tone">(key: K, label: string, options: readonly (readonly [CreatorSettings[K], string])[]) => (
    <div role="radiogroup" aria-label={label} className="tl-pg-chips"><b>{label}</b>
      {options.map(([value, text]) => <button key={value} type="button" role="radio" className="tl-pg-chip" aria-checked={draft[key] === value} onClick={() => set({ [key]: value })}>{text}</button>)}
    </div>
  );

  return (
    <section className="tl-pg-settings" aria-label={s.title}>
      <div className="tl-pg-chips" role="group" aria-label={s.platforms}><b>{s.platforms}</b>
        {(Object.keys(platforms) as Platform[]).map((p) => <button key={p} type="button" className="tl-pg-chip" aria-pressed={draft.platforms.includes(p)} onClick={() => toggle(p)}>{platforms[p].name}</button>)}
        <p className="tl-pg-hint">{s.platformsHint}</p>
      </div>
      {choice("format", s.format, s.formats)}
      <p className="tl-pg-hint">{s.formatHint}</p>
      {choice("template", s.template, t.templates)}
      <p className="tl-pg-hint">{s.templateHint}</p>
      {choice("style", s.style, t.styles)}
      {choice("tone", s.tone, t.tones)}
      <div className="tl-pg-auto">
        <span><b>{s.auto}</b><span className="tl-pg-hint">{gemini ? s.autoHint : s.autoNoKey}</span></span>
        <button type="button" role="switch" aria-checked={draft.auto} aria-label={s.auto} className="tl-ar-switch" disabled={!gemini && !draft.auto} onClick={() => set({ auto: !draft.auto })}><span /></button>
      </div>
      {draft.auto && !saved.auto ? <p className="tl-dq-notice tl-dq-notice-warn" role="status">{s.autoWarning}</p> : null}
      <div className="tl-pg-actions">
        <button type="button" className="tl-btn tl-btn-solid" disabled={!dirty || !draft.platforms.length || busy} aria-busy={busy} onClick={() => onSave(draft)}>{s.save}</button>
      </div>
    </section>
  );
}
