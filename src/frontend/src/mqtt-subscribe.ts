// TASK-65.3.2: MQTT-Subscribe-Vertrag I-6 (docs/specs/mqtt.md §5).
// Abonniert taschenrechner/result mit QoS 1 und speist jede Nachricht als
// UTF-8-Text in den volatilen Ergebnis-Store. Unparsbare/ungueltige
// Nachrichten werden vom Store verworfen; der Subscriber loggt sie.
import type { MqttSubscribeClient, ResultStore } from "./types.js";

export const RESULT_TOPIC = "taschenrechner/result";

export function subscribeToResults(
  client: MqttSubscribeClient,
  store: ResultStore
): void {
  client.subscribe(RESULT_TOPIC, { qos: 1 });
  client.on("message", (_topic, payload) => {
    const raw = payload.toString("utf8");
    if (!store.accept(raw)) {
      console.error("MQTT result discarded (invalid or duplicate)", raw);
    }
  });
}
