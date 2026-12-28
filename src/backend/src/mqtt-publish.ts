// TASK-65.2.2: MQTT-Publish-Vertrag I-5 (docs/specs/mqtt.md §2/§4).
// Topic exakt taschenrechner/result, QoS 1, retain=false, Payload als
// UTF-8-JSON gemaess result.schema.json. Fehler werden an den Aufrufer
// gemeldet; die Isolation liegt im Dienst (AC-8).
import type { MqttPublishClient, ResultPayload } from "./types.js";

export const RESULT_TOPIC = "taschenrechner/result";

export function publishResult(
  client: MqttPublishClient,
  payload: ResultPayload
): Promise<void> {
  return client.publish(RESULT_TOPIC, JSON.stringify(payload), {
    qos: 1,
    retain: false,
  });
}
