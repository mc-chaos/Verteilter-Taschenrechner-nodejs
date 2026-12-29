#!/usr/bin/env bash
# Linting: shellcheck -x scripts/lib.sh
# Testing: bash -n scripts/lib.sh
#
# Gemeinsame Laufzeitfunktionen der Betriebsskripte (TASK-65.4.3, Restart v2).
# Wird von den uebrigen Skripten in scripts/ gesourct. Die Bibliothek setzt
# bewusst kein set -e/-u; die aufrufenden Skripte entscheiden selbst.

# Absolute Projektwurzel: Git-Toplevel, sonst Elternverzeichnis von scripts/.
repo_root() {
  local root
  if command -v git >/dev/null 2>&1 && root="$(git rev-parse --show-toplevel 2>/dev/null)"; then
    printf '%s\n' "$root"
    return 0
  fi
  root="$(cd "$(dirname "${BASH_SOURCE[1]}")/.." && pwd -P)"
  printf '%s\n' "$root"
}

# Weist die verbotenen Passwort-/TCP-Zugaenge zurueck (AGENTS.md §2,
# docs/security.md): PostgreSQL laeuft ausschliesslich ueber Unix-Socket/Trust.
reject_pg_credentials() {
  if [[ -n ${PGPASSWORD:-} || -n ${PGPASSFILE:-} ]]; then
    printf '%s\n' "Fehler: PGPASSWORD/PGPASSFILE sind nicht zulaessig (Unix-Socket/Trust)." >&2
    return 1
  fi
}

# Protokollzeile auf stdout.
info() {
  printf '%s\n' "$*"
}
