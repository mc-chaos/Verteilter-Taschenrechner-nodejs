# Skill-Review

[README](../README.md) → [docs/index.md](index.md) →
**skills-review.md**

Review-Nachweis für Skills unter `.agents/skills/`. Herkunft und
Versionsbindung richten sich nach `skills-lock.json` und den
[Sicherheitsregeln](security.md).

## Regeln

- Vor der Nutzung eines Fremd-Skills dessen Herkunft, Inhalt und
  Schreib-/Netzwerkverhalten prüfen.
- Ein Hashwechsel erfordert eine erneute Prüfung.
- Status und Ergebnis nur nach tatsächlich durchgeführtem Review eintragen.
- Secrets oder Zugangsdaten werden weder in Skill-Einträgen noch in
  Review-Nachweisen veröffentlicht.

## Review-Kriterien

- Herkunft und Version sind mit der Lock-Datei abgeglichen.
- Lizenzangaben sind geprüft; unbekannte Angaben bleiben offen.
- Skripte und ausführbare Dateien sind nachvollzogen.
- Netzwerkzugriffe, Zugriff auf Secrets und Schreibpfade sind geprüft.
- Festgestellte Einschränkungen oder offene Punkte sind knapp dokumentiert.

## Register

Das Skill-Review-Register wird von **TASK-60** mit den tatsächlichen
Skill-Einträgen gepflegt. Bis dahin enthält dieses Dokument keine Aussage,
dass einzelne Skills geprüft oder freigegeben wurden.

| Skill            | Quelle       | Lizenz                  | Hash/Version               | Status                               | Geprüft am       | Hinweise                 |
| ---------------- | ------------ | ----------------------- | -------------------------- | ------------------------------------ | ---------------- | ------------------------ |
| `{{skill-name}}` | `{{quelle}}` | `{{lizenz-oder-offen}}` | `{{lock-hash-oder-lokal}}` | `{{ausstehend/bestanden/abgelehnt}}` | `{{JJJJ-MM-TT}}` | `{{befunde-oder-keine}}` |
