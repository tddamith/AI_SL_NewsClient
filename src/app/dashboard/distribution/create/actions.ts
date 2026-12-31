"use server";

import { cookies } from "next/headers";
import { platforms } from "@/content/distribution";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { distributionCall, type CreatorData, type CreatorSettings } from "@/lib/distribution";

/** Post creation actions. Each re-checks access, validates its input and returns the refreshed page data. */
export type CreatorResult = { ok: true; data: CreatorData } | { ok: false; status: number; detail: string };

const ID = /^[A-Za-z0-9_-]{1,64}$/;
const STYLES = ["photo", "facts", "brand"], TEMPLATES = ["classic", "headline", "split"], TONES = ["calm", "friendly", "punchy"];
const bad = (detail: string): CreatorResult => ({ ok: false, status: 422, detail });

async function guard(): Promise<CreatorResult | null> {
  if (!dashboardEnabled()) return { ok: false, status: 404, detail: "Not found" };
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, status: 401, detail: "Sign in again to change posts." };
  return null;
}

async function call(method: "POST" | "PATCH", id: string, path: string, body?: unknown): Promise<CreatorResult> {
  const denied = await guard();
  if (denied) return denied;
  if (!ID.test(id)) return bad("Unknown post");
  return distributionCall<CreatorData>(method, `creator/items/${id}${path}`, body);
}

export async function saveSettings(s: CreatorSettings): Promise<CreatorResult> {
  const denied = await guard();
  if (denied) return denied;
  if (!Array.isArray(s.platforms) || !s.platforms.length || !s.platforms.every((p) => Object.hasOwn(platforms, p))) return bad("Choose at least one platform");
  if (!["image", "link"].includes(s.format) || !STYLES.includes(s.style) || !TEMPLATES.includes(s.template) || !TONES.includes(s.tone)) return bad("Unknown setting");
  return distributionCall<CreatorData>("PUT", "creator/settings", { platforms: s.platforms, format: s.format, style: s.style, template: s.template, tone: s.tone, auto: s.auto === true });
}

export async function createPost(id: string, tone?: string): Promise<CreatorResult> {
  if (tone !== undefined && !TONES.includes(tone)) return bad("Unknown tone");
  return call("POST", id, "/generate", tone ? { tone } : {});
}

export async function savePost(id: string, edit: { captions?: Record<string, string>; headline?: string; style?: string }): Promise<CreatorResult> {
  const captions = edit.captions && Object.fromEntries(Object.entries(edit.captions).filter(([p, v]) => p in platforms && typeof v === "string").map(([p, v]) => [p, v.slice(0, 3000)]));
  if (edit.style !== undefined && !STYLES.includes(edit.style)) return bad("Unknown image style");
  return call("PATCH", id, "", { captions, headline: typeof edit.headline === "string" ? edit.headline.slice(0, 70) : undefined, style: edit.style });
}

export async function publishPost(id: string, key: string): Promise<CreatorResult> {
  if (!/^[A-Za-z0-9-]{8,64}$/.test(key)) return bad("Unknown request");
  return call("POST", id, "/publish", { key });
}

export async function postLater(id: string): Promise<CreatorResult> {
  return call("POST", id, "/later");
}

export async function dontPost(id: string): Promise<CreatorResult> {
  return call("POST", id, "/skip");
}
