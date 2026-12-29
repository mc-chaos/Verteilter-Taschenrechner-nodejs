#!/usr/bin/env bash
# Linting: shellcheck -x scripts/gen-tls-cert.sh
# Testing: bash -n scripts/gen-tls-cert.sh
#
# Erzeugt ein selbstsigniertes Entwicklungszertifikat unter config/tls/
# (ADR-018). Der Pfad ist nicht versioniert (.gitignore). Vorhandene Dateien
# werden nicht ueberschrieben (idempotent). Abbruch, wenn openssl fehlt.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=lib.sh
# shellcheck disable=SC1091
source "$SCRIPT_DIR/lib.sh"

ROOT="$(repo_root)"
TLS_DIR="$ROOT/config/tls"
CERT="$TLS_DIR/dev.crt"
KEY="$TLS_DIR/dev-key"

if ! command -v openssl >/dev/null 2>&1; then
  echo "gen-tls-cert: openssl fehlt." >&2
  exit 1
fi

mkdir -p "$TLS_DIR"
if [[ -f "$CERT" && -f "$KEY" ]]; then
  echo "gen-tls-cert: Zertifikat vorhanden ($CERT)." >&2
  exit 0
fi

openssl req -x509 -newkey rsa:2048 -nodes \
  -keyout "$KEY" -out "$CERT" -days 365 \
  -subj "/CN=localhost" >/dev/null 2>&1

chmod 600 "$KEY"
echo "gen-tls-cert: Zertifikat erzeugt ($CERT)." >&2
