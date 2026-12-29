#!/usr/bin/env bash
# Linting: shellcheck -x scripts/run-robot.sh
# Testing: bash -n scripts/run-robot.sh
#
# Akzeptanztests (Robot Framework). Seit Restart v2 ist der Robot-Stand
# abgebaut (testing.md); ohne installierte Robot-Ablage meldet dieses Skript
# das und bleibt Exit 0, damit der Betriebsablauf nicht bricht.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
# shellcheck source=lib.sh
# shellcheck disable=SC1091
source "$SCRIPT_DIR/lib.sh"

if ! command -v robot >/dev/null 2>&1; then
  echo "run-robot: robot ist nicht installiert." >&2
  exit 0
fi

exec robot "$@"
