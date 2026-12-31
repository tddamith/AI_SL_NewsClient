"use server";

import { cookies } from "next/headers";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { distributionCall, type QueueData } from "@/lib/distribution";

/**
 * Publishing queue actions. Each one re-checks access, calls the API with the admin's session and returns the refreshed queue
 * (every queue endpoint answers with the full page data). Inputs are validated here as well as by the API.
 */
export type QueueResult = { ok: true; data: QueueData } | { ok: false; status: number; detail: string };
/** `repeat`: Retry with an already-used key (nothing was sent twice). */
export type RowResult = { ok: true; data: QueueData; gemini?: boolean; repeat?: boolean } | { ok: false; status: number; detail: string };

async function call(method: "POST" | "PUT", path: string, body?: unknown): Promise<QueueResult> {
  if (!dashboardEnabled()) return { ok: false, status: 404, detail: "Not found" };
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, status: 401, detail: "Sign in again to change the queue." };
  return distributionCall<QueueData>(method, `queue/${path}`, body);
}

const ID = /^[A-Za-z0-9_-]{1,64}$/;

export async function setPaused(paused: boolean): Promise<QueueResult> {
  return call("POST", "pause", { paused: paused === true });
}

export async function setCountry(code: string, on: boolean): Promise<QueueResult> {
  if (!/^[A-Z]{2}$/.test(code)) return { ok: false, status: 422, detail: "Unknown country" };
  return call("PUT", `countries/${code}`, { on: on === true });
}

export async function skipItem(id: string): Promise<QueueResult> {
  if (!ID.test(id)) return { ok: false, status: 422, detail: "Unknown queue item" };
  return call("POST", `items/${id}/skip`);
}

/** "Retry" on a failed row: POST /queue/items/{id}/publish-now. `key` is one per click, so a repeated request never posts twice. */
export async function publishNow(id: string, key: string): Promise<RowResult> {
  if (!ID.test(id)) return { ok: false, status: 422, detail: "Unknown queue item" };
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(key)) return { ok: false, status: 422, detail: "Bad request key" };
  return call("POST", `items/${id}/publish-now`, { key }) as Promise<RowResult>;
}

export async function rebuildQueue(): Promise<QueueResult> {
  return call("POST", "rebuild");
}
