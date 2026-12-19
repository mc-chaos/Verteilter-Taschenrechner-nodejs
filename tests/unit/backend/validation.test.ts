// Eingabevalidierung (AC-5, FR-02/03): Schemaverstöße erzeugen soap:Client.
// Geprüft wird das Verhalten am Handler: kein DB-Write, kein Publish bei Ablehnung.
import { describe, it, expect } from "vitest";
import { createCalculateHandler } from "../../../src/backend/src/service";
import { ClientFault } from "../../../src/backend/src/faults";
import { validRequest, recordingDb, recordingMqtt, fixedNow } from "./doubles";

function setup() {
  const db = recordingDb();
  const mqtt = recordingMqtt();
  const handler = createCalculateHandler({ db, mqtt, now: fixedNow });
  return { db, mqtt, handler };
}

const isClientFault = (e: unknown): boolean =>
  e instanceof ClientFault && (e as ClientFault).faultCode === "soap:Client";

describe("Eingabevalidierung → soap:Client", () => {
  it.each([
    ["operandA = 0", { operandA: 0 }],
    ["operandA = 10000", { operandA: 10000 }],
    ["operandA = -1", { operandA: -1 }],
    ["operandA = 1.5", { operandA: 1.5 }],
    ["operandB = 0", { operandB: 0 }],
    ["operandB = 10000", { operandB: 10000 }],
    ['operandB = "abc"', { operandB: "abc" }],
    ['operator = "%"', { operator: "%" }],
    ['operator = ""', { operator: "" }],
    ["operator fehlt", { operator: undefined }],
    ["requestId ungültig", { requestId: "not-a-uuid" }],
    ["requestId UUIDv1", { requestId: "3f2b8c1e-9d4a-1f6b-8c2e-1a5d7e9f0b3c" }],
    [
      "requestId großgeschrieben",
      { requestId: "3F2B8C1E-9D4A-4F6B-8C2E-1A5D7E9F0B3C" },
    ],
    ["requestId fehlt", { requestId: undefined }],
  ])("lehnt %s ab, ohne Write und ohne Publish", async (_label, overrides) => {
    const { db, mqtt, handler } = setup();
    await expect(handler(validRequest(overrides))).rejects.toSatisfy(
      isClientFault
    );
    expect(db.insert).not.toHaveBeenCalled();
    expect(mqtt.publish).not.toHaveBeenCalled();
  });

  it.each([[null], ["text"], [42], [{}], [{ operandA: 3 }]])(
    "lehnt unvollständige Anfrage %j ab",
    async (req) => {
      const { db, mqtt, handler } = setup();
      await expect(handler(req)).rejects.toSatisfy(isClientFault);
      expect(db.insert).not.toHaveBeenCalled();
      expect(mqtt.publish).not.toHaveBeenCalled();
    }
  );

  it("akzeptiert die gültigen Randwerte 1 und 9999", async () => {
    const { handler } = setup();
    await expect(
      handler(validRequest({ operandA: 1, operandB: 9999, operator: "-" }))
    ).resolves.toEqual({ status: "accepted" });
  });
});
