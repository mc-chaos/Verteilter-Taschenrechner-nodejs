#!/usr/bin/env bash
# Linting: shellcheck -x scripts/seed-robot-users.sh
# Testing: bash -n scripts/seed-robot-users.sh
#
# Legt die Robot-Testnutzer fuer den Akzeptanztest-Stand an (testing.md,
# Robot Framework). Seit Restart v2 ist der Robot-Stand abgebaut; das Skript
# bleibt als dokumentierter No-op erhalten, damit die Betriebsskript-Sammlung
# vollstaendig bleibt.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=lib.sh
# shellcheck disable=SC1091
source "$SCRIPT_DIR/lib.sh"

echo "seed-robot-users: kein aktiver Robot-Stand (Restart v2)." >&2
exit 0
