"use client";

import { useState } from "react";
import { Button } from "./Button";
import type { SubscribeFormProps } from "./types";

export function SubscribeForm({ title = "දිනපතා සාරාංශය", text = "වැඩිපුරම සොයන පුවත්, සෑම උදෑසනකම ඔබේ ඊමේල් වෙත.", cta = "ලියාපදිංචි වන්න", doneText = "You are on the list. Check your inbox to confirm.", id = "tl-sub-email", onSubscribe }: SubscribeFormProps) {
  const [done, setDone] = useState(false);
  return (
    <form className="tl-sub" onSubmit={(e) => { e.preventDefault(); onSubscribe?.(String(new FormData(e.currentTarget).get("email") ?? "")); setDone(true); }}>
      <h3 className="tl-sub-title">{title}</h3>
      <p className="tl-sub-text">{text}</p>
      {done ? <p className="tl-sub-done" role="status">{doneText}</p> : (
        <>
          <label className="tl-sub-label" htmlFor={id}>ඊමේල් ලිපිනය</label>
          <input className="tl-input" id={id} name="email" type="email" required placeholder="you@example.com" autoComplete="email" />
          <Button variant="solid" type="submit" full>{cta}</Button>
        </>
      )}
    </form>
  );
}
