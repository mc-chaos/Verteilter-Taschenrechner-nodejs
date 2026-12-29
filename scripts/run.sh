#!/usr/bin/env bash
# Linting: shellcheck -x scripts/run.sh
# Testing: bash -n scripts/run.sh
#
# Vier-Prozess-Stack (ADR-002/ADR-016/ADR-018, docs/architecture.md):
#   1) PostgreSQL — rootless Podman, Unix-Socket/Trust, keine Passwoerter.
#   2) Mosquitto  — rootless Podman, 1883, anonym (config/mosquitto.conf).
#   3) Backend    — Host-Prozess, gRPC auf 8151 (tsx).
#   4) Frontend   — Host-Prozess, HTTPS auf 8150 ueber createFrontendHttpsApp.
# Das Frontend darf kein rejectUnauthorized:false verwenden; die DB-Verbindung
# laeuft ohne Passwort ueber den projektlokalen Unix-Socket (AGENTS.md §2).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=lib.sh
# shellcheck disable=SC1091
source "$SCRIPT_DIR/lib.sh"

reject_pg_credentials

ROOT="$(repo_root)"
RUNTIME_DIR="${RUNTIME_DIR:-$ROOT/tmp}"
PG_CONTAINER="${PG_CONTAINER:-taschenrechner-postgres}"
MQ_CONTAINER="${MQ_CONTAINER:-taschenrechner-mosquitto}"
BACKEND_PORT="${BACKEND_PORT:-8151}"
FRONTEND_PORT="${FRONTEND_PORT:-8150}"
MQTT_PORT="${MQTT_PORT:-1883}"
BACKEND_ENTRY="${BACKEND_ENTRY:-src/backend/src/start.ts}"
FRONTEND_ENTRY="${FRONTEND_ENTRY:-src/frontend/src/start.ts}"

command -v podman >/dev/null 2>&1 || { echo "run: podman fehlt." >&2; exit 1; }
command -v npx >/dev/null 2>&1 || { echo "run: npx fehlt." >&2; exit 1; }

mkdir -p "$RUNTIME_DIR/postgres" "$RUNTIME_DIR/pgsocket" "$RUNTIME_DIR/mosquitto"

# 1) PostgreSQL: Unix-Socket (Trust) im projektlokalen Socket-Verzeichnis.
podman run -d --rm --name "$PG_CONTAINER" \
  -e POSTGRES_DB=taschenrechner \
  -e POSTGRES_HOST_AUTH_METHOD=trust \
  -v "$ROOT/config/pg_hba.conf:/etc/postgresql/pg_hba.conf:Z" \
  -v "$RUNTIME_DIR/postgres:/var/lib/postgresql/data:Z" \
  -v "$RUNTIME_DIR/pgsocket:/var/run/postgresql:Z" \
  docker.io/library/postgres:17

# 2) Mosquitto: nur Loopback, Port 1883, anonym (config/mosquitto.conf).
podman run -d --rm --name "$MQ_CONTAINER" \
  -p "127.0.0.1:${MQTT_PORT}:1883" \
  -v "$ROOT/config/mosquitto.conf:/mosquitto/config/mosquitto.conf:Z" \
  docker.io/library/eclipse-mosquitto:2

# 3+4) Migration, Seeds und die beiden Host-Prozesse (tsx).
"$SCRIPT_DIR/db-migrate.sh"
"$SCRIPT_DIR/seed-users.sh"

export TLS_CERT_PATH="${TLS_CERT_PATH:-$ROOT/config/tls/dev.crt}"
export TLS_KEY_PATH="${TLS_KEY_PATH:-$ROOT/config/tls/dev-key}"
export BACKEND_PORT FRONTEND_PORT

npx tsx "$ROOT/$BACKEND_ENTRY" &
backend_pid=$!

npx tsx "$ROOT/$FRONTEND_ENTRY" &
frontend_pid=$!

trap 'kill "$backend_pid" "$frontend_pid" 2>/dev/null || true' INT TERM

wait
