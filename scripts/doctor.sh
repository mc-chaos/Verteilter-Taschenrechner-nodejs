#!/usr/bin/env bash
# Startprobe für den Betriebszustand. Muss im Auslieferungszustand Exit 0
# liefern. Fehlende Git-Hooks sind eine Warnung, kein Fehler.
set -uo pipefail
SCRIPT_NAME="doctor"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

oks=0
failures=0
warnings=0
skipped=0
ok() {
  echo "[ok]   $1"
  oks=$((oks + 1))
}
na() {
  echo "[n/a]  $1"
  skipped=$((skipped + 1))
}
warn() {
  echo "[warn] $1"
  warnings=$((warnings + 1))
}
fail() {
  echo "[fail] $1"
  failures=$((failures + 1))
}

# Repository-Root (aktueller Checkout: Worktree oder Haupt-Checkout).
repo_root=""
if git -C "$SCRIPT_DIR" rev-parse --show-toplevel >/dev/null 2>&1; then
  repo_root="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel)"
fi

echo "== Startprobe =="
if [ -n "$repo_root" ]; then
  ok "Git-Repository ($repo_root)"
else
  fail "kein Git-Repository"
fi

echo "== Node.js =="
if command -v node >/dev/null 2>&1; then
  node_ver="$(node --version)"
  ok "node vorhanden ($node_ver)"
  if [ -f "$repo_root/package.json" ]; then
    engines_node="$(node -p 'try{const e=require(process.argv[1]).engines;e&&e.node||""}catch(_){""}' "$repo_root/package.json" 2>/dev/null || true)"
    if [ -n "$engines_node" ]; then
      engine_major="$(printf '%s' "$engines_node" | grep -oE '[0-9]+' | head -n1)"
      actual_major="${node_ver#v}"
      actual_major="${actual_major%%.*}"
      if [ -n "$engine_major" ] && [ "$actual_major" -ge "$engine_major" ] 2>/dev/null; then
        ok "node erfüllt engines ($engines_node)"
      else
        fail "node $node_ver erfüllt engines ($engines_node) nicht"
      fi
    else
      warn "package.json ohne engines.node"
    fi
  else
    warn "package.json fehlt — engines nicht prüfbar (TASK-2 ausstehend)"
  fi
else
  fail "node nicht installiert"
fi

echo "== Podman =="
if command -v podman >/dev/null 2>&1; then
  ok "podman vorhanden ($(podman --version))"
else
  fail "podman nicht installiert"
fi

echo "== Gepinnte Container-Images =="
for img in "$POSTGRES_IMAGE" "$MOSQUITTO_IMAGE"; do
  if podman image inspect "$img" >/dev/null 2>&1; then
    ok "Image lokal: $img"
  else
    fail "Image fehlt: $img (scripts/setup.sh ausführen)"
  fi
done

echo "== Socket-Verzeichnis =="
if [ "$PG_SOCKET_LEN" -gt 107 ]; then
  fail "Socket-Pfad zu lang ($PG_SOCKET_LEN Byte, max. 107): $PG_SOCKET_FILE"
else
  ok "Socket-Pfad kurz genug ($PG_SOCKET_LEN Byte): $PG_SOCKET_FILE"
fi

echo "== Hooks =="
hooks_path=""
if [ -n "$repo_root" ]; then
  configured_hooks="$(git -C "$repo_root" config --get core.hooksPath 2>/dev/null || true)"
  if [ -n "$configured_hooks" ]; then
    case "$configured_hooks" in
    /*) hooks_path="$configured_hooks" ;;
    *) hooks_path="$repo_root/$configured_hooks" ;;
    esac
    ok "core.hooksPath gesetzt ($configured_hooks)"
  else
    hooks_path="$(git -C "$repo_root" rev-parse --git-path hooks)"
    case "$hooks_path" in
    /*) ;;
    *) hooks_path="$repo_root/$hooks_path" ;;
    esac
    warn "core.hooksPath nicht gesetzt (Standard: $hooks_path)"
  fi
fi

# Fehlende Hooks sind eine Warnung, kein Fehler.
if [ -d "$repo_root/.githooks/hooks" ]; then
  expected=()
  for hook_dir in "$repo_root"/.githooks/hooks/*/; do
    [ -d "$hook_dir" ] || continue
    expected+=("$(basename "$hook_dir")")
  done
  if [ "${#expected[@]}" -gt 0 ] && [ -n "$hooks_path" ]; then
    for hook in "${expected[@]}"; do
      if [ -e "$hooks_path/$hook" ] || [ -L "$hooks_path/$hook" ]; then
        ok "Hook $hook installiert"
      else
        warn "Hook $hook fehlt (bash .githooks/autohook.sh install)"
      fi
    done
  fi
else
  warn ".githooks/hooks/ fehlt"
fi

echo "== Versionierung =="
if [ -f "$repo_root/package.json" ]; then
  ok "Versionsquelle: package.json"
elif [ -f "$repo_root/pyproject.toml" ]; then
  ok "Versionsquelle: pyproject.toml"
elif [ -f "$repo_root/VERSION" ]; then
  ok "Versionsquelle: VERSION"
else
  warn "keine Versionsquelle (package.json fehlt — TASK-2 ausstehend)"
fi

echo "== Ergebnis: $oks ok, $warnings Warnungen, $failures Fehler, $skipped nicht anwendbar =="
[ "$failures" -eq 0 ]
