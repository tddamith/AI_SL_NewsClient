"use client";

import { useSyncExternalStore, type MouseEvent } from "react";
import { Icon } from "./Icon";

const KEY = "wt-theme";
const root = () => document.documentElement;

/** Dark if forced with `.dark`, light if forced with `.light`, otherwise the OS setting (matches tokens.css). */
const isDark = () => (root().classList.contains("dark") ? true : root().classList.contains("light") ? false : matchMedia("(prefers-color-scheme: dark)").matches);

function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(root(), { attributes: true, attributeFilter: ["class"] });
  const mq = matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", cb);
  return () => { mo.disconnect(); mq.removeEventListener("change", cb); };
}

function apply(dark: boolean) {
  root().classList.remove("dark", "light");
  root().classList.add(dark ? "dark" : "light");
  try { localStorage.setItem(KEY, dark ? "dark" : "light"); } catch { /* private mode: still works for this visit */ }
}

/** Expanding rings that ride the edge of the reveal, so the change reads as a wave. */
function rings(x: number, y: number, r: number, duration: number) {
  [0, 140].forEach((delay, i) => {
    const el = document.createElement("div");
    el.setAttribute("aria-hidden", "true");
    Object.assign(el.style, { position: "fixed", left: `${x - r}px`, top: `${y - r}px`, width: `${r * 2}px`, height: `${r * 2}px`, borderRadius: "50%", pointerEvents: "none", zIndex: "2147483647", border: `${i ? 2 : 3}px solid var(--tl-trend)`, boxSizing: "border-box" });
    document.body.appendChild(el);
    const a = el.animate([{ transform: "scale(0)", opacity: i ? 0.5 : 0.9 }, { transform: "scale(1)", opacity: 0 }], { duration, delay, easing: "cubic-bezier(.4,0,.2,1)", fill: "both" });
    a.onfinish = () => el.remove();
  });
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function toggle(e: MouseEvent<HTMLButtonElement>) {
    const next = !isDark();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const vt = (document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }).startViewTransition?.bind(document);
    if (!vt || reduce) { apply(next); return; }

    // Wave origin = the button (keyboard clicks have clientX 0, so fall back to the button's centre).
    const b = e.currentTarget.getBoundingClientRect();
    const x = e.clientX || b.left + b.width / 2;
    const y = e.clientY || b.top + b.height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const duration = 900;

    vt(() => apply(next)).ready.then(() => {
      root().animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
      );
      rings(x, y, r, duration);
    }).catch(() => {});
  }

  return (
    <button type="button" className="tl-icon-btn tl-theme-toggle" onClick={toggle} aria-label={dark ? "ආලෝකමත් තේමාව" : "අඳුරු තේමාව"} aria-pressed={dark} suppressHydrationWarning>
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
}
