// TASK-46: Der WSDL-Vertrag ist mit ADR-015 entfallen (gRPC statt SOAP).
// docs/specs/calculator.wsdl und die Backend-Kopie werden in diesem Task
// gelöscht; ein Byte-Abgleich hat keinen Gegenstand mehr. Der Host verweigert
// dem Prover rm/mv, deshalb bleibt die Datei als begründeter Skip stehen statt
// zu verschwinden (eine leere Testdatei würde vitest als Fehler werten).
import { describe, it } from "vitest";

describe.skip("WSDL-Abgleich (entfallen mit TASK-46, ADR-015)", () => {
  it.skip("src/backend/wsdl/calculator.wsdl ist byte-identisch mit der Spezifikation", () => {
    // Kein Gegenstand mehr: beide WSDL-Kopien werden gelöscht.
  });
});
