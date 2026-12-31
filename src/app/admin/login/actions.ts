"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { login as t } from "@/content/login";
import { ADMIN_PASSWORD, ADMIN_USERNAME, SESSION_COOKIE, SESSION_VALUE } from "@/lib/auth";

export interface LoginState { error?: string }

const SESSION_SHORT_SECONDS = 8 * 3600;
const SESSION_REMEMBER_SECONDS = 30 * 24 * 3600;

const cookieOptions = (maxAge: number) => ({ httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge });

/** Only ever return to an admin page on this site. */
const safeNext = (value: string) => (/^\/dashboard(?:[/?]|$)/.test(value) ? value : "/dashboard");

export async function signIn(state: LoginState, form: FormData): Promise<LoginState> {
  const username = String(form.get("username") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) return { error: t.wrongCode };

  const jar = await cookies();
  const remember = form.get("remember") === "on";
  jar.set(SESSION_COOKIE, SESSION_VALUE, cookieOptions(remember ? SESSION_REMEMBER_SECONDS : SESSION_SHORT_SECONDS));
  redirect(safeNext(String(form.get("next") ?? "")));
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/admin/login");
}
