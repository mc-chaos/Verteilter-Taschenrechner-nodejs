// TASK-65.1.2: MQTT-Subscribe-Vertrag I-6 (docs/specs/mqtt.md §5).
// Das Frontend abonniert taschenrechner/result mit QoS 1 und speist jede
// Nachricht in den volatilen Ergebnis-Store. Der Broker wird durch einen
// Fake ersetzt, der die Subscription aufzeichnet und Nachrichten zustellt.
// RED: src/frontend/src/mqtt-subscribe.ts und result-store.ts fehlen
// (TASK-65.3.2).
import { beforeAll, describe, expect, it } from "vitest";
import type {
  MqttSubscribeClient,
  MqttSubscribeModule,
  ResultStore,
} from "../helpers/contracts.js";
import {
  RESULT_40,
  RESULT_41,
  RESULT_42,
  RESULT_TOPIC,
} from "../helpers/fixtures.js";
import { futureImport } from "../helpers/future.js";
import { createResultStore } from "../helpers/harness.js";

interface Subscription {
  topic: string;
  options: { qos: number };
}

function fakeClient(): {
  client: MqttSubscribeClient;
  subscriptions: Subscription[];
  deliver: (topic: string, payload: Buffer) => void;
} {
  const subscriptions: Subscription[] = [];
  let handler: ((topic: string, payload: Buffer) => void) | undefined;
  const client: MqttSubscribeClient = {
    subscribe: (topic, options) => {
      subscriptions.push({ topic, options });
    },
    on: (_event, messageHandler) => {
      handler = messageHandler;
    },
  };
  return {
    client,
    subscriptions,
    deliver: (topic, payload) => {
      if (!handler) {
        throw new Error("kein message-Handler registriert");
      }
      handler(topic, payload);
    },
  };
}

describe("MQTT-Subscribe I-6 (mqtt.md, RED)", function () {
  let mod: MqttSubscribeModule;
  let store: ResultStore;

  beforeAll(async () => {
    mod = await futureImport<MqttSubscribeModule>(
      "src/frontend/src/mqtt-subscribe.ts"
    );
  });

  it("abonniert genau das Vertragstopic mit QoS 1", async () => {
    store = await createResultStore();
    const { client, subscriptions } = fakeClient();
    mod.subscribeToResults(client, store);
    expect(subscriptions).toEqual([
      { topic: RESULT_TOPIC, options: { qos: 1 } },
    ]);
  });

  it("gueltige Nachricht landet im Store", async () => {
    store = await createResultStore();
    const { client, deliver } = fakeClient();
    mod.subscribeToResults(client, store);
    deliver(RESULT_TOPIC, Buffer.from(JSON.stringify(RESULT_42), "utf8"));
    expect(store.latest()).toEqual(RESULT_42);
    expect(store.lastSeq()).toBe(42);
  });

  it("ungueltige Nachricht wird verworfen, der Store bleibt leer", async () => {
    store = await createResultStore();
    const { client, deliver } = fakeClient();
    mod.subscribeToResults(client, store);
    deliver(RESULT_TOPIC, Buffer.from("{kein json", "utf8"));
    expect(store.latest()).toBeNull();
    expect(store.lastSeq()).toBe(0);
  });

  // TASK-65.3.1: Dedup direkt ueber die Zustellung (QoS 1 kann Duplikate
  // und Out-of-Order liefern); mqtt.md §5.3: nur seq > lastSeq wird gehalten.
  it("Duplikat und aeltere Nachricht (seq <= lastSeq) werden verworfen", async () => {
    store = await createResultStore();
    const { client, deliver } = fakeClient();
    mod.subscribeToResults(client, store);
    deliver(RESULT_TOPIC, Buffer.from(JSON.stringify(RESULT_42), "utf8"));
    deliver(RESULT_TOPIC, Buffer.from(JSON.stringify(RESULT_42), "utf8"));
    deliver(RESULT_TOPIC, Buffer.from(JSON.stringify(RESULT_40), "utf8"));
    expect(store.latest()).toEqual(RESULT_42);
    expect(store.lastSeq()).toBe(42);
  });

  it("neuere Nachricht (seq > lastSeq, Luecke erlaubt) verdraengt das gehaltene Payload", async () => {
    store = await createResultStore();
    const { client, deliver } = fakeClient();
    mod.subscribeToResults(client, store);
    deliver(RESULT_TOPIC, Buffer.from(JSON.stringify(RESULT_41), "utf8"));
    deliver(RESULT_TOPIC, Buffer.from(JSON.stringify(RESULT_42), "utf8"));
    expect(store.latest()).toEqual(RESULT_42);
    expect(store.lastSeq()).toBe(42);
  });
});
