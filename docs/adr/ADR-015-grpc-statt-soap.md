# ADR-015: gRPC ersetzt SOAP als Frontend-Backend-Vertrag

> Der gRPC-Vertrag bleibt gültige Zielentscheidung. Die Umsetzung und
> Anwendungsdateien, auf die dieser ADR verweist, wurden mit Restart v2
> entfernt; Portangaben und frühere Umsetzungsschritte beschreiben keinen
> aktuell laufenden gRPC-Dienst.

## Datum und Autor

- **Datum:** 2026-12-21
- **Autor:** Governance

## Task-ID

`TASK-42`

## Status

`accepted`

## Kontext

Der Vertrag zwischen Frontend und Backend (I-2) ist heute SOAP über die WSDL
`docs/specs/calculator.wsdl`.
[ADR-005](ADR-005-soap-library-endpoint.md) bestätigte dafür die Library
`soap` `1.14.2`, SOAP 1.1 document/literal wrapped, den Namespace
`urn:taschenrechner:calculator:v1`, Port `8081` und den Pfad
`/soap/calculator`.

Die Direktive des Menschen für Meilenstein M2 lautet: SOAP wird durch gRPC
ersetzt, als eigener Meilenstein. Bestehende SOAP-ADRs werden dabei per
Supersede abgelöst und nicht still umgeschrieben. Die Umsetzung verteilt sich
auf TASK-42 (dieser Record und der Proto-Vertrag), TASK-43 (Vertrags- und
Integrationstests), TASK-44 (Backend-gRPC-Server), TASK-45
(Frontend-gRPC-Client) und TASK-46 (SOAP-Reste entfernen).

Die fachliche Semantik der WSDL ist verbindlich und ändert sich durch den
Transportwechsel nicht:

- eine Operation `Calculate` mit `requestId`, `operandA`, `operandB` und
  `operator`;
- Operanden sind ganze Zahlen von `1` bis `9999` (FR-02), Operatoren `+`,
  `-`, `*` und `/` (FR-01), Division ist Ganzzahldivision (FR-04);
- die Antwort ist ausschließlich die Bestätigung `accepted`; das Ergebnis
  erreicht den Browser weiterhin nur über MQTT (FR-06, FR-08).

Die Ports des Projekts liegen im Block 8150-8159; der Backend-gRPC-Dienst
erhält Port 8151.

## Entscheidung

gRPC mit Protocol Buffers (proto3) ersetzt SOAP für den Aufruf
Frontend → Backend. Der Vertrag steht in
[`docs/specs/calculator.proto`](../specs/calculator.proto):

- Service `Calculator` mit einer unären Operation
  `Calculate(CalculateRequest) returns (CalculateResponse)`;
- die Anfrage bildet die WSDL-Felder 1:1 ab: `request_id` (UUID v4),
  `operand_a` und `operand_b` (`int32`, 1..9999) sowie `operator` als String
  mit den Werten `+`, `-`, `*`, `/`;
- die Antwort trägt ausschließlich `status` mit dem festen Wert `accepted`;
- das Backend lauscht auf gRPC-Port 8151.

Der Operator bleibt bewusst ein String: REST-Vertrag, WSDL-Enumeration,
Datenbank und MQTT-Payload verwenden bereits dieselben Zeichen; ein Enum
würde eine zusätzliche Abbildung einführen.

Die WSDL bleibt als abgelöster Altvertrag unter
`docs/specs/calculator.wsdl` liegen und wird erst mit TASK-46 entfernt. Sie
ist ab jetzt ausdrücklich als abgelöst markiert und nicht mehr die gültige
Quelle. [ADR-005](ADR-005-soap-library-endpoint.md) erhält den Status
`superseded` mit Verweis auf diesen Record; sein Text bleibt erhalten.

## Unveränderliche Semantik

- Es gibt eine Operation mit `operandA`, `operandB` und `operator`. Die
  Anfrage enthält zusätzlich `requestId` als UUID v4.
- Operanden sind ganze Zahlen von `1` bis `9999`; zulässige Operatoren sind
  `+`, `-`, `*` und `/`.
- Die Antwort ist ausschließlich das Acknowledgement `accepted`. Sie enthält
  niemals Ergebnis, `seq` oder Zeitstempel.
