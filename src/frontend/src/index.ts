// Start-Verdrahtung des Frontends (TASK-15, AC #4). Die Fabrik
// createFrontendService führt createApp, den MQTT-Subscriber und die
// Datenbankverbindung zusammen und liefert ein startfertiges Handle
// { app, listen, close }. Alle Abhängigkeiten (gRPC-Rechner, pg-Client,
// MQTT-Client, publicDir) werden injiziert, damit der Dienst ohne echten
// Broker, ohne echte Datenbank und ohne echtes Backend prüfbar bleibt.

import type { Server } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import type { AuthDependencies } from "./app.js";
import { createResultStore } from "./result-store.js";
import { createHistoryRepository } from "./history-repository.js";
import type { HistoryPgClient } from "./history-repository.js";
import { startResultSubscriber } from "./mqtt-subscriber.js";
import type { MqttClientLike } from "./mqtt-subscriber.js";
import { createUserResultStore } from "./result-ownership.js";
import type { UserResultStore } from "./result-ownership.js";
import type { Calculator } from "./grpc-calculator.js";

export interface FrontendServiceDeps {
  calculator: Calculator;
  pgClient: HistoryPgClient;
  mqttClient: MqttClientLike;
  publicDir?: string;
  auth?: AuthDependencies;
  userResults?: UserResultStore;
}

export interface FrontendService {
  app: ReturnType<typeof createApp>;
  listen(port: number, host: string): Promise<Server>;
  close(): Promise<void>;
}

export function createFrontendService(
  deps: FrontendServiceDeps
): FrontendService {
  const { calculator, pgClient, mqttClient, publicDir, auth } = deps;
  const store = createResultStore();
  const userResults = deps.userResults ?? createUserResultStore();
  const history = createHistoryRepository(pgClient);
  const app = createApp({
    calculator,
    history,
    store,
    userResults,
    ...(auth === undefined ? {} : { auth }),
    ...(publicDir === undefined ? {} : { publicDir }),
  });
  startResultSubscriber(mqttClient, store, userResults);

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

// Produktiver Einstiegspunkt (TASK-7, Schritt 1): startet die Verdrahtung nur,
// wenn dieses Modul direkt ausgeführt wird (npx tsx src/frontend/src/index.ts).
// Beim Import aus Tests bleibt die Fabrik createFrontendService unverändert.
const isMainModule =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) ===
    path.resolve(fileURLToPath(import.meta.url));

if (isMainModule) {
  import("./bootstrap.js").then(({ bootstrap }) =>
    bootstrap().catch((error: unknown) => {
      console.error("Frontend-Start fehlgeschlagen:", error);
      process.exit(1);
    })
  );
}
