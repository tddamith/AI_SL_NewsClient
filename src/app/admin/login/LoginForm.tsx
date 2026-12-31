"use client";

import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { login as t } from "@/content/login";
import { signIn, type LoginState } from "./actions";

const START: LoginState = {};

function Steps({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, START);
  const [remember, setRemember] = useState(true);

  return (
    <form action={action} className="tl-login-form">
      <h2 className="tl-login-title">{t.codeTitle}</h2>
      <input type="hidden" name="next" value={next} />
      <div className="tl-login-field">
        <label htmlFor="username" className="tl-login-labeltext">{t.username}</label>
        <input id="username" className="tl-input" name="username" type="text" autoComplete="username" required autoFocus aria-invalid={Boolean(state.error)} />
      </div>
      <div className="tl-login-field">
        <label htmlFor="password" className="tl-login-labeltext">{t.password}</label>
        <input id="password" className="tl-input" name="password" type="password" autoComplete="current-password" required aria-invalid={Boolean(state.error)} />
      </div>
      <label className="tl-dash-check"><input type="checkbox" name="remember" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> {t.remember}</label>
      {state.error ? <p className="tl-login-error" role="alert">{state.error}</p> : null}
      <button type="submit" className="tl-btn tl-btn-solid tl-btn-full" disabled={pending}>{pending ? t.checking : t.send}</button>
    </form>
  );
}

export function LoginForm() {
  const next = useSearchParams().get("next") ?? "";
  return <Steps next={next} />;
}
