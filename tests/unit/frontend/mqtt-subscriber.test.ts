// TASK-5 — Rote Tests für den MQTT-Subscriber des Frontends (mqtt.md I-6).
// Abonnement auf taschenrechner/result mit QoS 1; Dedup über seq (seq <=
// lastSeq wird verworfen); ungültige Payloads werden verworfen; der Speicher
// wird nur bei gültigen, neueren Nachrichten aktualisiert. Der Broker ist ein
// Testdouble, es läuft kein echter Stack.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  startResultSubscriber,
  type MqttClientLike,
} from "../../../src/frontend/src/mqtt-subscriber.js";
import { createResultStore } from "../../../src/frontend/src/result-store.js";
import { makeResult, OTHER_REQUEST_ID, RESULT_TOPIC } from "./helpers.js";

interface FakeMqttClient extends MqttClientLike {
  subscriptions: Array<{ topic: string; opts: { qos: 1 } }>;
  hasHandler(): boolean;
  emit(topic: string, payload: string | Buffer): void;
}

function fakeMqttClient(): FakeMqttClient {
  const subscriptions: Array<{ topic: string; opts: { qos: 1 } }> = [];
  let handler: ((topic: string, payload: Buffer) => void) | undefined;
  return {
    subscriptions,
    subscribe(topic: string, opts: { qos: 1 }) {
      subscriptions.push({ topic, opts });
    },
    on(_event: "message", listener: (topic: string, payload: Buffer) => void) {
      handler = listener;
    },
    hasHandler() {
      return handler !== undefined;
    },
    emit(topic: string, payload: string | Buffer) {
      if (!handler) {
        throw new Error("kein Message-Handler registriert");
      }
      handler(
        topic,
        typeof payload === "string" ? Buffer.from(payload, "utf8") : payload
      );
    },
  };
}

