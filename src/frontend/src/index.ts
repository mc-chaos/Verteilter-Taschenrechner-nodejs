// Start-Verdrahtung des Frontends (TASK-15, AC #4). Die Fabrik
// createFrontendService führt createApp, den MQTT-Subscriber und die
// Datenbankverbindung zusammen und liefert ein startfertiges Handle
// { app, listen, close }. Alle Abhängigkeiten (SOAP-Client, pg-Client,
// MQTT-Client, publicDir) werden injiziert, damit der Dienst ohne echten
// Broker, ohne echte Datenbank und ohne echtes Backend prüfbar bleibt.

import type { Server } from "node:http";
import { createApp } from "./app.js";
import { createResultStore } from "./result-store.js";
import { createHistoryRepository } from "./history-repository.js";
import type { HistoryPgClient } from "./history-repository.js";
import { startResultSubscriber } from "./mqtt-subscriber.js";
import type { MqttClientLike } from "./mqtt-subscriber.js";
import type { SoapCalculator } from "./soap-calculator.js";

export interface FrontendServiceDeps {
  soap: SoapCalculator;
  pgClient: HistoryPgClient;
  mqttClient: MqttClientLike;
  publicDir?: string;
}

export interface FrontendService {
  app: ReturnType<typeof createApp>;
  listen(port: number, host: string): Promise<Server>;
  close(): Promise<void>;
}

export function createFrontendService(
  deps: FrontendServiceDeps
): FrontendService {
  const { soap, pgClient, mqttClient, publicDir } = deps;
  const store = createResultStore();
  const history = createHistoryRepository(pgClient);
  const app = createApp({ soap, history, store, publicDir });
  startResultSubscriber(mqttClient, store);

  let server: Server | null = null;

  return {
    app,
    async listen(port: number, host: string): Promise<Server> {
      const instance = app.listen(port, host);
      server = instance;
      await new Promise<void>((resolve, reject) => {
        instance.once("listening", resolve);
        instance.once("error", reject);
      });
      return instance;
    },
    async close(): Promise<void> {
      const instance = server;
      if (instance !== null && instance.listening) {
        instance.closeAllConnections();
        await new Promise<void>((resolve, reject) => {
          instance.close((err) => (err ? reject(err) : resolve()));
        });
      }
    },
  };
}
