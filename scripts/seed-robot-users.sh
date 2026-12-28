#!/usr/bin/env bash
# scripts/seed-robot-users.sh — legt idempotent zwei Robot-Testnutzer
# (role='user') an. Bei jedem Lauf wird der Passwort-Hash beider Nutzer
# überschrieben (ON CONFLICT DO UPDATE), damit ein Lauf reproduzierbar mit
# frisch generierten Passwörtern startet. Die Passwörter werden über stdin zu
# node (scrypt) gereicht und erscheinen nie in Logs oder Argumentlisten.
set -euo pipefail
SCRIPT_NAME="seed-robot-users"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

# --- Sicherheits-Schranken (wie seed-users.sh/db-migrate.sh): Trust-Auth über
#     den Unix-Socket, keine Passwörter, kein TCP-Host. ------------------------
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

user1="${SEED_USER1_USERNAME:-robot_a}"
pw1="${SEED_USER1_PASSWORD:-}"
user2="${SEED_USER2_USERNAME:-robot_b}"
pw2="${SEED_USER2_PASSWORD:-}"

if [ -z "$pw1" ]; then
  die "SEED_USER1_PASSWORD ist nicht gesetzt (Pflicht)."
fi
if [ -z "$pw2" ]; then
  die "SEED_USER2_PASSWORD ist nicht gesetzt (Pflicht)."
fi

# Passwort-Policy: erst prüfen, dann erst die Datenbank ansprechen.
if [ "${#pw1}" -lt 12 ]; then
  die "SEED_USER1_PASSWORD muss mindestens 12 Zeichen lang sein."
fi
if [ "${#pw2}" -lt 12 ]; then
  die "SEED_USER2_PASSWORD muss mindestens 12 Zeichen lang sein."
fi

# Kein Warten auf den Container: er muss bereits laufen.
if ! pg_running; then
  die "PostgreSQL-Container '$PG_CONTAINER' läuft nicht. Vorher scripts/setup.sh ausführen."
fi

command -v node >/dev/null 2>&1 || die "node fehlt (für den scrypt-Hash nötig)."

# make_hash: erzeugt scrypt$N$r$p$<salt-base64>$<hash-base64> über node stdin
# (16-Byte-Salt, 32-Byte-Hash, N=2^17, r=8, p=1 wie seed-users.sh). Das
# Passwort kommt über stdin, nicht über argv oder die Umgebung.
# shellcheck disable=SC2016 # $ in der JS-Vorlage ist Absicht (Template-Literal).
make_hash() {
  printf '%s' "$1" | node -e '
const { scryptSync, randomBytes } = require("node:crypto");
const N = 131072, r = 8, p = 1;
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
}

hash1="$(make_hash "$pw1")"
hash2="$(make_hash "$pw2")"

[ -n "$hash1" ] || die "Hash-Erzeugung für '$user1' fehlgeschlagen."
[ -n "$hash2" ] || die "Hash-Erzeugung für '$user2' fehlgeschlagen."

# Upsert: ein bestehender Nutzer erhält einen frischen Passwort-Hash; die
# Rolle bleibt 'user'. Damit ist jeder Lauf reproduzierbar.
psql_in_container_stdin -v username="$user1" -v hash="$hash1" -f - <<'SQL' >/dev/null
INSERT INTO users (username, password_hash, role)
VALUES (:'username', :'hash', 'user')
ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash;
SQL

psql_in_container_stdin -v username="$user2" -v hash="$hash2" -f - <<'SQL' >/dev/null
INSERT INTO users (username, password_hash, role)
VALUES (:'username', :'hash', 'user')
ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash;
SQL

log "Robot-Testnutzer '$user1' und '$user2' (role=user) bereit (Passwort-Hash aktualisiert)."