- Ein ungültiger Request wird als Client-Fehler abgewiesen. Ein interner
  Fehler erzeugt einen Server-Fehler; bei diesem Fehler erfolgt kein
  MQTT-Publish.
- Das Frontend bildet jeden Fehler, Transportfehler und Timeout von
  `5000 ms` auf REST `502 BACKEND_UNAVAILABLE` ab.

## Offene Entscheidungen

Diese Punkte beantwortet die WSDL nicht abschließend. Sie werden dem Council
zur Entscheidung vorgelegt, statt sie still zu setzen.

1. **Fehlerabbildung im Proto.** Die WSDL nutzt `soap:Client` und
    `soap:Server`; gRPC kennt Statuscodes statt Faults. Empfehlung:
    `INVALID_ARGUMENT` für Schema- und Bereichsverstöße, `INTERNAL` für
    interne Fehler (inklusive DB-Schreibfehler), am Client `UNAVAILABLE` und
    `DEADLINE_EXCEEDED` für Transport und Timeout; das Frontend bildet jeden
    Nicht-OK-Status auf 502 ab. Bis zur Entscheidung definiert das Proto
    keinen eigenen Fehler-Enum.
2. **Streaming.** Empfehlung: unär, wie im Proto festgehalten.
    Server-Streaming oder bidirektionale Ströme bringen für eine Anfrage mit
    genau einer Bestätigung keinen Gewinn.
3. **Auth-Transport.** Das Bearer-JWT lag bisher im SOAP-Header (ADR-013).
    In gRPC gehört es in die Metadaten. Empfehlung: `authorization: Bearer
    <token>` als Metadaten-Eintrag; die Umsetzung gehört zu TASK-44/TASK-45
    und muss ADR-013 wahren.

## Konsequenzen

- Positiv: Der Vertrag ist typisiert und wird aus einer Quelle für Client
  und Server generiert; die fachliche Semantik bleibt gegenüber der WSDL
  unverändert.
- Positiv: Die Trennung bleibt strukturell erzwungen: Die Antwort kann kein
  Ergebnis tragen, der Ergebnisweg bleibt MQTT.
- Negativ: Die `soap`-Abhängigkeit, der WSDL-Spiegel unter
  `src/backend/wsdl/` und der SOAP-Endpoint müssen entfernt werden; dafür
  kommen gRPC- und Protobuf-Werkzeuge hinzu. Das ist Umsetzung (TASK-44,
  TASK-45, TASK-46), nicht dieser Record.
- Risiko: Fehlerabbildung und Metadaten-Auth sind noch nicht entschieden
  (siehe oben); TASK-43 sichert sie mit Vertrags- und Integrationstests ab.
- Vertragsgrenze: `docs/specs/calculator.wsdl` bleibt bis TASK-46
  unverändert liegen, ist aber als abgelöst markiert.
- Umsetzung: `src/**` übernimmt die Rolle `smith`, `tests/**` die Rolle
  `prover`.

## Alternativen

- **SOAP behalten:** durch die Direktive des Menschen verworfen.
- **REST/JSON statt gRPC:** verworfen; die Direktive verlangt gRPC, und ein
  typisierter Proto-Vertrag erzeugt Client und Server aus einer Quelle.
- **gRPC-Web oder Connect im Browser:** verworfen; der Browser spricht
  weiterhin REST mit dem Frontend, nur die Strecke Frontend → Backend wird
  gRPC.
- **Operator als Enum:** verworfen, weil der String die WSDL- und
  REST-Repräsentation unverändert übernimmt (siehe Entscheidung).

## Referenzen

- TASK-42: gRPC-ADR und Proto-Vertrag, SOAP ablösen
- [Proto-Vertrag](../specs/calculator.proto)
- SOAP/WSDL-Altvertrag (abgelöst): `docs/specs/calculator.wsdl`
- [ADR-005: SOAP-Library und Endpoint-Form](ADR-005-soap-library-endpoint.md)
- [ADR-013: JWT Authentication](ADR-013-jwt-authentication.md)
- [Requirements](../requirements/REQUIREMENTS.md) (System und Datenfluss,
  FR-06)
