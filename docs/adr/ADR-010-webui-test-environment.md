# ADR-010: WebUI-Tests ohne DOM-Testumgebung

> Die Entscheidung dokumentiert den früheren WebUI-Teststand. Das Harness
> wurde mit Restart v2 entfernt; die Entscheidung belegt keine aktuell
> ausführbaren WebUI-Tests.

## Datum und Autor

- **Datum:** 2026-12-10
- **Autor:** Governance

## Task-ID

`TASK-9`

## Status

`accepted`

## Kontext

Die WebUI besteht aus statischen HTML-, JavaScript- und CSS-Dateien. Ihre
Verhaltensprüfungen benötigen DOM-Elemente und Browser-nahe Ereignisse. Eine
vollständige DOM-Testumgebung wie jsdom ist nicht installiert. Die Tests
verwenden stattdessen eine Node-VM mit einem minimalen DOM-Double.

## Entscheidung

Die WebUI-Tests führen `app.js` in einer Node-VM mit einem projektspezifischen
minimalen DOM-Double aus. jsdom wird nicht als Abhängigkeit ergänzt. Das
Test-Double bildet nur die von den geprüften Abläufen benötigten
DOM-Schnittstellen ab.

## Konsequenzen

- Positiv: Die Tests benötigen keine zusätzliche DOM-Abhängigkeit und laufen
  mit der bestehenden Node-/Vitest-Toolchain.
- Negativ: Das DOM-Double bildet keinen vollständigen Browser ab; nicht
  modellierte Browserfunktionen werden durch diese Tests nicht verifiziert.
- Risiko: Bei Änderungen an der WebUI muss das DOM-Double passend zum
  tatsächlich verwendeten DOM-Verhalten gepflegt werden.

## Alternativen

- jsdom als Testabhängigkeit ergänzen — verworfen, weil das Projekt die
  Testausführung mit einem minimalen, gezielten DOM-Double festlegt.
- Nur den Quelltext statisch prüfen — verworfen, weil dadurch das
  Laufzeitverhalten der Oberfläche nicht ausgeführt würde.

## Referenzen

- Früheres WebUI-Test-Harness (mit Restart v2 entfernt):
  `tests/unit/frontend/webui-harness.ts`
- [TASK-9](../../backlog/tasks/task-9%20-%20T9-—-WebUI-mit-Polling-Anzeige-und-History-Darstellung.md)
- [Testkonzept](../testing.md)
