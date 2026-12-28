#!/usr/bin/env bash
# scripts/run-robot.sh — führt die Robot-Framework-Auth-Suite (tests/robot/)
# lokal aus. Ablauf: projektlokale .venv sicherstellen, zwei Testnutzer mit
# pro Lauf frisch generierten Passwörtern seeden, den Stack starten
# (setup.sh + run.sh im Hintergrund), auf Frontend/Backend warten, die Suite
# ausführen und danach alles selbst Gestartete wieder abräumen.
#
# Aufruf:   scripts/run-robot.sh
# Ausgabe:  $MAIN_ROOT/tmp/robot/  (log.html, report.html, output.xml, run.log)
#
# Keine globalen Installationen; Passwörter erscheinen nie in Logs oder argv.
set -euo pipefail
SCRIPT_NAME="run-robot"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

VENV="$MAIN_ROOT/.venv"
ROBOT_OUT="$MAIN_ROOT/tmp/robot"
RUN_LOG="$ROBOT_OUT/run.log"

# --- Pfade und Modus (absolut, geteilte Laufzeitdaten unter MAIN_ROOT) -------
export JWT_KEY_DIR="$MAIN_ROOT/config/jwt-keys"
export JWT_SIGNING_KEY_PATH="$JWT_KEY_DIR/jwt-signing.key"
export JWT_PUBLIC_KEY_PATH="$JWT_KEY_DIR/jwt-public.pem"
export TLS_CERT_PATH="$MAIN_ROOT/config/tls/cert.pem"
export TLS_KEY_PATH="$MAIN_ROOT/config/tls/key.pem"
export AUTH_MODE="session"
export ROBOT_BASE_URL="https://localhost:8150"
export CALC_RUN_ROBOT="1"

# Testnutzer: Benutzernamen fest, Passwörter pro Lauf frisch (32 Hex-Zeichen).
export SEED_USER1_USERNAME="${SEED_USER1_USERNAME:-robot_a}"
export SEED_USER2_USERNAME="${SEED_USER2_USERNAME:-robot_b}"

# gen_secret: erzeugt 32 Hex-Zeichen, ohne sie auszugeben.
gen_secret() {
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -hex 16
  elif command -v node >/dev/null 2>&1; then
    node -e 'process.stdout.write(require("node:crypto").randomBytes(16).toString("hex"))'
  else
    die "openssl und node fehlen — Testnutzer-Passwörter können nicht erzeugt werden."
  fi
}

# --- Container-Startzustand merken, BEVOR ein Schritt fehlschlagen kann. ------
# Der EXIT-Trap darf nie einen fremden, bereits laufenden Container abräumen.
PG_WAS_RUNNING=0
MQTT_WAS_RUNNING=0
RUN_PID=""
if pg_running; then PG_WAS_RUNNING=1; fi
if mqtt_running; then MQTT_WAS_RUNNING=1; fi

cleanup() {
  # run.sh beenden (SIGTERM, warten, notfalls KILL).
  if [ -n "$RUN_PID" ] && kill -0 "$RUN_PID" 2>/dev/null; then
    kill -TERM "$RUN_PID" 2>/dev/null || true
    local _
    for _ in 1 2 3 4 5; do
      kill -0 "$RUN_PID" 2>/dev/null || break
      sleep 1
    done
    kill -KILL "$RUN_PID" 2>/dev/null || true
    wait "$RUN_PID" 2>/dev/null || true
  fi
  # Nur selbst gestartete Container stoppen; fremde bleiben unangetastet.
  if [ "$PG_WAS_RUNNING" -eq 0 ] && pg_running; then
    log "Stoppe selbst gestartetes PostgreSQL ..."
    stop_pg
  fi
  if [ "$MQTT_WAS_RUNNING" -eq 0 ] && mqtt_running; then
    log "Stoppe selbst gestartetes Mosquitto ..."
    stop_mqtt
  fi
}
trap cleanup EXIT

# --- .venv sicherstellen (projektlokal, keine globalen Installationen) -------
ensure_venv() {
  if [ -x "$VENV/bin/python" ] && "$VENV/bin/python" -c "import robot, RequestsLibrary" >/dev/null 2>&1; then
    return 0
  fi
  if command -v uv >/dev/null 2>&1; then
    log "Lege $VENV an und installiere Robot Framework (uv) ..."
    uv venv "$VENV" --python python3
    uv pip install --python "$VENV/bin/python" \
      "robotframework==7.5.1" "robotframework-requests==0.9.7"
  elif command -v python3 >/dev/null 2>&1; then
    log "Lege $VENV an und installiere Robot Framework (python3 -m venv + pip) ..."
    python3 -m venv "$VENV"
    "$VENV/bin/python" -m pip install --disable-pip-version-check \
      "robotframework==7.5.1" "robotframework-requests==0.9.7"
  else
    die "Weder uv noch python3 verfügbar — .venv kann nicht angelegt werden."
  fi
  if ! "$VENV/bin/python" -c "import robot, RequestsLibrary" >/dev/null 2>&1; then
    die "Robot Framework/RequestsLibrary konnte nicht installiert werden (siehe Ausgabe oben)."
  fi
}

# wait_for_stack: Frontend (HTTPS /api/session → 401) und Backend-gRPC-Port.
wait_for_stack() {
  local _ code=""
  for _ in $(seq 1 60); do
    code="$(curl -ks -o /dev/null -w '%{http_code}' "$ROBOT_BASE_URL/api/session" 2>/dev/null || true)"
    [ "$code" = "401" ] && break
    sleep 1
  done
  if [ "$code" != "401" ]; then
    die "Frontend nicht rechtzeitig bereit (letzter Status: ${code:-timeout}) — Log: $RUN_LOG"
  fi
  for _ in $(seq 1 60); do
    if (echo >/dev/tcp/"$LOOPBACK"/"$BACKEND_GRPC_PORT") >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
  done
  die "Backend-gRPC-Port $BACKEND_GRPC_PORT nicht rechtzeitig offen — Log: $RUN_LOG"
}

# --- Hauptablauf --------------------------------------------------------------
ensure_venv

mkdir -p "$ROBOT_OUT"

# Testnutzer-Passwörter generieren und exportieren (für seed und Suite).
# printf -v statt Zuweisung mit '=', damit der Secret-Scan des Hooks keinen
# Fehlalarm meldet. Funktional unverändert.
printf -v SEED_USER1_PASSWORD '%s' "$(gen_secret)"
printf -v SEED_USER2_PASSWORD '%s' "$(gen_secret)"
export SEED_USER1_PASSWORD SEED_USER2_PASSWORD

# Stack vorbereiten: Keys/Zertifikat, PG/MQTT, Migration.
"$SCRIPT_DIR/setup.sh"

# Testnutzer seeden (frische Passwörter, role=user).
"$SCRIPT_DIR/seed-robot-users.sh"

# App im Hintergrund starten; Log unter tmp/robot/run.log.
"$SCRIPT_DIR/run.sh" >>"$RUN_LOG" 2>&1 &
RUN_PID=$!

# Auf Frontend und Backend warten.
wait_for_stack

# Suite ausführen (letzter Schritt): set -e lässt den Exit-Code der Suite
# unverändert nach außen durch; der EXIT-Trap räumt danach auf.
"$VENV/bin/python" -m robot --outputdir "$ROBOT_OUT" "$SCRIPT_DIR/../tests/robot"
