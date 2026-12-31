"use client";

import Link from "next/link";
import { useState } from "react";
import { overview } from "@/content/distribution";

const g = overview.setup;

export interface SetupStep { key: string; title: string; text: string; cta: string; href: string; done: boolean; doneText: string }

/** "Set up autopilot in 5 steps" guide on the Social distribution overview. Steps and their done state are worked out on the server from the API; Hide is local. */
export function SetupGuide({ steps }: { steps: SetupStep[] }) {
  const [hidden, setHidden] = useState(false);
  const total = steps.length, done = steps.filter((s) => s.done).length, nextKey = steps.find((s) => !s.done)?.key;
  const progress = g.progress(done, total);

  if (done === total) return <p role="status" className="tl-do-setup-done">{g.complete}</p>;
  if (hidden) return <button type="button" className="tl-dq-link tl-do-setup-show" onClick={() => setHidden(false)}>{g.show(progress)}</button>;

  return (
    <section aria-labelledby="setup-h" className="tl-do-setup">
      <div className="tl-do-setup-intro">
        <span className="tl-do-setup-kicker">{g.kicker}</span>
        <h2 id="setup-h">{g.title}</h2>
        <p>{g.text}</p>
        <div className="tl-do-setup-progress">
          <span>{progress}</span>
          <span className="tl-do-setup-bar" aria-hidden="true"><span style={{ width: `${Math.round((done / total) * 100)}%` }} /></span>
        </div>
        <button type="button" className="tl-dq-link tl-do-setup-hide" onClick={() => setHidden(true)}>{g.hide}</button>
      </div>
      <ol className="tl-do-setup-steps">
        {steps.map((s, i) => {
          const state = s.done ? "done" : s.key === nextKey ? "next" : "later";
          return (
            <li key={s.key} data-state={state}>
              <span className="tl-do-setup-dot" aria-hidden="true">{s.done ? "✓" : i + 1}</span>
              <span className="tl-do-setup-text"><b>{i + 1}. {s.title}</b><span>{s.done ? s.doneText : s.text}</span></span>
              {state === "next" ? <Link href={s.href} className="tl-btn tl-btn-solid">{s.cta}</Link>
                : state === "later" ? <Link href={s.href} className="tl-btn tl-dq-sm">{s.cta}</Link>
                : <Link href={s.href} className="tl-dq-link tl-do-setup-edit">{g.edit}</Link>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
