"use server";

import { cookies } from "next/headers";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { distributionCall, type CallResult } from "@/lib/distribution";
import type { SocialState } from "@/lib/social-types";

/** Social post actions. Each re-checks access and validates its input; the API re-checks the admin session. */
const ID = /^[a-f0-9]{24}$/;

async function call(method: "GET" | "POST" | "PATCH", id: string, path: string, body?: unknown): Promise<CallResult<SocialState>> {
  if (!dashboardEnabled()) return { ok: false, status: 404, detail: "Not found" };
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, status: 401, detail: "Sign in again to change posts." };
  if (!ID.test(id)) return { ok: false, status: 422, detail: "Unknown article" };
  return distributionCall<SocialState>(method, `social-posts/${id}${path}`, body);
}

export async function loadSocial(id: string) {
  return call("GET", id, "");
}

export async function generateSocial(id: string, instructions: string) {
  return call("POST", id, "/generate", { instructions: String(instructions).slice(0, 500) });
}

export async function saveSocial(id: string, caption: string, hashtags: string) {
  return call("PATCH", id, "", { caption: String(caption).slice(0, 2000), hashtags: String(hashtags).split(/[\s,]+/).filter(Boolean).slice(0, 10) });
}

export async function postSocial(id: string, confirmNotPosted: boolean) {
  return call("POST", id, "/post", { confirm_not_posted: confirmNotPosted === true });
}
