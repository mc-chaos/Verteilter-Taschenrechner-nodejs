// TASK-26 — Rote Tests für calculation.user_id (Migration V002).
// Der Verarbeitungskern des Backends schreibt die Nutzer-ID aus dem
// geprüften Access-Token in den DB-Record. Vertrag für die Implementierung:
// createCalculateHandler in service.ts akzeptiert pro Aufruf einen optionalen
// Kontext: handler(request, { userId }). Ohne Kontext (AUTH_MODE=off) bleibt
// der Record unverändert und trägt kein userId-Feld.
import { describe, expect, it } from "vitest";
import { createCalculateHandler } from "../../../src/backend/src/service.js";
import {
  fixedNow,
  recordingDb,
  recordingMqtt,
  validRequest,
} from "./doubles.js";

type HandlerWithContext = (
  request: unknown,
  context?: { userId?: number }
) => Promise<{ status: "accepted" }>;

describe("calculation.user_id", () => {
  it("schreibt die userId aus dem Token-Kontext in den DB-Record", async () => {
    const db = recordingDb();
    const handler = createCalculateHandler({
      db,
      mqtt: recordingMqtt(),
      now: fixedNow,
    }) as HandlerWithContext;

    await handler(validRequest(), { userId: 7 });

    expect(db.records).toHaveLength(1);
    expect(db.records[0]).toMatchObject({ userId: 7 });
  });

  it("lässt den Record ohne Kontext unverändert (AUTH_MODE=off)", async () => {
    const db = recordingDb();
    const handler = createCalculateHandler({
      db,
      mqtt: recordingMqtt(),
      now: fixedNow,
    }) as HandlerWithContext;

    await handler(validRequest());

    expect(db.records).toHaveLength(1);
    expect(db.records[0]).not.toHaveProperty("userId");
  });
});
