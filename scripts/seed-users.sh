#!/usr/bin/env bash
# scripts/seed-users.sh — legt idempotent einen Admin-Benutzer an, wenn
# SEED_ADMIN_USERNAME und SEED_ADMIN_PASSWORD gesetzt sind. Der Passwort-Hash
# wird mit node:crypto (scrypt) erzeugt; das Passwort erscheint nie in Logs
# oder Argumentlisten (Übergabe an node über stdin).
set -euo pipefail
SCRIPT_NAME="seed-users"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

# --- Sicherheits-Schranken: Trust-Auth über Unix-Socket, keine Passwörter,
#     kein TCP-Host (wie db-migrate.sh). --------------------------------------
if [ -n "${PGPASSWORD:-}" ]; then
  die "PGPASSWORD ist gesetzt. Trust-Auth über den Unix-Socket verbietet Passwörter."
fi
if [ -n "${PGPASSFILE:-}" ]; then
  die "PGPASSFILE ist gesetzt. Trust-Auth über den Unix-Socket verbietet Passwörter."
fi
case "$PGHOST" in
/*) : ;; # absoluter Pfad → Unix-Socket-Verzeichnis
*) die "PGHOST=$PGHOST ist kein Unix-Socket-Pfad (TCP-Host nicht erlaubt)." ;;
esac

admin_username="${SEED_ADMIN_USERNAME:-}"
admin_pw="${SEED_ADMIN_PASSWORD:-}"

if [ -z "$admin_username" ] || [ -z "$admin_pw" ]; then
  log "SEED_ADMIN_USERNAME/PASSWORD nicht gesetzt — kein Seed."
  exit 0
fi

# Passwort-Policy: erst prüfen, dann erst die Datenbank ansprechen.
if [ "${#admin_pw}" -lt 12 ]; then
  die "SEED_ADMIN_PASSWORD muss mindestens 12 Zeichen lang sein."
fi

# Kein Warten auf den Container: er muss bereits laufen.
if ! pg_running; then
  die "PostgreSQL-Container '$PG_CONTAINER' läuft nicht. Vorher scripts/setup.sh ausführen."
fi

command -v node >/dev/null 2>&1 || die "node fehlt (für den scrypt-Hash nötig)."

# Passwort-Hash: scrypt$N$r$p$<salt-base64>$<hash-base64>
# (16-Byte-Salt, 32-Byte-Hash, OWASP-Parameter N=2^17, r=8, p=1 wie in
# src/frontend/src/auth-password.ts). maxmem explizit, weil Node scrypt sonst
# auf 32 MiB begrenzt (128 * N * r + 1 MiB Puffer). Das Passwort kommt über
# stdin, nicht über argv oder die Umgebung.
# shellcheck disable=SC2016 # $ in der JS-Vorlage ist Absicht (Template-Literal).
hash="$(
  printf '%s' "$admin_pw" | node -e '
const { scryptSync, randomBytes } = require("node:crypto");const N = 131072, r = 8, p = 1;
const maxmem = 128 * N * r + 1024 * 1024;
let pw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (d) => { pw += d; });
process.stdin.on("end", () => {
  const salt = randomBytes(16);
  const hash = scryptSync(pw, salt, 32, { N, r, p, maxmem });
  process.stdout.write(`scrypt$${N}$${r}$${p}$${salt.toString("base64")}$${hash.toString("base64")}`);
});
'
)"

if [ -z "$hash" ]; then
  die "Hash-Erzeugung fehlgeschlagen."
fi

exists="$(
  psql_in_container_stdin -At -v username="$admin_username" -f - <<'SQL'
SELECT 1 FROM users WHERE username = :'username';
SQL
)"
if [ "$exists" = "1" ]; then
  log "Admin '$admin_username' existiert bereits (unverändert)."
  exit 0
fi

psql_in_container_stdin -v username="$admin_username" -v hash="$hash" -f - <<'SQL' >/dev/null
INSERT INTO users (username, password_hash, role)
VALUES (:'username', :'hash', 'admin');
SQL
log "Admin '$admin_username' angelegt."
