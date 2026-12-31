"use server";

import { cookies } from "next/headers";
import { platforms, type Platform } from "@/content/distribution";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { distributionCall, type Account, type AccountsData, type ConnectResult } from "@/lib/distribution";

/**
 * Connected accounts actions. Each re-checks access, validates input, calls the API with the admin's session
 * (the API checks it too) and returns the refreshed account list next to the action's own result.
 */
type Fail = { ok: false; status: number; detail: string };
export type AccountsResult<R = null> = { ok: true; data: AccountsData; result: R } | Fail;

const ID = /^[0-9a-f]{1,32}$/;
const fail = (status: number, detail: string): Fail => ({ ok: false, status, detail });

async function allowed(): Promise<Fail | null> {
  if (!dashboardEnabled()) return fail(404, "Not found");
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) return fail(401, "Sign in again to manage accounts.");
  return null;
}

async function withList<R>(r: { ok: true; data: R } | Fail): Promise<AccountsResult<R>> {
  if (!r.ok) return r;
  const list = await distributionCall<AccountsData>("GET", "accounts");
  return list.ok ? { ok: true, data: list.data, result: r.data } : list;
}

/** Only ever send the browser to an https platform page. */
function safeAuthorize(r: ConnectResult): ConnectResult {
  if (r.status !== "ok") return r;
  try {
    return r.authorize_url && new URL(r.authorize_url).protocol === "https:" ? r : { status: "not_configured", detail: "The platform returned an unexpected sign-in address." };
  } catch {
    return { status: "not_configured", detail: "The platform returned an unexpected sign-in address." };
  }
}

/** Facebook and X only (docs/distribution.md). */
const CONNECTABLE: Platform[] = ["facebook", "x"];

export async function connectAccount(platform: Platform, workspace: string): Promise<AccountsResult<ConnectResult>> {
  const denied = await allowed();
  if (denied) return denied;
  if (!(platform in platforms) || !CONNECTABLE.includes(platform)) return fail(422, "Unknown platform");
  const ws = workspace.trim().slice(0, 60) || "Worldwide";
  const r = await distributionCall<ConnectResult>("POST", "accounts/connect", { platform, workspace: ws });
  return withList(r.ok ? { ok: true, data: safeAuthorize(r.data) } : r);
}

export async function reconnectAccount(id: string): Promise<AccountsResult<ConnectResult>> {
  const denied = await allowed();
  if (denied) return denied;
  if (!ID.test(id)) return fail(422, "Unknown account");
  const r = await distributionCall<ConnectResult>("POST", `accounts/${id}/reconnect`);
  return withList(r.ok ? { ok: true, data: safeAuthorize(r.data) } : r);
}

export async function syncAccount(id: string): Promise<AccountsResult<{ result: "ok" | "reconnect_needed" | "platform_error"; account: Account }>> {
  const denied = await allowed();
  if (denied) return denied;
  if (!ID.test(id)) return fail(422, "Unknown account");
  return withList(await distributionCall("POST", `accounts/${id}/sync`));
}

export async function setWorkspace(id: string, workspace: string): Promise<AccountsResult<Account>> {
  const denied = await allowed();
  if (denied) return denied;
  const ws = workspace.trim();
  if (!ID.test(id)) return fail(422, "Unknown account");
  if (!ws || ws.length > 60) return fail(422, "Workspace needs 1 to 60 characters.");
  return withList(await distributionCall<Account>("PATCH", `accounts/${id}`, { workspace: ws }));
}

export async function disconnectAccount(id: string): Promise<AccountsResult<{ deleted: boolean; revoked_at_platform: boolean }>> {
  const denied = await allowed();
  if (denied) return denied;
  if (!ID.test(id)) return fail(422, "Unknown account");
  return withList(await distributionCall("DELETE", `accounts/${id}`));
}
