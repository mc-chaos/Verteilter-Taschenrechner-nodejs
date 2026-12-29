#!/usr/bin/env bash
# Linting: shellcheck -x scripts/seed-users.sh
# Testing: bash -n scripts/seed-users.sh
#
# Legt einen Admin-Nutzer an, wenn SEED_ADMIN_USERNAME und SEED_ADMIN_PASSWORD
# gesetzt sind und der Nutzer noch fehlt (auth.md §8). Passwort-Policy: das
# Passwort muss mindestens 12 Zeichen lang sein, sonst Abbruch vor jedem
# DB-/Node-Zugriff. Der scrypt-Hash nutzt N=2^17, r=8, p=1 (auth.md §5).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=lib.sh
# shellcheck disable=SC1091
source "$SCRIPT_DIR/lib.sh"

# Ohne beide Seed-Variablen: No-op, kein DB-/Node-Zugriff.
if [[ -z ${SEED_ADMIN_USERNAME:-} && -z ${SEED_ADMIN_PASSWORD:-} ]]; then
  echo "seed-users: keine Seed-Daten gesetzt." >&2
  exit 0
fi

if [[ -z ${SEED_ADMIN_USERNAME:-} || -z ${SEED_ADMIN_PASSWORD:-} ]]; then
  echo "seed-users: Benutzername und Passwort muessen gemeinsam gesetzt werden." >&2
  exit 1
fi

pw=${SEED_ADMIN_PASSWORD:-}
if (( ${#pw} < 12 )); then
  echo "seed-users: Passwort zu kurz — mindestens 12 Zeichen erforderlich." >&2
  exit 1
fi

reject_pg_credentials

PG_CONTAINER="${PG_CONTAINER:-taschenrechner-postgres}"
PG_DATABASE="${PG_DATABASE:-taschenrechner}"
username=${SEED_ADMIN_USERNAME:-}

if ! command -v podman >/dev/null 2>&1; then
  echo "seed-users: podman fehlt." >&2
  exit 1
fi
if ! command -v node >/dev/null 2>&1; then
  echo "seed-users: node fehlt." >&2
  exit 1
fi

# scrypt-Hash im Anwendungsformat (N=2^17, r=8, p=1). Node erbt die
# Seed-Variablen aus der Umgebung; das Passwort gelangt nicht in argv.
hash="$(node - <<'NODE'
const { randomBytes, scryptSync } = require("node:crypto");
const { env } = process;
const pw = env.SEED_ADMIN_PASSWORD || "";
const n = 131072;
const r = 8;
const p = 1;
const salt = randomBytes(16);
const derived = scryptSync(pw, salt, 32, { N: n, r, p, maxmem: 128 * n * r + 1024 * 1024 });
process.stdout.write("scrypt$" + n + "$" + r + "$" + p + "$" + salt.toString("base64") + "$" + derived.toString("base64") + "\n");
NODE
)"

if ! podman exec -i "$PG_CONTAINER" psql -v ON_ERROR_STOP=1 -d "$PG_DATABASE" \
  -v seed_user="$username" -v seed_hash="$hash" <<'SQL'
INSERT INTO users (username, password_hash, role)
SELECT :'seed_user', :'seed_hash', 'admin'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = :'seed_user');
SQL
then
  echo "seed-users: Anlage fehlgeschlagen." >&2
  exit 1
fi

echo "seed-users: Admin angelegt ($username)."
