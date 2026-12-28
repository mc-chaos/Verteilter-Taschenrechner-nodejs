// TASK-65.3.2: Frontend-Einstiegspunkt (Workspace src/frontend).
// Re-exportiert die Einstiegspunkte des Frontend-Service; die Laufzeit-
// Verdrahtung (HTTPS auf Port 8150, MQTT-Client, gRPC-Client, pg-Pool)
// folgt in der Stack-Aufgabe (TASK-65.5.1).
export {
  createFrontendApp,
  createFrontendHttpsApp,
  type FrontendTlsOptions,
} from "./app.js";
export { createResultStore } from "./result-store.js";
export { RESULT_TOPIC, subscribeToResults } from "./mqtt-subscribe.js";
export { createHistoryReader } from "./history.js";
