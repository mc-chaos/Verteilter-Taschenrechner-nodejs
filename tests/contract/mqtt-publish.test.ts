// TASK-65.1.2: MQTT-Publish-Vertrag I-5 (docs/specs/mqtt.md §2/§4).
// Topic exakt taschenrechner/result, QoS 1, retain=false, Payload als
// UTF-8-JSON gemaess result.schema.json. Der Broker wird durch einen Fake
// ersetzt, der die Publish-Argumente aufzeichnet.
// RED: src/backend/src/mqtt-publish.ts fehlt (TASK-65.2.2).
import { beforeAll, describe, expect, it } from "vitest";
import type {
  MqttPublishClient,
  MqttPublishModule,
} from "../helpers/contracts.js";
import { RESULT_42, RESULT_TOPIC } from "../helpers/fixtures.js";
import { futureImport } from "../helpers/future.js";
import { validateResultPayload } from "../helpers/result-schema.js";

interface Published {
  topic: string;
  message: string;
  options: { qos: number; retain: boolean };
}

function recordingClient(): {
  client: MqttPublishClient;
  published: Published[];
} {
  const published: Published[] = [];
  const client: MqttPublishClient = {
    publish: async (topic, message, options) => {
      published.push({ topic, message, options });
    },
  };
  return { client, published };
}

describe("MQTT-Publish I-5 (mqtt.md, RED)", function () {
  let mod: MqttPublishModule;

  beforeAll(async () => {
    mod = await futureImport<MqttPublishModule>(
      "src/backend/src/mqtt-publish.ts"
    );
  });

  it("Topic-Konstante ist exakt taschenrechner/result", function () {
    expect(mod.RESULT_TOPIC).toBe(RESULT_TOPIC);
  });

  it("publish: ein Publish mit QoS 1 und retain=false auf dem Vertragstopic", async () => {
    const { client, published } = recordingClient();
    await mod.publishResult(client, RESULT_42);
    expect(published).toHaveLength(1);
    expect(published[0].topic).toBe("taschenrechner/result");
    expect(published[0].options).toEqual({ qos: 1, retain: false });
  });

  it("publish: Payload ist UTF-8-JSON und schema-gueltig, Werte unveraendert", async () => {
    const { client, published } = recordingClient();
    await mod.publishResult(client, RESULT_42);
    const payload: unknown = JSON.parse(published[0].message);
    expect(payload).toEqual(RESULT_42);
    expect(validateResultPayload(payload)).toEqual([]);
  });

  it("Publish-Fehler wird an den Aufrufer gemeldet (Isolation liegt im Dienst, AC-8)", async () => {
    const client: MqttPublishClient = {
      publish: async () => {
        throw new Error("broker down");
      },
    };
    await expect(mod.publishResult(client, RESULT_42)).rejects.toThrow();
  });
});
