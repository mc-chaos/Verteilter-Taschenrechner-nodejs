#!/usr/bin/env bash
# Linting: shellcheck -x scripts/setup.sh
# Testing: bash -n scripts/setup.sh
#
# Ersteinrichtung des Entwicklungs-Stacks (ADR-002/ADR-018): erzeugt das
# selbstsignierte Entwicklungszertifikat (config/tls) und das
# JWT-Schluesselpaar (config/jwt-keys) und wendet die DB-Migrationen an.
# Idempotent: die Schlusselskripte ueberschreiben Vorhandenes nicht.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=lib.sh
# shellcheck disable=SC1091
source "$SCRIPT_DIR/lib.sh"

"$SCRIPT_DIR/gen-tls-cert.sh"
"$SCRIPT_DIR/gen-jwt-keys.sh"
"$SCRIPT_DIR/db-migrate.sh"
