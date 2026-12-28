// gRPC-Client des Frontends über echten Transport (ADR-015).
//
// Der Dateiname ist ein Rest aus der SOAP-Zeit: der Inhalt prüft seit
// TASK-46 den gRPC-Client (createGrpcCalculator, grpc-calculator.ts) gegen
// einen echten gRPC-Server auf einem ephemeren Loopback-Port. Die Umbenennung
// nach grpc-client.test.ts steht noch aus (Host verweigert dem Prover rm/mv).
//
// Geprüft wird Verhalten an der Schnittstelle: die Anfrage erreicht das
// Backend unverändert, ein Nicht-OK-Status und ein Transportfehler lehnen ab,
// und die 5000-ms-Grenze greift auf echtem Transport (nicht nur als
// withTimeout-Hülle). Die konkrete Fehlerabbildung (UNAVAILABLE,
// DEADLINE_EXCEEDED) ist ADR-015, offene Entscheidung 1, und wird hier
// bewusst nicht festgeschrieben — nur die Ablehnung selbst.
import net from "node:net";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import type { CalculateHandlerDeps } from "../../../src/backend/src/service.js";
import { createGrpcCalculator } from "../../../src/frontend/src/grpc-calculator.js";
import type {
  CalculationRequest,
  GrpcCalculator,
} from "../../../src/frontend/src/grpc-calculator.js";
import { GRPC_PROTO_PATH } from "../backend/grpc-config.js";
import {
  validRequest,
  recordingDb,
  recordingMqtt,
  fixedNow,
  REQUEST_ID,
} from "../backend/doubles.js";

const LOOPBACK = "127.0.0.1";

interface GrpcServerHandle {
  host: string;
  port: number;
  close: () => Promise<void>;
}

interface GrpcServerFactory {
  (options: {
    port: number;
    deps: CalculateHandlerDeps;
    protoPath?: string;
  }): Promise<GrpcServerHandle>;
}

async function startBackend(
  deps: CalculateHandlerDeps
): Promise<GrpcServerHandle> {
  const mod = (await import("../../../src/backend/src/grpc-server")) as Record<
    string,
    unknown
  >;
  expect(
    typeof mod.createGrpcServer,
    "src/backend/src/grpc-server.ts muss die Fabrik createGrpcServer exportieren (TASK-44)"
  ).toBe("function");
  const factory = mod.createGrpcServer as GrpcServerFactory;
  return factory({ port: 0, deps, protoPath: GRPC_PROTO_PATH });
}

// Die Testdaten aus doubles.ts sind bewusst als Record typisiert (der Handler
// nimmt unknown); der Client verlangt den Vertragstyp. Eine Stelle castet.
function request(overrides: Record<string, unknown> = {}): CalculationRequest {
  return validRequest(overrides) as unknown as CalculationRequest;
}

const cleanups: Array<() => Promise<void> | void> = [];

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) {
    await cleanup();
  }
});

async function clientFor(handle: GrpcServerHandle): Promise<GrpcCalculator> {
  const calculator = await createGrpcCalculator({
    protoPath: GRPC_PROTO_PATH,
    address: `${handle.host}:${handle.port}`,
  });
  cleanups.push(() => calculator.close());
  return calculator;
}

// Ein TCP-Peer, der die Verbindung annimmt und dann schweigt: gRPC kann den
// HTTP/2-Handshake nicht abschließen, der Aufruf läuft in seine Deadline.
async function startSilentPeer(): Promise<{ port: number }> {
  const sockets = new Set<net.Socket>();
  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    socket.on("error", () => sockets.delete(socket));
  });
  await new Promise<void>((resolve) => server.listen(0, LOOPBACK, resolve));
  cleanups.push(
    () =>
      new Promise<void>((resolve) => {
        for (const socket of sockets) socket.destroy();
        server.close(() => resolve());
      })
  );
  return { port: (server.address() as AddressInfo).port };
}

// Ein Port, auf dem sicher niemand lauscht (kurz belegt, dann freigegeben).
async function closedPort(): Promise<number> {
  const server = net.createServer();
  await new Promise<void>((resolve) => server.listen(0, LOOPBACK, resolve));
  const port = (server.address() as AddressInfo).port;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return port;
}

describe("createGrpcCalculator — echter Transport zum Backend", () => {
  it("reicht die Anfrage unverändert ans Backend weiter und wartet nur auf das Ack", async () => {
    const db = recordingDb(42);
    const mqtt = recordingMqtt();
    const handle = await startBackend({ db, mqtt, now: fixedNow });
    cleanups.push(() => handle.close());
    const calculator = await clientFor(handle);

    await expect(
      calculator.calculate({
        requestId: REQUEST_ID,
        operandA: 3,
        operandB: 4,
        operator: "+",
      })
    ).resolves.toBeUndefined();

    // Die unveränderten Werte haben den Verarbeitungskern erreicht; das
    // Ergebnis geht in DB und MQTT, nie in die Antwort.
    expect(db.records).toEqual([
      {
        requestId: REQUEST_ID,
        operandA: 3,
        operandB: 4,
        operator: "+",
        result: 7,
        timestamp: "2026-11-30T19:40:00.123Z",
      },
    ]);
    expect(mqtt.messages).toHaveLength(1);
    expect(JSON.parse(mqtt.messages[0].payload)).toMatchObject({
      seq: 42,
      requestId: REQUEST_ID,
      result: 7,
    });
  });

  it("reicht einen gRPC-Fehlerstatus als Ablehnung weiter", async () => {
    const db = recordingDb();
    const mqtt = recordingMqtt();
    const handle = await startBackend({ db, mqtt, now: fixedNow });
    cleanups.push(() => handle.close());
    const calculator = await clientFor(handle);

    // operandA = 0 ist ein Schemaverstoß: das Backend lehnt ab, der Client
    // darf daraus keinen Erfolg machen.
    await expect(
      calculator.calculate(request({ operandA: 0 }))
    ).rejects.toThrow();
    expect(db.insert).not.toHaveBeenCalled();
    expect(mqtt.publish).not.toHaveBeenCalled();
  });

  it("reicht einen Transportfehler als Ablehnung weiter", async () => {
    const port = await closedPort();
    const calculator = await createGrpcCalculator({
      protoPath: GRPC_PROTO_PATH,
      address: `${LOOPBACK}:${port}`,
    });
    cleanups.push(() => calculator.close());

    await expect(calculator.calculate(request())).rejects.toThrow();
  });
});

describe("createGrpcCalculator — 5000-ms-Grenze auf echtem Transport", () => {
  it("lehnt nach 5000 ms ab, wenn das Backend nicht antwortet", async () => {
    // Die 5000 ms müssen real verstreichen; Vitest-Default (5000 ms) ist zu
    // knapp, deshalb explizit großzügiger.
    const peer = await startSilentPeer();
    const calculator = await createGrpcCalculator({
      protoPath: GRPC_PROTO_PATH,
      address: `${LOOPBACK}:${peer.port}`,
    });
    cleanups.push(() => calculator.close());

    const started = Date.now();
    let reason: unknown;
    await expect(
      calculator.calculate(request()).then(
        () => undefined,
        (error: unknown) => {
          reason = error;
          throw error;
        }
      )
    ).rejects.toThrow();
    const elapsed = Date.now() - started;

    expect(reason).toBeInstanceOf(Error);
    // Die Grenze aus rest.yaml (I-2) greift wirklich: nicht sofort, aber
    // nach rund 5000 ms.
    expect(elapsed).toBeGreaterThanOrEqual(4900);
    expect(elapsed).toBeLessThan(9000);
  }, 20000);
});
