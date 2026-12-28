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

# Fuehrt ein beratendes Pruefskript (relativ zu repo_root) aus und uebersetzt
# seine Zeilen "[prefix] WARN|OK|SKIP|INFO text" in die doctor-Zaehler. Der
# Exitcode des Skripts zaehlt nicht - diese Pruefungen sind Hinweise, keine
# Gates.
advisory() {
  local label="$1" script="$2" output line kind rest
  local script_abs="$repo_root/$script"
  if [ ! -f "$script_abs" ]; then
    na "$label: $script fehlt"
    return 0
  fi
  output="$( (cd "$repo_root" && bash "$script") 2>&1 || true)"
  if [ -z "$output" ]; then
    na "$label: keine Ausgabe"
    return 0
  fi
  while IFS= read -r line; do
    [ -n "$line" ] || continue
    if [[ "$line" =~ ^\[[^]]+\]\ (WARN|OK|SKIP|INFO)\ (.*)$ ]]; then
      kind="${BASH_REMATCH[1]}"
      rest="${BASH_REMATCH[2]}"
      case "$kind" in
        WARN) warn "$label: $rest" ;;
        OK) ok "$label: $rest" ;;
        SKIP | INFO) na "$label: $rest" ;;
      esac
    else
      warn "$label: $line"
    fi
  done <<< "$output"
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
    for hook in "${expected[@]}"; do
      hook_link="$hooks_path/$hook"
      if [ -L "$hook_link" ]; then
        hook_target="$(readlink "$hook_link")"
        if [ "$(basename "$hook_target")" = "autohook.sh" ]; then
          ok "Hook $hook verweist auf autohook.sh"
        else
          warn "Hook $hook verweist nicht auf autohook.sh (-> $hook_target)"
        fi
      elif [ -e "$hook_link" ]; then
        warn "Hook $hook ist kein Symlink auf autohook.sh"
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

echo "== Branch-Muster =="
branch_pattern="${BRANCH_PATTERN:-^(M[0-9]+(\.[0-9]+)?/task-[0-9]+(\.[0-9]+)?(-[a-z0-9-]+)?|backlog/[0-9]{4}-[0-9]{2}-[0-9]{2})$}"
if [ ! -d "$repo_root/backlog" ]; then
  na "Branch-Muster: backlog/ fehlt (Pre-Projekt)"
elif [ "${BRANCH_CHECK:-}" = "off" ]; then
  na "Branch-Muster: BRANCH_CHECK=off"
else
  current_branch="$(git -C "$repo_root" symbolic-ref --short HEAD 2>/dev/null || true)"
  if [ -z "$current_branch" ]; then
    warn "Branch-Muster: aktueller Branch nicht ermittelbar (Detached HEAD?)"
  elif [ "$current_branch" = "main" ]; then
    na "Branch-Muster: '$current_branch' ist geschützt und wird nicht geprüft"
  elif [[ "$current_branch" =~ $branch_pattern ]]; then
    ok "Branch-Muster: '$current_branch' entspricht dem Muster"
  else
    warn "Branch-Muster: '$current_branch' entspricht nicht '$branch_pattern' (Overrides: BRANCH_PATTERN, BRANCH_CHECK=off)"
  fi
fi

echo "== skills-lock.json =="
if [ ! -f "$repo_root/skills-lock.json" ]; then
  warn "skills-lock.json fehlt"
elif command -v jq >/dev/null 2>&1; then
  if jq empty "$repo_root/skills-lock.json" >/dev/null 2>&1; then
    ok "skills-lock.json gültig"
  else
    warn "skills-lock.json ungültig"
  fi
elif command -v python3 >/dev/null 2>&1; then
  if python3 -m json.tool "$repo_root/skills-lock.json" >/dev/null 2>&1; then
    ok "skills-lock.json gültig"
  else
    warn "skills-lock.json ungültig"
  fi
else
  warn "skills-lock.json nicht prüfbar (jq und python3 fehlen)"
fi

echo "== opencode.jsonc =="
if [ ! -f "$repo_root/opencode.jsonc" ]; then
  warn "opencode.jsonc fehlt"
elif grep -q '"orchestrator"' "$repo_root/opencode.jsonc" && grep -q '"permissions"' "$repo_root/opencode.jsonc"; then
  ok "opencode.jsonc: Einschränkungsblock für den Orchestrator vorhanden (Textprüfung)"
else
  warn "opencode.jsonc: agents.orchestrator.permissions fehlt"
fi

echo "== Skill-Review =="
advisory "Skill-Review" "scripts/skills-review-check.sh"

echo "== Dokumentations-Links =="
advisory "Dokumentation" "scripts/check-docs.sh"

echo "== Backlog-Hygiene =="
advisory "Backlog-Hygiene" "scripts/backlog-hygiene.sh"

echo "== Ergebnis: $oks ok, $warnings Warnungen, $failures Fehler, $skipped nicht anwendbar =="
[ "$failures" -eq 0 ]
