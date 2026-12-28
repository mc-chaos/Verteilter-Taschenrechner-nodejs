#!/usr/bin/env bash
set -euo pipefail
SCRIPT_NAME="setup"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

log "Haupt-Git-Wurzel: $MAIN_ROOT"
log "Socket-Verzeichnis: $PGHOST (Socket: $PG_SOCKET_FILE, $PG_SOCKET_LEN Byte)"

# 1) Abhängigkeiten prüfen.
require_podman
if ! command -v node >/dev/null 2>&1; then
  log "WARN: node fehlt (für run.sh und smoke-runtime.sh nötig)."
fi

# 2) Socket-Pfadlänge prüfen (107-Byte-Grenze für AF_UNIX).
if [ "$PG_SOCKET_LEN" -gt 107 ]; then
  die "Socket-Pfad zu lang ($PG_SOCKET_LEN Byte, max. 107): $PG_SOCKET_FILE"
fi

# 3) Images sicherstellen (per Digest gepinnt; lokal vorhanden, sonst ziehen).
for img in "$POSTGRES_IMAGE" "$MOSQUITTO_IMAGE"; do
  if podman image inspect "$img" >/dev/null 2>&1; then
    log "Image vorhanden: $img"
  else
    log "Ziehe Image: $img"
    podman pull "$img"
  fi
done

# 4) Daten- und Socket-Verzeichnis anlegen.
mkdir -p "$PG_DATA_DIR" "$PGHOST"

# 5) PostgreSQL starten (initialisiert die Datenbank beim ersten Lauf).
log "Starte PostgreSQL ..."
start_pg
wait_pg_ready
log "PostgreSQL bereit (nur Unix-Socket, Trust-Auth, Port $PGPORT)."

# 6) Mosquitto starten.
log "Starte Mosquitto ..."
start_mqtt
log "Mosquitto bereit (${LOOPBACK}:1883)."

# 7) JWT-Schlüsselpaar sicherstellen (nur erzeugen, wenn es fehlt).
if command -v openssl >/dev/null 2>&1; then
  "$SCRIPT_DIR/gen-jwt-keys.sh"
else
  log "WARN: openssl fehlt — JWT-Schlüsselpaar wird nicht erzeugt."
fi

# 8) TLS-Dev-Zertifikat sicherstellen (nur erzeugen, wenn es fehlt).
if command -v openssl >/dev/null 2>&1; then
  "$SCRIPT_DIR/gen-tls-cert.sh"
else
  log "WARN: openssl fehlt — TLS-Dev-Zertifikat wird nicht erzeugt."
fi

# 9) Migrationen ausführen.
"$SCRIPT_DIR/db-migrate.sh"

# 10) Admin-Seed: idempotent, legt nur an, wenn SEED_ADMIN_* gesetzt ist.
"$SCRIPT_DIR/seed-users.sh"

log "Setup abgeschlossen."
