import { NextResponse, type NextRequest } from "next/server";
import { CATEGORIES, COUNTRIES } from "@/content/public";
import { SESSION_COOKIE, accessAllowed } from "@/lib/auth";

const codes = new Set(COUNTRIES.map((c) => c.code.toLowerCase()));
/** Fixed lists: anything else under these paths does not exist. */
const KNOWN: Record<string, Set<string>> = { category: new Set(CATEGORIES.map((c) => c.slug)), country: codes, trending: new Set([...codes, "worldwide"]) };

/**
 * Sign-in gate for the admin screens and their API proxy. Also answers unknown category and country URLs with HTTP 404:
 * the pages themselves can only show the 404 screen with status 200 once streaming has started.
 */
export async function proxy(request: NextRequest) {
  const [, section, value] = request.nextUrl.pathname.split("/");
  if (KNOWN[section]) return KNOWN[section].has((value ?? "").toLowerCase()) ? NextResponse.next() : NextResponse.rewrite(new URL("/_missing", request.url));
  if (await accessAllowed(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/")) return NextResponse.json({ detail: "Sign in required" }, { status: 401, headers: { "cache-control": "no-store" } });
  const login = new URL("/admin/login", request.url);
  login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = { matcher: ["/dashboard/:path*", "/api/dashboard/:path*", "/category/:slug", "/country/:country", "/trending/:country"] };
