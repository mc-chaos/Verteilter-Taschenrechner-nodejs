#!/usr/bin/env bash
# scripts/lib.sh — gemeinsame Pfade, gepinnte Image-Referenzen und
# Container-Helfer für die Betriebsskripte. Wird gesourced, nicht ausgeführt.

# Verzeichnis dieses Skripts (scripts/).
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Haupt-Git-Wurzel (Main-Checkout) über --git-common-dir ermitteln. Das
# Worktree-Verzeichnis ist zu tief: Der UNIX-Socket-Pfad
# <root>/tmp/pg/.s.PGSQL.55432 darf die 107-Byte-Grenze nicht überschreiten.
_main_root=""
if _common_dir="$(git -C "$SCRIPT_DIR" rev-parse --git-common-dir 2>/dev/null)"; then
  case "$_common_dir" in
  /*) _main_root="$(dirname "$_common_dir")" ;;
  *) _main_root="$(cd "$SCRIPT_DIR" && cd "$(dirname "$_common_dir")" && pwd)" ;;
  esac
fi
if [ -z "$_main_root" ]; then
  _main_root="$(cd "$SCRIPT_DIR/.." && pwd)"
fi
MAIN_ROOT="$_main_root"
unset _main_root _common_dir

# IPv4-Loopback-Adresse (zentral, damit URLs und Port-Bindings konsistent sind).
LOOPBACK="${LOOPBACK:-127.0.0.1}"

# --- Umgebungsvariablen (Namen, keine Geheimnisse) mit Standardwerten --------
FRONTEND_PORT="${FRONTEND_PORT:-8150}"
# gRPC-Port des Backends (ADR-015, Projektblock 8150-8159). Die Adresse ist
# host:port und wird vom Frontend als Verbindungsziel gelesen.
BACKEND_GRPC_PORT="${BACKEND_GRPC_PORT:-8151}"
BACKEND_GRPC_ADDRESS="${BACKEND_GRPC_ADDRESS:-${LOOPBACK}:${BACKEND_GRPC_PORT}}"
MQTT_URL="${MQTT_URL:-mqtt://${LOOPBACK}:1883}"
PGHOST="${PGHOST:-${MAIN_ROOT}/tmp/pg}"
PGPORT="${PGPORT:-55432}"
PGUSER="${PGUSER:-postgres}"
PGDATABASE="${PGDATABASE:-taschenrechner}"

# --- Gepinnte Container-Images (per Digest) ----------------------------------
POSTGRES_IMAGE="docker.io/library/postgres:16.6-alpine@sha256:1d04b9ba1d4996401f2552b51beda8187f175c0645c091e4781134fc9c9a3eef"
MOSQUITTO_IMAGE="docker.io/eclipse-mosquitto:2@sha256:fa12172a051310efe5bcb7a6a11b77bd5faacb82cbacd7742aa758bf024fd8e4"

# --- Container-Namen und Laufzeitverzeichnisse -------------------------------
PG_CONTAINER="${PG_CONTAINER:-taschenrechner-pg}"
MQTT_CONTAINER="${MQTT_CONTAINER:-taschenrechner-mosquitto}"
PG_DATA_DIR="${PG_DATA_DIR:-${MAIN_ROOT}/tmp/pgdata}"

# Socket-Datei und Pfadlänge (107-Byte-Grenze für AF_UNIX sun_path).
PG_SOCKET_FILE="${PGHOST}/.s.PGSQL.${PGPORT}"
# PG_SOCKET_LEN wird in doctor.sh und smoke-runtime.sh (gesourced) gelesen,
# nicht in lib.sh selbst — daher die SC2034-Ausnahme statt einer Löschung.
# shellcheck disable=SC2034
PG_SOCKET_LEN="$(printf '%s' "$PG_SOCKET_FILE" | wc -c)"

# --- Helfer ------------------------------------------------------------------
log() { printf '[%s] %s\n' "${SCRIPT_NAME:-lib}" "$*"; }
die() {
  printf 'FEHLER: %s\n' "$*" >&2
  exit 1
}

require_podman() {
  command -v podman >/dev/null 2>&1 || die "podman ist nicht installiert (oder nicht im PATH)."
}

pg_running() {
  [ "$(podman container inspect "$PG_CONTAINER" --format '{{.State.Running}}' 2>/dev/null || true)" = "true" ]
}

mqtt_running() {
  [ "$(podman container inspect "$MQTT_CONTAINER" --format '{{.State.Running}}' 2>/dev/null || true)" = "true" ]
}

# validate_loopback: erzwingt die lokale Bindung des Brokers (NFR-06).
# Der Betriebsvertrag lautet "Broker nur über die Loopback-Adresse, Port
# 1883". Eine Nicht-Loopback-Adresse (z. B. 0.0.0.0 oder eine LAN-IP) würde
# den MQTT-Dienst nach außen öffnen. Der Stack ist IPv4-only: MQTT_URL,
# BACKEND_GRPC_ADDRESS und das Port-Binding sind auf IPv4 ausgelegt, deshalb ist
# ausschließlich 127.0.0.1 erlaubt und ::1 wird abgelehnt. Alles andere bricht
# vor dem Container-Start ab, damit kein halb gestarteter Zustand zurückbleibt.
validate_loopback() {
  local addr="${1:-}"
  case "$addr" in
  127.0.0.1) return 0 ;;
  esac
  die "Ungültige Loopback-Adresse '$addr': erlaubt ist nur 127.0.0.1 (IPv4-Loopback, NFR-06, lokale Bindung)."
}

# start_pg: PostgreSQL rootless, ausschließlich Unix-Socket (kein TCP).
# listen_addresses bleibt leer; Trust-Auth über config/pg_hba.conf (local trust,
# host reject). Die SELinux-Labels :Z für die Bind-Mounts sind zwingend.
start_pg() {
  require_podman
  mkdir -p "$PG_DATA_DIR" "$PGHOST"
  podman run -d --replace \
    --name "$PG_CONTAINER" \
    --network none \
    -e POSTGRES_HOST_AUTH_METHOD=trust \
    -e POSTGRES_DB="$PGDATABASE" \
    -e POSTGRES_USER="$PGUSER" \
    -v "$PG_DATA_DIR:/var/lib/postgresql/data:Z" \
    -v "$PGHOST:/var/run/postgresql:Z" \
    -v "$SCRIPT_DIR/../config/pg_hba.conf:/etc/postgresql/pg_hba.conf:ro,Z" \
    "$POSTGRES_IMAGE" \
    -c listen_addresses='' -c port="$PGPORT" -c hba_file=/etc/postgresql/pg_hba.conf
}

# start_mqtt: Mosquitto rootless. Der Container lauscht auf allen Adressen, der
# Host-Port wird ausschließlich auf die Loopback-Adresse veröffentlicht.
start_mqtt() {
  require_podman
  validate_loopback "$LOOPBACK"
  podman run -d --replace \
    --name "$MQTT_CONTAINER" \
    -p "${LOOPBACK}:1883:1883" \
    -v "$SCRIPT_DIR/../config/mosquitto-container.conf:/mosquitto/config/mosquitto.conf:ro,Z" \
    "$MOSQUITTO_IMAGE"
}

stop_pg() { podman rm -f "$PG_CONTAINER" >/dev/null 2>&1 || true; }
stop_mqtt() { podman rm -f "$MQTT_CONTAINER" >/dev/null 2>&1 || true; }

# psql_in_container: psql läuft im Container und verbindet sich über den
# Unix-Socket mit Trust-Auth (der Host hat kein psql). Für -c/-Atc-Abfragen.
psql_in_container() {
  podman exec "$PG_CONTAINER" \
    psql -h /var/run/postgresql -p "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" \
    --no-password --no-psqlrc -v ON_ERROR_STOP=1 "$@"
}

# psql_in_container_stdin: wie psql_in_container, liest SQL von stdin (-f -).
psql_in_container_stdin() {
  podman exec -i "$PG_CONTAINER" \
    psql -h /var/run/postgresql -p "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" \
    --no-password --no-psqlrc -v ON_ERROR_STOP=1 "$@"
}

# wait_pg_ready: wartet bis der PostgreSQL-Socket Verbindungen annimmt.
wait_pg_ready() {
  local _
  for _ in $(seq 1 60); do
    if [ -S "$PG_SOCKET_FILE" ] && pg_running; then
      if psql_in_container -Atc 'SELECT 1' >/dev/null 2>&1; then
        return 0
      fi
    fi
    sleep 1
  done
  die "PostgreSQL wurde nicht rechtzeitig bereit (Socket: $PG_SOCKET_FILE)."
}
