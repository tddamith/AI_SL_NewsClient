#!/usr/bin/env bash
#
# Deploy creditcardoffers.lk (Next.js) to the server.
#
#   ./deploy.sh              type-check, build here, upload, restart on the server
#   ./deploy.sh --no-build   upload and restart the build that is already in .next
#
# Override with environment variables: SERVER, APP_DIR, APP_NAME, PORT.
#
# How it works: the app is a Node server (API routes, server rendering), not static files. It is built on this
# machine, only what `next start` needs is uploaded, and PM2 keeps it running on 127.0.0.1:$PORT. nginx must proxy
# creditcardoffers.lk to that port.
#
# One-time server setup (this script does not do these):
#   - Node.js 20+
#   - nginx proxy_pass to http://127.0.0.1:$PORT
#   - $APP_DIR/.env.production.local with API_BASE_URL, INTERNAL_API_KEY, NEXT_PUBLIC_SITE_URL (see .env.example).
#     This script never uploads, changes or deletes .env files.
#
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

SERVER="${SERVER:-root@139.59.115.140}"
APP_DIR="${APP_DIR:-/var/www/html/sinhala.getbuzzwhy.com}"
APP_NAME="${APP_NAME:-sinhala-getbuzzwhy}"
PORT="${PORT:-3007}"  # 3000/3005 are taken by other sites on this shared box (creditcardoffers, tidypin)

BUILD=1
for arg in "$@"; do
  case "$arg" in
    --no-build) BUILD=0 ;;
    -h|--help) sed -n '2,19p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Unknown option: $arg (try --help)" >&2; exit 2 ;;
  esac
done

step() { printf '\n==> %s\n' "$*"; }
fail() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

# ---------------------------------------------------------------- build (local)
if [[ $BUILD -eq 1 ]]; then
  step "Installing local dependencies if needed"
  [[ -d node_modules ]] || npm ci

  step "Type-checking"
  npx tsc --noEmit

  step "Building (NEXT_PUBLIC_* values are fixed here, at build time)"
  npm run build
fi
[[ -f .next/BUILD_ID ]] || fail "No build found (.next/BUILD_ID). Run without --no-build."

# ---------------------------------------------------------------- upload
step "Uploading to $SERVER:$APP_DIR"
ssh "$SERVER" "mkdir -p '$APP_DIR'"

PATHS=(.next package.json package-lock.json)
[[ -d public ]] && PATHS+=(public)
for f in next.config.ts next.config.js next.config.mjs next.config.cjs; do
  [[ -f "$f" ]] && PATHS+=("$f")
done

# .next/dev (dev-server output, GBs) and .next/cache are not needed to run the site.
rsync -az --no-owner --no-group --delete --progress \
  --exclude='.env*' \
  --exclude='node_modules' \
  --exclude='.next/dev' \
  --exclude='.next/cache' \
  --exclude='.next/types' \
  --exclude='.next/diagnostics' \
  --exclude='.next/trace*' \
  "${PATHS[@]}" "$SERVER:$APP_DIR/"

ssh "$SERVER" "test -f '$APP_DIR/.next/BUILD_ID'" || fail "Upload failed: .next/BUILD_ID is missing on the server."

# ---------------------------------------------------------------- install + restart (server)
step "Installing dependencies and restarting on the server"
ssh "$SERVER" bash -s -- "$APP_DIR" "$APP_NAME" "$PORT" <<'REMOTE'
set -euo pipefail
APP_DIR="$1"; APP_NAME="$2"; PORT="$3"
cd "$APP_DIR"

# Reinstall only when the lock file changed (or node_modules is gone).
NEW_SHA="$(sha256sum package-lock.json | awk '{print $1}')"
if [[ "$NEW_SHA" != "$(cat .lock.sha 2>/dev/null || true)" || ! -d node_modules ]]; then
  npm ci --no-audit --no-fund
  echo "$NEW_SHA" > .lock.sha
fi

command -v pm2 >/dev/null 2>&1 || npm install --global pm2

# Folder the running PM2 app was started from ("" when not running). A reload keeps that folder, so if it differs
# from APP_DIR the app is recreated here.
RUN_DIR="$(pm2 jlist 2>/dev/null | node -e '
let d = "";
process.stdin.on("data", c => d += c).on("end", () => {
  try { const a = JSON.parse(d).find(x => x.name === process.argv[1]); console.log(a ? a.pm2_env.pm_cwd : ""); }
  catch { console.log(""); }
});' "$APP_NAME")"

if [[ "$RUN_DIR" == "$APP_DIR" ]]; then
  pm2 reload "$APP_NAME" --update-env
else
  [[ -z "$RUN_DIR" ]] || pm2 delete "$APP_NAME"
  pm2 start npm --name "$APP_NAME" -- start -- -p "$PORT"
  pm2 save
  pm2 startup systemd -u root --hp /root >/dev/null 2>&1 || true   # start again after a server reboot
fi

# Health check: the app must answer on its port.
code=""
for _ in 1 2 3 4 5 6 7 8 9 10; do
  code="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/" || true)"
  [[ "$code" == "200" ]] && { echo "App answers 200 on 127.0.0.1:$PORT"; break; }
  sleep 2
done
if [[ "$code" != "200" ]]; then
  echo "App did not answer 200 (last status: $code). Recent logs:" >&2
  pm2 logs "$APP_NAME" --lines 20 --nostream --no-color >&2 || true
  exit 1
fi

[[ -f .env.production.local || -f .env.local || -f .env ]] \
  || echo "WARNING: no .env.production.local in $APP_DIR. The API address and key are not set." >&2
REMOTE

step "Done: https://sinhala.getbuzzwhy.com"
