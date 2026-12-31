# Admin sign-in (`/admin/login`)

**Current sign-in (2026-12-29): hardcoded username/password, checked entirely on this site's server — no backend API call, no email, no TOTP.**
This replaced the earlier API-backed email+authenticator flow, which was dropped for simplicity.

## Set up
Credentials live in `src/lib/auth.ts`: `ADMIN_USERNAME`, `ADMIN_PASSWORD`. Edit them directly in that file to change the login. There is
no `.env` variable for this — it's a constant in source, so treat the repo itself as sensitive if you keep a real password there.

On the server also build with `ENABLE_DASHBOARD=1` (build time and runtime; `deploy.sh` sets both, a plain `npm run build` does not and
`/admin/login` is then a 404), serve over **HTTPS** (the cookie is `Secure`), and have nginx pass `Host` and `X-Real-IP`.

## Rules
| Situation | Result |
|---|---|
| Signed in (cookie carries the current `SESSION_VALUE`) | Allowed |
| Not signed in | Pages redirect to `/admin/login`; `/api/dashboard/*` returns 401 |
| No API configured (`adminSample()`) | Open, shows sample data, no sign-in needed |

- Sessions: a fixed marker string in an httpOnly cookie; the cookie's own `maxAge` is what makes a session expire — 8 hours, or 30 days
  with "keep me signed in". There is no server-side session store or revocation; signing out just deletes the cookie.
- No lockout, no rate limiting, no brute-force protection. Acceptable for a local/single-operator tool behind its own network; reconsider
  before exposing this publicly.
- **Reset**: just change `ADMIN_PASSWORD` (and redeploy). Existing sessions aren't individually revoked, but changing `SESSION_VALUE` too
  invalidates all of them immediately.

## Files
`src/lib/auth.ts` (credentials + session check) · `src/proxy.ts` (gate) · `src/app/admin/login/` · `src/content/login.ts`. A new admin
route outside `/dashboard` must be added to the proxy matcher; server code that renders private data should also call `await accessAllowed`.
