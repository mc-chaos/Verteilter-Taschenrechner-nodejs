# ADR-007: WebUI-DOM-IDs und Texte

> Diese ADR dokumentiert weiterhin die vereinbarten UI-Details. Die damalige
> WebUI-Implementierung wurde mit Restart v2 entfernt; die Details sind
> Zielvorgaben für den Neuaufbau in TASK-65 und kein Nachweis einer aktuellen UI.

## Datum und Autor

- **Datum:** 2026-12-10
- **Autor:** Governance

## Task-ID

`TASK-9`

## Status

`accepted`

## Kontext

Der REST-Vertrag legt das Verhalten der WebUI beim Absenden, Polling,
Ergebnisempfang und Timeout fest. Er definiert jedoch weder DOM-IDs noch
konkrete Validierungstexte. Auch die Requirements erklären ausdrücklich, dass
Validierungstexte nicht festgelegt sind. TASK-9 benötigt für seine
Abnahmekriterien #3 und #4 trotzdem stabile, prüfbare Entscheidungen.

Die in der Projektübergabe verzeichneten DOM-IDs stammen aus dem
Referenzprojekt. TASK-15 hat in `src/frontend/src/app.ts` die statischen
WebUI-Routen bereitgestellt; HTML, CSS und Browserverhalten sind dort noch
nicht implementiert. Diese ADR legt die delegierten UI-Details fest, ohne
Polling- oder Fehlersemantik der Verträge zu ändern.

## Entscheidung

### DOM-IDs

Die WebUI verwendet folgende IDs:

| Element | ID |
|---|---|
| Erstes Operand-Feld | `operand-a` |
| Zweites Operand-Feld | `operand-b` |
| Operator-Auswahl | `operator` |
| Absende-Schaltfläche | `submit` |
| Ergebnisanzeige | `result-text` |
| History-Liste | `history-list` |
| History-Meldung | `history-message` |

Der REST-Vertrag beschreibt die Eingabefelder, Operatorauswahl, Absendeelement,
Ergebnisbereich und History-Block, bestimmt aber keine DOM-IDs
(`docs/specs/rest.yaml`, Zeilen 87–100). Die Requirements enthalten dieselbe
fachliche Gliederung, jedoch ebenfalls keine IDs
(`docs/requirements/REQUIREMENTS.md`, Zeilen 97–100). Daher werden die aus dem
Referenzprojekt bekannten IDs übernommen; sie sind in
`backlog/docs/uebergabe.md`, Zeilen 177–179, festgehalten. Die IDs sind
technische Selektoren und ändern den REST-Vertrag nicht.

### Vertraglich festgelegte UI-Texte

Die folgenden Texte werden exakt einschließlich Interpunktion und Unicode-
Zeichen dargestellt. Die Anführungszeichen in der Quellprosa sind nicht Teil
des jeweiligen Textes:

| Zustand | Byte-genauer Text | Quelle |
|---|---|---|
| Wartend | `Rechnet …` | `docs/requirements/REQUIREMENTS.md`, Zeile 99 |
| Timeout | `Keine Antwort vom Backend — bitte erneut versuchen.` | `docs/specs/rest.yaml`, Zeilen 66–67; außerdem `docs/requirements/REQUIREMENTS.md`, Zeilen 62–64 |

Der Gedankenstrich im Timeout-Text ist U+2014. Die Timeout-Meldung erscheint
nach der absoluten Frist; die UI schreibt dabei keinen Datensatz und verändert
den Verlauf nicht (`rest.yaml`, Zeilen 61–68; Requirements, Zeilen 62–64).

### Eigene Validierungstexte

Die Requirements legen außer dem Timeout keine konkreten Validierungstexte
fest (`docs/requirements/REQUIREMENTS.md`, Zeilen 137–143). Die WebUI zeigt
für die clientseitige Validierung und die dazu passenden
`VALIDATION_FAILED`-Fehler des REST-Vertrags folgende deutschen Texte:

| Feld und Fehler | Byte-genauer Text |
|---|---|
| `operandA` oder `operandB`: `missing` | `Bitte geben Sie Operand A ein.` beziehungsweise `Bitte geben Sie Operand B ein.` |
| `operandA` oder `operandB`: `not_integer` | `Operand A muss eine ganze Zahl sein.` beziehungsweise `Operand B muss eine ganze Zahl sein.` |
| `operandA` oder `operandB`: `out_of_range` | `Operand A muss zwischen 1 und 9999 liegen.` beziehungsweise `Operand B muss zwischen 1 und 9999 liegen.` |
| `operator`: `missing` | `Bitte wählen Sie einen Operator aus.` |
| `operator`: `unknown_operator` | `Bitte wählen Sie einen gültigen Operator aus.` |

Diese Meldungen entsprechen den Validierungsfällen aus FR-02/FR-03 und den
Fehlergründen `missing`, `not_integer`, `out_of_range` und
`unknown_operator` im REST-Vertrag (`docs/requirements/REQUIREMENTS.md`,
Zeilen 39–46; `docs/specs/rest.yaml`, Zeilen 180–183 und 390–397). Die
Requirements legen diese Wortlaute nicht fest, sondern erklären sie ausdrücklich
für offen (`docs/requirements/REQUIREMENTS.md`, Zeilen 137–143). Für andere
`VALIDATION_FAILED`-Kombinationen, etwa ungültige interne Request-Metadaten
oder einen fehlerhaften Request-Body, verwendet die UI den allgemeinen Text
`Die Anfrage ist ungültig. Bitte versuchen Sie es erneut.` Diese Meldung ist
ebenfalls eine UI-Entscheidung, keine Vorgabe der Requirements.

