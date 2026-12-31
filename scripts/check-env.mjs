// npm run check:env : what is missing or wrong in the production settings, before anything is deployed.
// Checks .env.deploy. Never prints a value.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const file = path.join(root, ".env.deploy");
const errors = [], warnings = [];

async function web() {
  if (!existsSync(file)) return errors.push("No .env.deploy. Copy .env.example to .env.deploy and fill it in (no comments after values).");
  const env = {};
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (!m) continue;
    if (/\s#/.test(m[2])) errors.push(`${m[1]}: remove the comment after the value.`);
    env[m[1]] = m[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  const url = (env.TRENDS_BACKEND_URL || "").replace(/\/$/, "");
  if (!url) return errors.push("TRENDS_BACKEND_URL is missing: the site would show its sample stories.");
  if (!url.startsWith("https://") || /localhost|127\.0\.0\.1/.test(url)) errors.push("TRENDS_BACKEND_URL must be the live https address.");
  if (!env.SHARED_SECRET && !env.REVALIDATE_SECRET) warnings.push("SHARED_SECRET is empty: published pages refresh only after a few minutes.");
  const key = env.TRENDS_BACKEND_API_KEY;
  if (!key) return errors.push("TRENDS_BACKEND_API_KEY is missing: nobody can sign in.");
  if (errors.length) return;
  try {
    const res = await fetch(`${url}/api/v1/admin-auth/session`, {
      method: "POST", body: '{"token":""}', signal: AbortSignal.timeout(20_000), headers: { "x-api-key": key, "content-type": "application/json" },
    });
    if (res.status === 401) errors.push("TRENDS_BACKEND_API_KEY is not accepted by the API.");
    else if (res.status === 403) errors.push("TRENDS_BACKEND_API_KEY lacks the admin:auth scope.");
    else if (!res.ok) errors.push(`The API answered ${res.status} to the sign-in check.`);
    else if (!(await res.json()).configured) warnings.push("The API has no sign-in set up: check ADMIN_EMAIL, ADMIN_TOTP_SECRET and AUTH_SECRET there.");
  } catch {
    errors.push("Could not reach the API at TRENDS_BACKEND_URL.");
  }
}

await web();
console.log("Website (.env.deploy)");
for (const e of errors) console.log(`  ✕ ${e}`);
for (const w of warnings) console.log(`  ! ${w}`);
if (!errors.length && !warnings.length) console.log("  ✓ ready");

process.exit(errors.length ? 1 : 0);
