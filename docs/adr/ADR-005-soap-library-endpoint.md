# ADR-005: SOAP-Library und Endpoint-Form

## Datum und Autor

- **Datum:** 2026-12-09
- **Autor:** Governance

## Task-ID

`TASK-13`

## Status

`superseded` — abgelöst durch [ADR-015](ADR-015-grpc-statt-soap.md) (gRPC
ersetzt SOAP). Der folgende Text bleibt als historischer Stand erhalten.

## Kontext

Die WSDL in [`docs/specs/calculator.wsdl`](../specs/calculator.wsdl) ist die
library-neutrale Referenzform für den SOAP-Aufruf vom Frontend zum Backend.
Sie legt als PROVISIONAL-Form SOAP 1.1, document/literal wrapped, den Namespace
`urn:taschenrechner:calculator:v1` sowie Port `8081` und Pfad
`/soap/calculator` fest. Der Port ist ein Vorschlag. Die WSDL delegiert diese
Form an eine ADR, erlaubt aber ausdrücklich keine Änderung der festgelegten
Semantik.

Die Abhängigkeit `soap` in Version `1.14.2` ist bereits in den Manifesten von
Backend und Frontend deklariert. Die WSDL wird unter
`src/backend/wsdl/calculator.wsdl` byte-identisch gespiegelt; TASK-13,
Abnahmekriterium 6, verlangt, dass beide Dateien identisch bleiben.

## Entscheidung

Das Projekt verwendet die vorhandene Library `soap` `1.14.2` für den
SOAP-Endpoint im Backend und den SOAP-Client im Frontend. Die Endpoint-Form
der Referenz-WSDL wird unverändert bestätigt:

- SOAP 1.1
- document/literal wrapped
- Namespace `urn:taschenrechner:calculator:v1`
- Port `8081`
- Pfad `/soap/calculator`

Diese ADR bestätigt die Form nur; sie ändert sie nicht. Die verbindliche
Semantik und der Vertragstext bleiben unverändert.

## Unveränderliche Semantik

- Es gibt eine Operation `Calculate` mit `operandA`, `operandB` und
  `operator`. Die Anfrage enthält zusätzlich `requestId` als UUID v4.
- Operanden sind ganze Zahlen von `1` bis `9999`; zulässige Operatoren sind
  `+`, `-`, `*` und `/`.
- Die SOAP-Antwort ist ausschließlich das Acknowledgement `accepted`. Sie
  enthält niemals Ergebnis, `seq` oder Zeitstempel.
- Ein ungültiger Request erzeugt `soap:Client`. Ein interner Fehler erzeugt
  `soap:Server`; bei diesem Fehler erfolgt kein MQTT-Publish.
- Das Frontend bildet jeden SOAP-Fault, Transportfehler und Timeout von
  `5000 ms` auf REST `502 BACKEND_UNAVAILABLE` ab.

## Konsequenzen

- Positiv: Backend und Frontend verwenden bereits deklarierte Abhängigkeiten;
  die implementierte Endpoint-Form entspricht direkt der Referenz-WSDL.
- Positiv: Die WSDL und ihre Backend-Kopie bleiben byte-identisch, sodass
  TASK-13, Abnahmekriterium 6, erfüllt bleibt.
- Negativ: Die Umsetzung muss die Operation und ihre Nutzdaten passend zur
  document/literal-wrapped-Form der WSDL anbinden; ein Wechsel der Form ist
  keine Implementierungsvereinfachung, sondern erforderte eine neue
  Architekturentscheidung und eine Änderung des Vertrags.
- Risiko: Die Abbildung der XML-Nutzdaten auf die Service-Handler muss durch
  Integrationstests gegen die WSDL abgesichert werden; die bloße Deklaration
  der Library garantiert keine korrekte Operationsverdrahtung.
- Umsetzung: Die Verdrahtung in `src/**` übernimmt die Rolle `smith`.
  Tests unter `tests/**` übernimmt die Rolle `prover`. Dazu gehören die
  Acknowledgement-only-Antwort und das festgelegte Fault-Verhalten.
- Vertragsgrenze: Weder `docs/specs/calculator.wsdl` noch
  `src/backend/wsdl/calculator.wsdl` werden geändert. Der Vertragstext bleibt
  ausdrücklich unverändert.

## Alternativen

- SOAP 1.2 oder rpc/literal — verworfen, weil die vorhandene Referenzform
  document/literal wrapped mit SOAP 1.1 ist. Eine Abweichung würde die WSDL
  und ihre Kopie ändern und damit TASK-13, Abnahmekriterium 6, verletzen.
- Namespace, Port oder Pfad ändern — verworfen, weil die WSDL diese Werte
  bereits als Referenzform enthält und kein Anlass für eine Abweichung besteht.
- Eine andere SOAP-Library ergänzen — verworfen, weil `soap` `1.14.2` bereits
  in beiden Anwendungs-Workspaces deklariert ist und deren Dokumentation
  Document-Schema sowie SOAP-Client- und Serverbetrieb beschreibt.

## Referenzen

- [TASK-13](../../backlog/tasks/task-13%20-%20T13-%E2%80%94-SOAP-Endpoint-und-SOAP-Library-ADR-anlegen.md)
- [SOAP/WSDL-Vertrag](../specs/calculator.wsdl)
- [Requirements: System und Datenfluss sowie FR-06](../requirements/REQUIREMENTS.md)
- [`soap` 1.14.2 — README](https://github.com/vpulim/node-soap/blob/v1.14.2/Readme.md)
- [`soap` 1.14.2 — Features](https://github.com/vpulim/node-soap/blob/v1.14.2/Readme.md#features)