function setup() {
  const client = fakeMqttClient();
  const store = createResultStore();
  startResultSubscriber(client, store);
  return { client, store };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("MQTT-Subscriber — Abonnement", () => {
  it("abonniert beim Start exakt das Topic taschenrechner/result mit QoS 1", () => {
    const { client } = setup();
    expect(client.subscriptions).toEqual([
      { topic: RESULT_TOPIC, opts: { qos: 1 } },
    ]);
    expect(client.hasHandler()).toBe(true);
  });
});

describe("MQTT-Subscriber — gültige Nachrichten", () => {
  it("speichert einen gültigen Payload und setzt lastSeq", () => {
    const { client, store } = setup();
    const payload = makeResult(42);
    client.emit(RESULT_TOPIC, JSON.stringify(payload));
    expect(store.getLatest()).toEqual(payload);
    expect(store.getLastSeq()).toBe(42);
  });

  it("akzeptiert eine Lücke in der Sequenz (seq 50 nach 42)", () => {
    const { client, store } = setup();
    client.emit(RESULT_TOPIC, JSON.stringify(makeResult(42)));
    const newer = makeResult(50, { requestId: OTHER_REQUEST_ID });
    client.emit(RESULT_TOPIC, JSON.stringify(newer));
    expect(store.getLatest()).toEqual(newer);
    expect(store.getLastSeq()).toBe(50);
  });
});

describe("MQTT-Subscriber — Deduplikation (mqtt.md §5.3)", () => {
  it("verwirft ein Duplikat mit gleicher seq, auch mit anderem Inhalt", () => {
    const { client, store } = setup();
    const original = makeResult(42);
    client.emit(RESULT_TOPIC, JSON.stringify(original));
    const duplicate = makeResult(42, {
      requestId: OTHER_REQUEST_ID,
      result: 8,
    });
    client.emit(RESULT_TOPIC, JSON.stringify(duplicate));
    expect(store.getLatest()).toEqual(original);
    expect(store.getLastSeq()).toBe(42);
  });

  it("verwirft eine ältere seq (41 nach 42)", () => {
    const { client, store } = setup();
    const original = makeResult(42);
    client.emit(RESULT_TOPIC, JSON.stringify(original));
    client.emit(
      RESULT_TOPIC,
      JSON.stringify(makeResult(41, { requestId: OTHER_REQUEST_ID }))
    );
    expect(store.getLatest()).toEqual(original);
    expect(store.getLastSeq()).toBe(42);
  });
});

describe("MQTT-Subscriber — ungültige Payloads", () => {
  const base = { ...makeResult(43) } as Record<string, unknown>;
  const withoutResult = { ...base };
  delete withoutResult.result;
  const cases = [
    { name: "kein JSON", payload: "das ist kein JSON" },
    {
      name: "Pflichtfeld result fehlt",
      payload: JSON.stringify(withoutResult),
    },
    { name: "seq 0 (Minimum 1)", payload: JSON.stringify({ ...base, seq: 0 }) },
    {
      name: "seq nicht ganzzahlig",
      payload: JSON.stringify({ ...base, seq: 1.5 }),
    },
    { name: "operandA 0", payload: JSON.stringify({ ...base, operandA: 0 }) },
    {
      name: "operandB 10000",
      payload: JSON.stringify({ ...base, operandB: 10000 }),
    },
    {
      name: "unbekannter Operator",
      payload: JSON.stringify({ ...base, operator: "%" }),
    },
    {
      name: "zusätzliche Eigenschaft",
      payload: JSON.stringify({ ...base, extra: true }),
    },
    {
      name: "requestId keine UUID",
      payload: JSON.stringify({ ...base, requestId: "kein-uuid" }),
    },
    {
      name: "timestamp kein Zeitstempel",
      payload: JSON.stringify({ ...base, timestamp: "keine-zeit" }),
    },
    {
      name: "result als String",
      payload: JSON.stringify({ ...base, result: "7" }),
    },
    {
      name: "result außerhalb des Bereichs",
      payload: JSON.stringify({ ...base, result: 99980002 }),
    },
  ];

  it.each(cases)(
    "$name: wird verworfen, der Speicher bleibt leer",
    ({ payload }) => {
      const log = vi.spyOn(console, "log").mockImplementation(() => {});
      const { client, store } = setup();
      client.emit(RESULT_TOPIC, payload);
      expect(store.getLatest()).toBeNull();
      expect(store.getLastSeq()).toBe(0);
      // mqtt.md §5.3: invalid payload → discard + stdout log. Geloggt wird
      // ausschließlich die feste Meldung, niemals der Payload-Inhalt.
      expect(log).toHaveBeenCalledTimes(1);
      expect(log).toHaveBeenCalledWith(
        "MQTT-Ergebnis verworfen: ungültiger Payload"
      );
    }
  );

  it("lässt den zuletzt gültigen Speicher unverändert, wenn eine ungültige Nachricht folgt", () => {
    const { client, store } = setup();
    const original = makeResult(42);
    client.emit(RESULT_TOPIC, JSON.stringify(original));
    client.emit(
      RESULT_TOPIC,
      JSON.stringify({ ...makeResult(43), operator: "%" })
    );
    expect(store.getLatest()).toEqual(original);
    expect(store.getLastSeq()).toBe(42);
  });

  it("ignoriert Nachrichten auf anderen Topics", () => {
    const { client, store } = setup();
    client.emit("taschenrechner/other", JSON.stringify(makeResult(42)));
    expect(store.getLatest()).toBeNull();
    expect(store.getLastSeq()).toBe(0);
  });
});

describe("MQTT-Subscriber — Verwerfungs-Log (mqtt.md §5.3)", () => {
  it("schreibt bei einem Duplikat (seq == lastSeq) kein Log", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const { client } = setup();
    client.emit(RESULT_TOPIC, JSON.stringify(makeResult(42)));
    client.emit(
      RESULT_TOPIC,
      JSON.stringify(makeResult(42, { requestId: OTHER_REQUEST_ID }))
    );
    // QoS-1-Duplikat ist kein ungültiger Payload: stille Verwerfung.
    expect(log).not.toHaveBeenCalled();
  });

  it("schreibt bei einer älteren seq (seq < lastSeq) kein Log", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const { client } = setup();
    client.emit(RESULT_TOPIC, JSON.stringify(makeResult(42)));
    client.emit(RESULT_TOPIC, JSON.stringify(makeResult(41)));
    expect(log).not.toHaveBeenCalled();
  });

  it("schreibt bei einer gültigen, neueren Nachricht kein Log", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const { client, store } = setup();
    client.emit(RESULT_TOPIC, JSON.stringify(makeResult(42)));
    expect(store.getLastSeq()).toBe(42);
    expect(log).not.toHaveBeenCalled();
  });
});
