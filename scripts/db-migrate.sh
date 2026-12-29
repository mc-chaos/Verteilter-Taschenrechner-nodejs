#!/usr/bin/env bash
# Linting: shellcheck -x scripts/db-migrate.sh
# Testing: bash -n scripts/db-migrate.sh
#
# Wendet die Migrationen aus config/migrations/ in lexikografischer Reihenfolge
# auf PostgreSQL an (docs/specs/database.md §5, ADR-006). PostgreSQL laeuft als
# rootless Podman-Container und wird ausschliesslich ueber den Unix-Socket mit
# Trust-Authentifizierung angesprochen; Passwoerter sind verboten (AGENTS.md §2).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=lib.sh
# shellcheck disable=SC1091
source "$SCRIPT_DIR/lib.sh"

reject_pg_credentials

ROOT="$(repo_root)"
MIGRATIONS="$ROOT/config/migrations"
PG_CONTAINER="${PG_CONTAINER:-taschenrechner-postgres}"
PG_DATABASE="${PG_DATABASE:-taschenrechner}"

if ! command -v podman >/dev/null 2>&1; then
  echo "db-migrate: podman fehlt." >&2
  exit 1
fi

if [[ ! -d "$MIGRATIONS" ]]; then
  echo "db-migrate: kein Migrationsverzeichnis ($MIGRATIONS)." >&2
  exit 1
fi

shopt -s nullglob
migrations=("$MIGRATIONS"/*.sql)
shopt -u nullglob

if [[ ${#migrations[@]} -eq 0 ]]; then
  echo "db-migrate: keine Migrationen in $MIGRATIONS." >&2
  exit 1
fi

for file in "${migrations[@]}"; do
  echo "db-migrate: wende $(basename "$file") an ..."
  if ! podman exec -i "$PG_CONTAINER" psql -v ON_ERROR_STOP=1 -d "$PG_DATABASE" < "$file"; then
    echo "db-migrate: Migration $(basename "$file") fehlgeschlagen." >&2
    exit 1
  fi
done

echo "db-migrate: Migrationen angewendet."
