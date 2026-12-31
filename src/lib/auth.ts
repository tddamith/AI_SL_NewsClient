/**
 * Admin sign-in. Hardcoded single username/password — no backend call, no TOTP, no email.
 * The browser only ever holds an opaque session marker in an httpOnly cookie; the cookie's
 * own maxAge (set at sign-in) is what makes a session expire, there is no server-side store.
 */
export const SESSION_COOKIE = "bw_admin";

// Change these to set your own credentials. Local/dev tool only — not a secret store.
export const ADMIN_USERNAME = "admin";
export const ADMIN_PASSWORD = "Trendline#2026";

/** The cookie value a signed-in session carries. Not the password — never put the password itself in a cookie. */
export const SESSION_VALUE = "bw_admin_session_ea29f6c1";

/** No API at all: the admin screens show invented data (lib/sample-admin.ts) with a notice. Setting the API address or its key ends this. */
export const adminSample = () => !(process.env.PUBLIC_API_URL || process.env.TRENDS_BACKEND_URL || process.env.TRENDS_BACKEND_API_KEY);
/** Sample screens hold nothing private, so ADMIN_SAMPLE=1 may open them on a production build (a demo). It does nothing once an API is set. */
const sampleOpen = () => adminSample() && process.env.ADMIN_SAMPLE === "1";

/** The one rule for admin access: the session cookie must carry the exact marker set at sign-in. */
export async function accessAllowed(sessionToken: string | undefined): Promise<boolean> {
  return sessionToken === SESSION_VALUE || sampleOpen();
}
