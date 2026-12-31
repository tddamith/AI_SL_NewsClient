"use server";

import { cookies } from "next/headers";
import { rules as r } from "@/content/distribution";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";
import { dashboardEnabled } from "@/lib/dashboard-access";
import { distributionCall, type QueueData } from "@/lib/distribution";

export type PaceResult = { ok: true; rules: QueueData["rules"]; today: number } | { ok: false; status: number; detail: string };

/** Posting pace and daily limit (Automation rules → Limits and timing): PUT /api/v1/distribution/queue/rules. The queue is rebuilt with it right away. */
export async function savePace(gapMinutes: number, perHour: number, maxPerDay: number): Promise<PaceResult> {
  if (!dashboardEnabled()) return { ok: false, status: 404, detail: "Not found" };
  if (!(await accessAllowed((await cookies()).get(SESSION_COOKIE)?.value))) return { ok: false, status: 401, detail: "Sign in again to change the rules." };
  if (!(r.gapOptions as readonly number[]).includes(gapMinutes)) return { ok: false, status: 422, detail: "Pick a gap from the list." };
  if (!Number.isInteger(perHour) || perHour < 1 || perHour * gapMinutes > 60) return { ok: false, status: 422, detail: r.paceTooMuch(Math.floor(60 / gapMinutes)) };
  if (!Number.isInteger(maxPerDay) || maxPerDay < 0 || maxPerDay > 200) return { ok: false, status: 422, detail: "Maximum posts per day must be 0 (no limit) to 200." };
  const res = await distributionCall<QueueData>("PUT", "queue/rules", { gap_minutes: gapMinutes, per_hour: perHour, max_per_day: maxPerDay });
  return res.ok ? { ok: true, rules: res.data.rules, today: res.data.autopilot.posts_today } : res;
}