### Operator-Anzeigesymbole

Die Oberfläche zeigt die vier ASCII-Operatoren `+`, `-`, `*` und `/`
unverändert an. Der Vertrag verwendet genau diese Werte auf dem REST-Wire
(`docs/specs/rest.yaml`, Zeilen 322–325), delegiert die UI-Symbole aber an eine
ADR; die Requirements legen insbesondere keine Multiplikations- oder
Divisionssymbole fest (`docs/requirements/REQUIREMENTS.md`, Zeilen 139–141).
Die unveränderte Anzeige vermeidet eine zusätzliche Zuordnung und bleibt mit
den übertragenen Operatorwerten identisch.

### Polling und Annahme eines Ergebnisses

Für das WebUI gilt die bereits normative Ablaufregel aus
`docs/specs/rest.yaml`, Zeilen 32–73:

- `t0` ist der Zeitpunkt, an dem der POST abgeschickt wird. Die absolute Frist
  ist `t0 + 10 s`; die Frist läuft unabhängig von der POST-Latenz und diese
  zählt in das Zeitfenster hinein. Eine späte Antwort verlängert es nicht.
- Nach Abschluss des POST wird im Wartezustand alle 500 ms
  `GET /api/result` abgefragt. Bei einem eigenen POST mit Status 202 werden
  dessen `requestId` und `baselineSeq` als Annahme für genau diese Einsendung
  gehalten. Bei 502 oder einem Transportfehler wird weiter bis zur Frist
  abgefragt, jedoch ohne eine Annahme für die Einsendung.
- Ein abgefragtes Ergebnis wird nur angezeigt, wenn alle drei Bedingungen
  gelten: der eigene POST wurde mit 202 beantwortet, die `requestId` des
  Ergebnisses entspricht exakt der `requestId` dieser Einsendung, und
  `seq > baselineSeq`.
- Ohne passenden akzeptierten Datensatz endet der Vorgang an der absoluten
  Frist mit dem oben festgelegten Timeout-Text. Ist der POST bis dahin nicht
  abgeschlossen, wird er abgebrochen und die UI wechselt direkt in den
  Timeout-Zustand. Nach Anzeige eines Ergebnisses wird die History mit dessen
  `seq` als `beforeSeq` aktualisiert.

Diese Entscheidung wiederholt und verweist auf den Vertrag; sie führt keine
abweichende Polling-Semantik ein.

### Abgrenzung

Die Spezifikation legt keine visuellen Layoutdetails wie Farben, Schrift,
Abstände oder Positionierung fest. Sie bestimmt weiterhin die funktionale
Grundstruktur und insbesondere, dass das Ergebnis unter den Eingabefeldern
erscheint (`docs/requirements/REQUIREMENTS.md`, Zeilen 65–67 und 97–100).
TASK-9 prüft daher die vereinbarten DOM-IDs, Texte und das spezifizierte
Verhalten, nicht eine bestimmte visuelle Gestaltung. Eine zusätzliche
History-Abfrage bei jedem Polling-Schritt wird durch diese ADR ebenfalls nicht
entschieden; der REST-Vertrag delegiert diese Frage ausdrücklich
(`docs/specs/rest.yaml`, Zeilen 69–73).

## Konsequenzen

- Positiv: TASK-9 kann DOM-Struktur und festgelegte WebUI-Texte eindeutig
  abnehmen, ohne dass die API-Spezifikation nachträglich DOM-Details
  behauptet.
- Positiv: Die Timeout-Meldung und das Polling bleiben an den bestehenden
  Vertrag gebunden; insbesondere kann ein Ergebnis ohne eigene 202-Annahme
  nicht angezeigt werden.
- Negativ: Die gewählten Validierungstexte sind zusätzliche UI-Konventionen,
  die neben den Fehlercodes gepflegt und bei Tests byte-genau verglichen
  werden müssen.
- Abgrenzung: Die Entscheidung gestaltet weder visuelle Details noch
  spezifikationsgemäß offengelassene History-Aktualisierungsfrequenzen.

## Alternativen

- Neue, sprechendere DOM-IDs einführen — verworfen, weil die bekannten IDs des
  Referenzprojekts für TASK-9 übernommen werden können und die Spezifikation
  keine konkurrierende ID-Vorgabe enthält.
- Typografische Operatorzeichen wie `×` verwenden — verworfen, weil die
  unveränderte ASCII-Darstellung die kleinste verträgliche Zuordnung ist und
  den Operatorwerten im REST-Vertrag entspricht.
- Validierungstexte unbestimmt lassen — verworfen, weil dadurch TASK-9s
  Abnahmekriterium für byte-genaue UI-Texte nicht prüfbar wäre.

## Referenzen

- [TASK-9: WebUI](../../backlog/tasks/task-9%20-%20T9-—-WebUI-mit-Polling-Anzeige-und-History-Darstellung.md)
- [REST-Vertrag](../specs/rest.yaml)
- [Fachliche Anforderungen](../requirements/REQUIREMENTS.md)
- [Projektübergabe: bekannte Referenz-IDs](../../backlog/docs/uebergabe.md)
- [ADR-Index](README.md)

## Nachtrag (TASK-50)

Auf Grundlage der Direktive des Menschen vom 2026-12-21 ergänzt die WebUI im
`<header>` die DOM-ID `project-name`. Das Element ist ein `<p>`; sein
byte-genauer Text lautet `nodejs`:

```html
<p id="project-name">nodejs</p>
```

Diese Ergänzung lässt die vorstehenden Entscheidungen und ihre Tabelle
unverändert.
