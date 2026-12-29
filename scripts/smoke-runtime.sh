#!/usr/bin/env bash
# Linting: shellcheck -x scripts/smoke-runtime.sh
# Testing: bash -n scripts/smoke-runtime.sh
#
# Smoke-Test fuer den laufenden Vier-Prozess-Stack (ADR-002/016/018):
# HTTPS-WebUI auf 8150, MQTT-Broker auf 1883 und PostgreSQL ueber den
# Unix-Socket. Fehlende Werkzeuge werden als Warnung gemeldet; Exit 0,
# wenn alle verfuegbaren Pruefungen bestehen.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=lib.sh
# shellcheck disable=SC1091
source "$SCRIPT_DIR/lib.sh"

BASE_URL="${BASE_URL:-https://localhost:8150}"
PG_CONTAINER="${PG_CONTAINER:-taschenrechner-postgres}"
MQTT_PORT="${MQTT_PORT:-1883}"

failures=0

check() {
  local name="$1" status="$2"
  if [[ "$status" -eq 0 ]]; then
    echo "[ok]   $name"
  else
    echo "[fail] $name"
    failures=$((failures + 1))
  fi
}

# 1) HTTPS-WebUI auf Port 8150 (selbstsigniertes Zertifikat, daher -k).
if command -v curl >/dev/null 2>&1; then
  curl -skf "$BASE_URL/" >/dev/null 2>&1
  check "HTTPS-WebUI ($BASE_URL)" "$?"
else
  echo "[warn] curl fehlt — HTTPS-WebUI nicht geprueft"
fi

# 2) Mosquitto auf 1883.
if command -v nc >/dev/null 2>&1; then
  nc -z 127.0.0.1 "$MQTT_PORT" >/dev/null 2>&1
  check "MQTT-Broker (1883)" "$?"
else
  echo "[warn] nc fehlt — MQTT-Broker nicht geprueft"
fi

# 3) PostgreSQL ueber den Unix-Socket (psql im Container).
if command -v podman >/dev/null 2>&1; then
  podman exec "$PG_CONTAINER" psql -c 'SELECT 1;' >/dev/null 2>&1
  check "PostgreSQL (Unix-Socket via psql)" "$?"
else
  echo "[warn] podman fehlt — PostgreSQL nicht geprueft"
fi

echo "smoke-runtime: $failures Fehler."
[[ "$failures" -eq 0 ]]
