#!/usr/bin/env bash
set -euo pipefail
SCRIPT_NAME="db-migrate"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

# --- Sicherheits-Schranken: Trust-Auth über Unix-Socket, keine Passwörter,
#     kein TCP-Host. ---------------------------------------------------------
if [ -n "${PGPASSWORD:-}" ]; then
  die "PGPASSWORD ist gesetzt. Trust-Auth über den Unix-Socket verbietet Passwörter."
fi
if [ -n "${PGPASSFILE:-}" ]; then
  die "PGPASSFILE ist gesetzt. Trust-Auth über den Unix-Socket verbietet Passwörter."
fi
case "$PGHOST" in
  /*) : ;;   # absoluter Pfad → Unix-Socket-Verzeichnis
  *)  die "PGHOST=$PGHOST ist kein Unix-Socket-Pfad (TCP-Host nicht erlaubt)." ;;
esac

MIGRATIONS_DIR="${MIGRATIONS_DIR:-$SCRIPT_DIR/../config/migrations}"

# Container muss laufen.
if ! pg_running; then
  die "PostgreSQL-Container '$PG_CONTAINER' läuft nicht. Vorher scripts/setup.sh ausführen."
fi

# schema_migrations anlegen (exakt: version TEXT PRIMARY KEY, applied_at TIMESTAMPTZ).
psql_in_container -Atc \
  'CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TIMESTAMPTZ);' \
  >/dev/null

# Bereits angewendete Versionen ermitteln.
applied="$(psql_in_container -Atc 'SELECT version FROM schema_migrations ORDER BY version;' 2>/dev/null || true)"
last_applied="$(printf '%s\n' "$applied" | sed '/^$/d' | sort | tail -n1)"

# Migrationen in Dateinamen-Reihenfolge, vorwärtsgerichtet, je in EINER
# Transaktion (BEGIN ... COMMIT).
pending=0
for file in "$MIGRATIONS_DIR"/*.sql; do
  [ -f "$file" ] || continue
  version="$(basename "$file" .sql)"

  if printf '%s\n' "$applied" | grep -qx "$version"; then
    log "Überspringe $version (bereits angewendet)."
    continue
  fi

  # Vorwärtsgerichtet: keine Migration hinter dem aktuellen Stand anwenden.
  if [ -n "$last_applied" ] && [[ "$version" < "$last_applied" ]]; then
    die "Vorwärtsgerichtet: $version liegt hinter dem Stand $last_applied; Downgrade nicht möglich."
  fi

  log "Wende $version an (eine Transaktion) ..."
  {
    echo "BEGIN;"
    cat "$file"
    echo "INSERT INTO schema_migrations (version, applied_at) VALUES ('$version', now());"
    echo "COMMIT;"
  } | psql_in_container_stdin -f -
  last_applied="$version"
  pending=$((pending + 1))
done

if [ "$pending" -eq 0 ]; then
  log "Keine ausstehenden Migrationen."
else
  log "$pending Migration(en) angewendet."
fi
