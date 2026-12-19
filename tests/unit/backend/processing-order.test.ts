// Reihenfolge (AC-4, database.md §3, mqtt.md §4): Write → Publish → Ack.
// Die Reihenfolge wird über ein Ereignisprotokoll und ein Publish-Gate
// beobachtbar gemacht, nicht nur über das Endergebnis.
import { describe, it, expect, vi } from "vitest";
import { createCalculateHandler } from "../../../src/backend/src/service";
import { validRequest, fixedNow } from "./doubles";

describe("Verarbeitungsreihenfolge Write → Publish → Ack", () => {
  it("DB-Write vor MQTT-Publish vor SOAP-Ack (Ereignisprotokoll)", async () => {
    const events: string[] = [];
    const db = {
      insert: vi.fn(async () => {
        events.push("db:write");
        return { seq: 7 };
      }),
    };
    const mqtt = {
      publish: vi.fn(async () => {
        events.push("mqtt:publish");
      }),
    };
    const handler = createCalculateHandler({ db, mqtt, now: fixedNow });

    await handler(validRequest()).then((r) => {
      events.push("soap:ack");
      return r;
    });

    expect(events).toEqual(["db:write", "mqtt:publish", "soap:ack"]);
  });

  it("Ack wartet auf den Abschluss des Publish (Publish strikt vor Ack)", async () => {
    let releasePublish!: () => void;
    const publishGate = new Promise<void>((resolve) => {
      releasePublish = resolve;
    });
    let publishStarted = false;
    const db = { insert: vi.fn(async () => ({ seq: 7 })) };
    const mqtt = {
      publish: vi.fn(async () => {
        publishStarted = true;
        await publishGate;
      }),
    };
    const handler = createCalculateHandler({ db, mqtt, now: fixedNow });

    let acked = false;
    const pending = handler(validRequest()).then((r) => {
      acked = true;
      return r;
    });

    await vi.waitFor(() => {
      expect(publishStarted).toBe(true);
    });
    expect(db.insert).toHaveBeenCalledTimes(1);
    expect(acked).toBe(false); // Ack darf nicht vor fertigem Publish erfolgen

    releasePublish();
    await pending;
    expect(acked).toBe(true);
  });
});
