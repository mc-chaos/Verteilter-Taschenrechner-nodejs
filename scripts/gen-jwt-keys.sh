#!/usr/bin/env bash
# scripts/gen-jwt-keys.sh — erzeugt bei Bedarf ein RS256-Schlüsselpaar für JWT.
# Vorhandene Schlüssel werden nie überschrieben. Es wird nichts Geheimes
# ausgegeben, nur der Ablageort.
set -euo pipefail
SCRIPT_NAME="gen-jwt-keys"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

# Zielverzeichnis: JWT_KEY_DIR, sonst config/jwt-keys unter der Git-Wurzel.
JWT_KEY_DIR="${JWT_KEY_DIR:-$SCRIPT_DIR/../config/jwt-keys}"
SIGNING_KEY="$JWT_KEY_DIR/jwt-signing.key"
PUBLIC_KEY="$JWT_KEY_DIR/jwt-public.pem"

if [ -f "$SIGNING_KEY" ] && [ -f "$PUBLIC_KEY" ]; then
  log "JWT-Schlüsselpaar vorhanden: $JWT_KEY_DIR (unverändert)."
  exit 0
fi

command -v openssl >/dev/null 2>&1 || die "openssl fehlt (für die JWT-Schlüsselerzeugung nötig)."

mkdir -p "$JWT_KEY_DIR"
chmod 700 "$JWT_KEY_DIR"

# Temporärdateien mit restriktiven Rechten; erst nach Erfolg umbenennen,
# damit ein Abbruch kein halbes Schlüsselpaar hinterlässt.
umask 077
tmp_key="$(mktemp "$JWT_KEY_DIR/.signing.XXXXXX")"
tmp_pub="$(mktemp "$JWT_KEY_DIR/.public.XXXXXX")"
# shellcheck disable=SC2064 # Pfade bewusst jetzt expandieren.
trap "rm -f '$tmp_key' '$tmp_pub'" EXIT

openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$tmp_key" 2>/dev/null
openssl pkey -in "$tmp_key" -pubout -out "$tmp_pub" 2>/dev/null

mv "$tmp_key" "$SIGNING_KEY"
mv "$tmp_pub" "$PUBLIC_KEY"
trap - EXIT

log "JWT-Schlüsselpaar erzeugt: $JWT_KEY_DIR (Signatur- und Prüfschlüssel)."
