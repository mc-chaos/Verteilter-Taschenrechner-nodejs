// Vertrag des Verarbeitungskerns (AC-2/AC-5, ADR-015 "Unveränderliche
// Semantik"): Die Antwort ist ausschließlich die Bestätigung accepted, ein
// interner Fehler ist ein Serverfehler und löst keinen Publish aus.
//
// Der Dateiname ist ein Rest aus der SOAP-Zeit; die SOAP-Faultcodes
// (soap:Client/soap:Server) sind mit ADR-015 entfallen. Die Umbenennung nach
// service-contract.test.ts steht noch aus (Host verweigert dem Prover rm/mv).
// Die Abbildung auf gRPC-Status prüft soap-endpoint.test.ts über den echten
// Transport, die Fehlerklassifikation prüft validation.test.ts.
import { describe, it, expect, vi } from "vitest";
import { createCalculateHandler } from "../../../src/backend/src/service";
import { ServerFault } from "../../../src/backend/src/faults";
import { validRequest, recordingDb, recordingMqtt, fixedNow } from "./doubles";

describe("Vertrag des Verarbeitungskerns Calculate", () => {
  it("antwortet ausschließlich mit status accepted — kein Ergebnis, kein seq, kein timestamp", async () => {
    const db = recordingDb(42);
    const mqtt = recordingMqtt();
    const handler = createCalculateHandler({ db, mqtt, now: fixedNow });

    const response = await handler(validRequest());

    expect(response).toEqual({ status: "accepted" });
    expect(Object.keys(response)).toEqual(["status"]);
    expect(response).not.toHaveProperty("result");
    expect(response).not.toHaveProperty("seq");
    expect(response).not.toHaveProperty("timestamp");
    expect(response).not.toHaveProperty("requestId");
  });

  it("interner Fehler (DB-Write schlägt fehl) → ServerFault, kein Publish, kein Ack", async () => {
    const db = {
      insert: vi.fn(async () => {
        throw new Error("DB nicht erreichbar");
      }),
    };
    const mqtt = recordingMqtt();
    const handler = createCalculateHandler({ db, mqtt, now: fixedNow });

    await expect(handler(validRequest())).rejects.toBeInstanceOf(ServerFault);
    expect(mqtt.publish).not.toHaveBeenCalled();
    expect(mqtt.messages).toHaveLength(0);
  });
});
