#!/usr/bin/env bash
set -euo pipefail
SCRIPT_NAME="run"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

port_in_use() {
  (echo >/dev/tcp/"$1"/"$2") >/dev/null 2>&1
}

# Ein belegter Port 8080 ist startfatal.
if port_in_use "$LOOPBACK" "$FRONTEND_PORT"; then
  die "Port $FRONTEND_PORT (FRONTEND_PORT) ist bereits belegt — Start abgebrochen."
fi

PIDS=()
cleanup() {
  log "Beendigungssignal empfangen — Grace-Stop (5 s) ..."
  local pid
  for pid in "${PIDS[@]:-}"; do
    kill -TERM "$pid" 2>/dev/null || true
  done
  local _ alive
  for _ in 1 2 3 4 5; do
    alive=0
    for pid in "${PIDS[@]:-}"; do
      kill -0 "$pid" 2>/dev/null && alive=1
    done
    [ "$alive" -eq 0 ] && break
    sleep 1
  done
  for pid in "${PIDS[@]:-}"; do
    kill -KILL "$pid" 2>/dev/null || true
  done
  stop_pg
  stop_mqtt
  log "Aufgeräumt."
}
trap cleanup SIGINT SIGTERM

# Container starten (nicht fatal, falls sie bereits laufen).
if pg_running; then
  log "PostgreSQL läuft bereits."
else
  start_pg
  wait_pg_ready
  log "PostgreSQL bereit (nur Unix-Socket, Trust-Auth)."
fi
if mqtt_running; then
  log "Mosquitto läuft bereits."
else
  start_mqtt
  log "Mosquitto bereit (${LOOPBACK}:1883)."
fi

# Node-Prozesse über npx tsx. Die Einstiegsdateien sind derzeit leere Gerüste
# und enden sofort — das ist erwartet (degradierter Betrieb).
backend_pid=""
frontend_pid=""
if command -v npx >/dev/null 2>&1; then
  npx tsx src/backend/src/index.ts </dev/null &
  backend_pid=$!
  npx tsx src/frontend/src/index.ts </dev/null &
  frontend_pid=$!
  PIDS+=("$backend_pid" "$frontend_pid")
else
  log "WARN: npx fehlt — Backend/Frontend werden nicht gestartet (degradiert)."
fi

log "Supervisor läuft (Backend:$BACKEND_PORT, Frontend:$FRONTEND_PORT, MQTT:${LOOPBACK}:1883)."
log "Beenden mit SIGINT/SIGTERM (Grace 5 s, danach KILL)."

# Vordergrund: auf Signal warten und Degradationen melden.
while :; do
  if [ -n "$backend_pid" ] && ! kill -0 "$backend_pid" 2>/dev/null; then
    wait "$backend_pid" 2>/dev/null || true
    log "WARN: Backend beendet (degradiert: Rechnungen 502/Timeout)."
    backend_pid=""
  fi
  if [ -n "$frontend_pid" ] && ! kill -0 "$frontend_pid" 2>/dev/null; then
    wait "$frontend_pid" 2>/dev/null || true
    log "WARN: Frontend beendet (degradiert: keine WebUI)."
    frontend_pid=""
  fi
  sleep 1
done
