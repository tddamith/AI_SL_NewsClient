"use client";

import { useEffect, useState } from "react";

/**
 * Page scroll state for sticky bars. One passive scroll listener, throttled to one read per animation frame.
 * isScrolled: past `threshold` px. isHidden: scrolling down past `hideAfter` px (shown again on any scroll up); never hidden when hideAfter is 0.
 */
export function useScrollState({ threshold = 8, hideAfter = 200 }: { threshold?: number; hideAfter?: number } = {}) {
  const [state, setState] = useState({ isScrolled: false, isHidden: false });

  useEffect(() => {
    let lastY = window.scrollY, frame = 0;
    const read = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY), delta = y - lastY;
      lastY = y;
      setState((s) => {
        const isScrolled = y > threshold;
        // Ignore tiny jitters so the bar doesn't flicker on trackpads.
        const isHidden = hideAfter > 0 && y > hideAfter ? (Math.abs(delta) < 4 ? s.isHidden : delta > 0) : false;
        return s.isScrolled === isScrolled && s.isHidden === isHidden ? s : { isScrolled, isHidden };
      });
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); if (frame) cancelAnimationFrame(frame); };
  }, [threshold, hideAfter]);

  return state;
}
