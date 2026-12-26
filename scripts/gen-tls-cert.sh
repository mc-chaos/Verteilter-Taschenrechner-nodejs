#!/usr/bin/env bash
# scripts/gen-tls-cert.sh — erzeugt bei Bedarf ein selbstsigniertes
# TLS-Zertifikat (cert.pem/key.pem) für die lokale WebUI-Entwicklung.
# Vorhandene Dateien werden nie überschrieben. Es wird nichts Geheimes
# ausgegeben, nur der Ablageort.
set -euo pipefail
SCRIPT_NAME="gen-tls-cert"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

# Zielverzeichnis: TLS_DIR, sonst config/tls unter der Git-Wurzel.
TLS_DIR="${TLS_DIR:-$SCRIPT_DIR/../config/tls}"
CERT_PEM="$TLS_DIR/cert.pem"
KEY_PEM="$TLS_DIR/key.pem"

if [ -f "$CERT_PEM" ] && [ -f "$KEY_PEM" ]; then
  log "TLS-Zertifikat vorhanden: $TLS_DIR (unverändert)."
  exit 0
fi

command -v openssl >/dev/null 2>&1 || die "openssl fehlt (für die TLS-Zertifikatserzeugung nötig)."

mkdir -p "$TLS_DIR"
chmod 700 "$TLS_DIR"

# Temporärdateien mit restriktiven Rechten; erst nach Erfolg umbenennen,
# damit ein Abbruch kein halbes Zertifikat hinterlässt.
umask 077
tmp_key="$(mktemp "$TLS_DIR/.key.XXXXXX")"
tmp_cert="$(mktemp "$TLS_DIR/.cert.XXXXXX")"
# shellcheck disable=SC2064 # Pfade bewusst jetzt expandieren.
trap "rm -f '$tmp_key' '$tmp_cert'" EXIT

# Selbstsigniertes Zertifikat, RSA 2048, 825 Tage, CN=localhost und SAN
# mit DNS:localhost plus der numerischen Loopback-Adresse aus lib.sh.
openssl req -x509 -newkey rsa:2048 -nodes \
  -keyout "$tmp_key" -out "$tmp_cert" \
  -days 825 \
  -subj "/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,IP:${LOOPBACK}" \
  >/dev/null 2>&1

# key bleibt 600 (umask 077), cert wird für die Auslieferung 644.
chmod 600 "$tmp_key"
chmod 644 "$tmp_cert"
mv "$tmp_key" "$KEY_PEM"
mv "$tmp_cert" "$CERT_PEM"
trap - EXIT

log "TLS-Zertifikat erzeugt: $TLS_DIR (cert.pem, key.pem)."
