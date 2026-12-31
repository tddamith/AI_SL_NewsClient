"use client";

import { useState } from "react";
import { site } from "@/config/site";
import { Icon } from "./Icon";

/** The lead story's share icon (HeroCard) — previously had no click handler at all. Native share sheet where supported, clipboard otherwise. */
export function ShareButton({ title, href }: { title: string; href: string }) {
  const [copied, setCopied] = useState(false);
  const url = href.startsWith("http") ? href : `${site.url}${href}`;

  const onClick = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        /* cancelled: no error state needed */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable: nothing more we can do without a dialog */
    }
  };

  return (
    <button type="button" className="tl-share" aria-label={copied ? "සබැඳිය පිටපත් විය" : "මෙම පුවත බෙදාගන්න"} onClick={onClick}>
      <Icon name="share" size={20} />
      {copied ? <span className="tl-share-copied" role="status">පිටපත් විය</span> : null}
    </button>
  );
}
