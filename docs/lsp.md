# Language Server

[README](../README.md) → [docs/index.md](index.md) → **lsp.md**

## Projektbezug

Die OpenCode-Projektkonfiguration befindet sich in `opencode.jsonc` im
Repository-Root. Derzeit aktiviert sie die eingebauten Language-Server-
Integrationen. Es ist kein zusätzliches Language-Server-Paket als
Projektabhängigkeit dokumentiert.

Dieselbe Datei enthält auch die nativen Agenten-Berechtigungen unter
`agents.<id>.permissions` für `judge`, `orchestrator`, `smith`, `prover`,
`warden`, `documenter` und `chronicler`. Die entsprechenden Permission-Blöcke
stehen nicht mehr in
`.opencode/oh-my-opencode-slim.json`; diese Trennung ist ab
oh-my-opencode-slim 3.0.11 erforderlich.

## Installation

Falls für TypeScript oder JavaScript ein zusätzlicher Language Server benötigt
wird, wird er als projektlokale Entwicklungsabhängigkeit über npm installiert
und in den Projektmanifests festgehalten. Globale Installationen sind nicht
zulässig. Vor der Installation werden Quelle, Lizenz, Version und Startbefehl
geprüft und unter [tools.md](tools.md) dokumentiert.

## Grenzen

Language-Server-Diagnosen ersetzen weder TypeScript-`strict`-Prüfung noch
ESLint, Tests oder Gate-Nachweise. Die genaue Verfügbarkeit von
Agentenwerkzeugen hängt von der jeweiligen OpenCode-Umgebung ab und wird hier
nicht vorausgesetzt.

Konfigurationsänderungen an `opencode.jsonc` liegen außerhalb der
Dokumentationsschreibhoheit dieser Datei; Änderungen gehören an die dafür
zuständige Rolle.
