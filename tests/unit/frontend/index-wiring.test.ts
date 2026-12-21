// TASK-15 — Rote Tests für die Start-Verdrahtung in index.ts (AC #4).
// index.ts muss den Dienst verdrahten: createApp, MQTT-Client,
// Datenbankverbindung und listen(). Damit das ohne echten Broker, ohne echte
// Datenbank und ohne echtes Backend prüfbar ist, exportiert index.ts eine
// Fabrik createFrontendService, die injizierte Doubles entgegennimmt und ein
// startfertiges Handle { app, listen, close } liefert. Der Test beweist, dass
// die Verdrahtung alle vier Stücke zusammenführt und der Dienst lauscht.
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createFrontendService } from "../../../src/frontend/src/index.js";
import type { Calculator } from "../../../src/frontend/src/grpc-calculator.js";
import {
  makeResult,
  OTHER_REQUEST_ID,
  postJson,
  RESULT_TOPIC,
  validRequest,
} from "./helpers.js";
import {
  createFakeMqtt,
  createFakePg,
  createStaticFixtures,
  twelveDbRows,
  type FakeMqttClient,
  type FakePgClient,
  type StaticFixtures,
} from "./runtime-doubles.js";

let fixtures: StaticFixtures;
const servers: Server[] = [];

beforeAll(() => {
  fixtures = createStaticFixtures();
});

afterAll(() => {
  fixtures.cleanup();
});

async function closeServer(server: Server): Promise<void> {
  if (!server.listening) {
    return;
  }
  server.closeAllConnections();
  await new Promise<void>((resolve, reject) =>
    server.close((err) => (err ? reject(err) : resolve()))
  );
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map(closeServer));
  vi.restoreAllMocks();
});

interface Wired {
  baseUrl: string;
  server: Server;
  pg: FakePgClient;
  mqtt: FakeMqttClient;
  calculator: Calculator;
  close(): Promise<void>;
}

async function boot(): Promise<Wired> {
  const pg = createFakePg(twelveDbRows());
  const mqtt = createFakeMqtt();
  const calculator: Calculator = { calculate: vi.fn(async () => {}) };
  const service = await createFrontendService({
    calculator,
    pgClient: pg,
    mqttClient: mqtt,
    publicDir: fixtures.dir,
  });
  const server = await service.listen(0, "localhost");
  servers.push(server);
  const port = (server.address() as AddressInfo).port;
  return {
    baseUrl: `http://localhost:${port}`,
    server,
    pg,
    mqtt,
    calculator,
    close: () => service.close(),
  };
}

describe("createFrontendService — Verdrahtung und Startbereitschaft", () => {
  it("verdrahtet createApp und listen(): der Dienst lauscht und bedient REST und statische WebUI", async () => {
    const wired = await boot();
    expect(wired.server.listening).toBe(true);
    const result = await fetch(`${wired.baseUrl}/api/result`);
    expect(result.status).toBe(204);
    const page = await fetch(`${wired.baseUrl}/`);
    expect(page.status).toBe(200);
    expect(await page.text()).toBe(fixtures.files["index.html"]);
  });

  it("verdrahtet den MQTT-Client: Abonnement auf taschenrechner/result QoS 1 und Ergebnis über /api/result", async () => {
    const wired = await boot();
    expect(wired.mqtt.subscriptions).toEqual([
      { topic: RESULT_TOPIC, opts: { qos: 1 } },
    ]);
    expect(wired.mqtt.hasHandler()).toBe(true);
    const payload = makeResult(42);
    wired.mqtt.emit(RESULT_TOPIC, JSON.stringify(payload));
    const res = await fetch(`${wired.baseUrl}/api/result`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(payload);
  });

  it("verdrahtet die Datenbankverbindung: der Verlauf wird frisch über das pg-Double gelesen", async () => {
    const wired = await boot();
    const res = await fetch(`${wired.baseUrl}/api/history`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.entries.length).toBe(10);
    expect(body.entries[0].seq).toBe(42);
    expect(body.entries[0].requestId).toBe(OTHER_REQUEST_ID);
    expect(wired.pg.calls.length).toBeGreaterThanOrEqual(1);
  });

  it("verdrahtet den gRPC-Client: POST /api/calculation erreicht den injizierten gRPC-Client", async () => {
    const wired = await boot();
    const res = await postJson(wired.baseUrl, validRequest());
    expect(res.status).toBe(202);
    expect(wired.calculator.calculate).toHaveBeenCalledTimes(1);
    expect(wired.calculator.calculate).toHaveBeenCalledWith({
      requestId: validRequest().requestId,
      operandA: 3,
      operandB: 4,
      operator: "+",
    });
  });

  it("close() beendet den Dienst und schließt den Listener", async () => {
    const wired = await boot();
    expect(wired.server.listening).toBe(true);
    await wired.close();
    expect(wired.server.listening).toBe(false);
  });
});
