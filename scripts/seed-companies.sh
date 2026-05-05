#!/bin/sh
set -e

MARKER="/paperclip/instances/default/.seed-complete"
SEED_DIR="/paperclip/seed-packages"
SERVER_CMD="node --import ./server/node_modules/tsx/dist/loader.mjs server/dist/index.js"
API_URL="http://127.0.0.1:3100"
PG_SOCKET="/tmp"
PG_PORT=54329
PG_USER="paperclip"
PG_PASS="paperclip"
PG_DB="paperclip"
PG_MODULE="/paperclip/.npm/_npx/43414d9b790239bb/node_modules/pg"

if [ -f "$MARKER" ]; then
  echo "[seed] Already seeded. Skipping."
  exit 0
fi

if [ ! -d "$SEED_DIR" ]; then
  echo "[seed] No seed-packages directory found. Skipping."
  exit 0
fi

packages=$(find "$SEED_DIR" -maxdepth 2 -name "COMPANY.md" -type f 2>/dev/null)
if [ -z "$packages" ]; then
  echo "[seed] No company packages found in $SEED_DIR. Skipping."
  exit 0
fi

echo "[seed] Starting temporary server in local_trusted mode..."
cd /app
PAPERCLIP_DEPLOYMENT_MODE=local_trusted \
  PAPERCLIP_BIND=loopback \
  HOST=127.0.0.1 \
  $SERVER_CMD &
SERVER_PID=$!

echo "[seed] Waiting for API to become healthy (PID $SERVER_PID)..."
elapsed=0
until curl -sf "$API_URL/api/health" > /dev/null 2>&1; do
  elapsed=$((elapsed + 2))
  if [ $elapsed -ge 120 ]; then
    echo "[seed] ERROR: API did not become healthy within 120s. Aborting."
    kill $SERVER_PID 2>/dev/null || true
    exit 1
  fi
  sleep 2
done
echo "[seed] API is healthy."

imported=0
failed=0

for pkg_company_md in $packages; do
  pkg_dir=$(dirname "$pkg_company_md")
  name=$(basename "$pkg_dir")
  echo "[seed] Importing $name..."
  if npx paperclipai company import "$pkg_dir" --yes --paperclip-url "$API_URL" 2>&1; then
    echo "[seed] Successfully imported $name."
    imported=$((imported + 1))
  else
    echo "[seed] WARNING: Failed to import $name."
    failed=$((failed + 1))
  fi
done

echo "[seed] Import complete: $imported succeeded, $failed failed."

if [ "${SEED_AUTO_APPROVE:-true}" = "true" ]; then
  echo "[seed] Auto-approving pending agents..."
  if [ -d "$PG_MODULE" ]; then
    node -e "
      const pg = require('$PG_MODULE');
      const client = new pg.Client({
        host: '$PG_SOCKET',
        port: $PG_PORT,
        database: '$PG_DB',
        user: '$PG_USER',
        password: '$PG_PASS'
      });
      client.connect()
        .then(() => client.query(\"UPDATE agents SET status = 'idle', updated_at = NOW() WHERE status = 'pending_approval'\"))
        .then(r => {
          console.log('[seed] Approved ' + r.rowCount + ' agents.');
          return client.end();
        })
        .catch(e => {
          console.error('[seed] WARNING: Agent approval failed:', e.message);
          client.end();
        });
    "
  else
    echo "[seed] WARNING: pg module not found at $PG_MODULE. Agents remain pending_approval."
    echo "[seed] Approve them manually via the Paperclip UI."
  fi
fi

echo "[seed] Stopping temporary server..."
kill $SERVER_PID 2>/dev/null || true
wait $SERVER_PID 2>/dev/null || true

date -u > "$MARKER"
echo "[seed] Seeding complete. Marker written to $MARKER."
