---
id: TASK-27
title: 'T27 - Auth: Beispiel-Umgebungsdatei ergänzen'
status: Done
assignee: []
created_date: '2026-12-18 07:39'
updated_date: '2026-12-18 14:18'
labels: []
dependencies: []
type: chore
ordinal: 27000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Die Beispiel-Umgebungsdatei im Wurzelverzeichnis um AUTH_MODE, SESSION_TTL_MINUTES, SESSION_COOKIE_SECURE, JWT_ISSUER, JWT_TTL_SECONDS, JWT_SIGNING_KEY_PATH, JWT_PUBLIC_KEY_PATH, SEED_ADMIN_USERNAME, SEED_ADMIN_PASSWORD (leer) ergänzen. Bekannt: Der Security-Agent sperrt den Pfad; vorher braucht es eine manuelle Ausnahme in .security/sentinel-allowlist.json durch den Menschen.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Platzhalter ohne echte Werte ergänzt; Datei weiterhin ohne Secrets.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-18 14:17
---
Test-Gate: PASS. 1 Commit, 1 Datei, keine Secrets, Defaults decken sich mit Code und docs/auth.md, Editorconfig ok, kein Testlauf nötig (Datei wird von Code/Tests nicht eingelesen).
---

author: paladin
created: 2026-12-18 14:18
---
Review: approve mit Auflagen. F1 (leere JWT-Pfadvariablen überschreiben Defaults) war Blocker; in cb07330 behoben; F2-F4 ebenfalls umgesetzt.
---

author: judge
created: 2026-12-18 14:18
---
Judge: pass, AC erfüllt (Votum review/judge/TASK-27.md).
---

author: orchestrator
created: 2026-12-18 14:18
---
Merge nach grünen Gates. Restbeobachtung: JWT_AUDIENCE/JWT_KID nur optional dokumentiert.
---
<!-- COMMENTS:END -->
