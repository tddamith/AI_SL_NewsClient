import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { distributionCall, type CallbackResult } from "@/lib/distribution";

/**
 * OAuth return for Connected accounts (docs/distribution.md). The platform sends the admin's
 * browser here with `state` (+ `code`, or `error` if the admin cancelled); this re-checks the
 * admin session, forwards the three to `POST /oauth/callback`, and redirects to the accounts
 * page with `?connect=<status>&n=…` for the page to show as one notice.
 */
export async function GET(req: Request) {
  const base = new URL("/dashboard/distribution/accounts", req.url);
  const back = (connect: string, extra?: Record<string, string>) => {
    base.searchParams.set("connect", connect);
    for (const [k, v] of Object.entries(extra ?? {})) base.searchParams.set(k, v);
    return NextResponse.redirect(base);
  };

  if (!dashboardEnabled()) return NextResponse.redirect(new URL("/", req.url));
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) return NextResponse.redirect(new URL("/admin/login", req.url));

  const url = new URL(req.url);
  const state = url.searchParams.get("state") ?? "";
  const code = url.searchParams.get("code") ?? "";
  const error = url.searchParams.get("error") ?? "";
  if (!state) return back("api_error");

  const r = await distributionCall<CallbackResult>("POST", "oauth/callback", { state, code, error });
  if (!r.ok) return back("api_error", r.detail ? { detail: r.detail } : {});
  const { status, accounts, reconnected, detail } = r.data;
  if (status === "ok") return back("ok", { n: String(accounts.length), ...(reconnected === false ? { reconnected: "no" } : {}) });
  return back(status, detail ? { detail } : {});
}
