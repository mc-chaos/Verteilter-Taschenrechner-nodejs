#!/usr/bin/env bash
# Linting: shellcheck -x scripts/gen-jwt-keys.sh
# Testing: bash -n scripts/gen-jwt-keys.sh
#
# Erzeugt einmalig ein RS256-Paar unter config/jwt-keys/ (auth.md §7). Der
# Pfad ist nicht versioniert (.gitignore). Vorhandene Schluessel werden nicht
# ueberschrieben (idempotent). Abbruch, wenn openssl fehlt.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=lib.sh
# shellcheck disable=SC1091
source "$SCRIPT_DIR/lib.sh"

ROOT="$(repo_root)"
KEY_DIR="$ROOT/config/jwt-keys"
SIGNING="$KEY_DIR/signing.pem"
PUBLIC="$KEY_DIR/public.pem"

if ! command -v openssl >/dev/null 2>&1; then
  echo "gen-jwt-keys: openssl fehlt." >&2
  exit 1
fi

mkdir -p "$KEY_DIR"
if [[ -f "$SIGNING" && -f "$PUBLIC" ]]; then
  echo "gen-jwt-keys: Schluessel vorhanden ($KEY_DIR)." >&2
  exit 0
fi

openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$SIGNING" >/dev/null 2>&1
openssl pkey -in "$SIGNING" -pubout -out "$PUBLIC" >/dev/null 2>&1

chmod 600 "$SIGNING"
echo "gen-jwt-keys: RS256-Schluessel erzeugt ($KEY_DIR)." >&2
