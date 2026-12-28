#!/usr/bin/env bash
set -euo pipefail
SCRIPT_NAME="run"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

# Sperre gegen Doppelstart: flock auf einer Datei unter der Git-Wurzel.
# Die Sperre hängt am Dateideskriptor 9 dieses Supervisor-Prozesses. Sie wird
# erst freigegeben, wenn der Prozess endet und der Deskriptor dabei schließt.
# Damit das auch bei SIGINT/SIGTERM oder einem Fehler passiert, räumt ein
# EXIT-Trap auf und der Prozess beendet sich anschließend tatsächlich. Der
# Deskriptor wird in den Kindprozessen geschlossen (9>&-), damit ein hart
# beendeter Supervisor die Sperre nicht über seine Kinder weiter hält.
# Ein zweiter Start bricht sofort ab.
RUN_LOCK="${MAIN_ROOT}/tmp/run.lock"
mkdir -p "$(dirname "$RUN_LOCK")"
exec 9>"$RUN_LOCK"
if ! flock -n 9; then
  die "Eine Instanz läuft bereits (Sperre '$RUN_LOCK' ist belegt) — kein Doppelstart."
fi

port_in_use() {
  (echo >/dev/tcp/"$1"/"$2") >/dev/null 2>&1
}

# Ein belegter Frontend-Port ($FRONTEND_PORT) ist startfatal.
if port_in_use "$LOOPBACK" "$FRONTEND_PORT"; then
  die "Port $FRONTEND_PORT (FRONTEND_PORT) ist bereits belegt — Start abgebrochen."
fi

PIDS=()
cleanup() {
  log "Grace-Stop (5 s), danach KILL ..."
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
  # Nur Container abräumen, die dieser Lauf selbst gestartet hat. Fremde,
  # bereits laufende Container werden weder ersetzt noch entfernt.
  if [ "${STARTED_PG:-0}" -eq 1 ]; then
    stop_pg
  else
    log "PostgreSQL wurde nicht von diesem Lauf gestartet — bleibt unangetastet."
  fi
  if [ "${STARTED_MQTT:-0}" -eq 1 ]; then
    stop_mqtt
  else
    log "Mosquitto wurde nicht von diesem Lauf gestartet — bleibt unangetastet."
  fi
  log "Aufgeräumt."
}
# Der EXIT-Trap räumt bei jedem Ende des Prozesses auf — bei SIGINT/SIGTERM
# ebenso wie bei einem Fehler (z. B. `die` nach einem teilweisen
# Container-Start). Die Signal-Traps beenden den Prozess; erst dadurch
# schließt FD 9 und gibt die Sperre frei.
trap cleanup EXIT
trap 'exit 130' SIGINT
trap 'exit 143' SIGTERM

# Container starten. Ein bereits laufender (fremder) Container wird nicht
# ersetzt und nicht entfernt; nur selbst gestartete Container werden beim
# Beenden wieder abgeräumt.
STARTED_PG=0
STARTED_MQTT=0
if pg_running; then
  log "PostgreSQL läuft bereits (fremder Container — wird nicht ersetzt oder entfernt)."
else
  start_pg
  # Ab hier gilt PostgreSQL als von diesem Lauf gestartet — auch wenn die
  # Bereitschaftsprüfung unten fehlschlägt, damit der EXIT-Trap den Container
  # im Fehlerfall wieder abräumt.
  STARTED_PG=1
  wait_pg_ready
  log "PostgreSQL bereit (nur Unix-Socket, Trust-Auth)."
fi
if mqtt_running; then
  log "Mosquitto läuft bereits (fremder Container — wird nicht ersetzt oder entfernt)."
else
  start_mqtt
  STARTED_MQTT=1
  log "Mosquitto bereit (${LOOPBACK}:1883)."
fi

# Node-Prozesse über npx tsx. Die Einstiegsdateien starten die echten Dienste:
# src/backend/src/index.ts den gRPC-Endpoint (Port 8151),
# src/frontend/src/index.ts die WebUI (HTTP, MQTT-Subscriber). Ihr Modul-Guard
# ruft beim direkten Start den jeweiligen Bootstrap auf — die Dienste laufen
# also wirklich. Nur wenn npx fehlt, werden sie nicht gestartet (Warnung unten,
# degradierter Betrieb).
backend_pid=""
frontend_pid=""
if command -v npx >/dev/null 2>&1; then
  # 9>&- schließt den Sperr-Deskriptor in den Kindprozessen, damit ein hart
  # beendeter Supervisor die flock-Sperre nicht über seine Kinder weiter hält.
  npx tsx src/backend/src/index.ts </dev/null 9>&- &
  backend_pid=$!
  npx tsx src/frontend/src/index.ts </dev/null 9>&- &
  frontend_pid=$!
  PIDS+=("$backend_pid" "$frontend_pid")
else
  log "WARN: npx fehlt — Backend/Frontend werden nicht gestartet (degradiert)."
fi

log "Supervisor läuft (Backend:$BACKEND_GRPC_ADDRESS, Frontend:$FRONTEND_PORT, MQTT:${LOOPBACK}:1883)."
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
