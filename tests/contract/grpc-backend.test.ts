// TASK-65.2.1: gRPC-Vertrag mit echtem Dienst (Integration, RED).
// Verdrahtet createCalculatorService (Fake-DB/MQTT) in den echten gRPC-Server
// und spricht ihn mit einem echten Client aus calculator.proto an. Geprueft:
// Ack nur status=accepted (FR-06), Validierungsfehler -> gRPC-Status != OK
// ohne DB-Write/Publish, UNIQUE 23505 -> != OK ohne Publish, Publish-Fehler
// nicht fatal (AC-8) und NFR-06: der Server bindet nur 127.0.0.1.
// Die konkrete Fehlercode-Abbildung ist an den Council delegiert (ADR-015);
// gepinnt wird deshalb "nicht OK", nicht ein bestimmter Code.
// RED: src/backend/src/{service,grpc-server}.ts fehlen (TASK-65.2.2).
import * as net from "node:net";
import * as grpc from "@grpc/grpc-js";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type {
  BackendServiceModule,
  GrpcServerHandle,
} from "../helpers/contracts.js";
import {
  backendHarness,
  calcRequest,
  rawRequest,
  type BackendHarness,
} from "../helpers/backend.js";
import {
  calculateOnce,
  loadCalculatorCtor,
  startBackendGrpc,
  type CalculatorClient,
} from "../helpers/grpc.js";
import { futureImport } from "../helpers/future.js";
import { validateResultPayload } from "../helpers/result-schema.js";

/** TCP-Probe: verbindet sich host:port und meldet, ob der Connect gelang. */
function tcpProbe(
  host: string,
  port: number
): Promise<{ connected: boolean; code?: string }> {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const done = (connected: boolean, code?: string): void => {
      socket.destroy();
      resolve({ connected, code });
    };
    socket.setTimeout(1500);
    socket.once("connect", () => done(true));
    socket.once("error", (e) => done(false, (e as NodeJS.ErrnoException).code));
    socket.once("timeout", () => done(false, "ETIMEDOUT"));
  });
}

describe("gRPC-Server mit echtem Dienst (RED)", function () {
  let createService: BackendServiceModule["createCalculatorService"];
  let server: GrpcServerHandle | undefined;
  let client: CalculatorClient | undefined;

  beforeAll(async () => {
    const mod = await futureImport<BackendServiceModule>(
      "src/backend/src/service.ts"
    );
    createService = mod.createCalculatorService;
  });

  afterEach(async () => {
    if (client) {
      client.close();
      client = undefined;
    }
    if (server) {
      await server.close();
      server = undefined;
    }
  });

  async function connect(h: BackendHarness): Promise<CalculatorClient> {
    server = await startBackendGrpc(createService(h.deps));
    const Ctor = loadCalculatorCtor();
    client = new Ctor(
      `127.0.0.1:${server.port}`,
      grpc.credentials.createInsecure()
    );
    return client;
  }

  async function grpcError(
    c: CalculatorClient,
    req: ReturnType<typeof calcRequest>
  ): Promise<grpc.ServiceError | undefined> {
    return calculateOnce(c, req).then(
      () => undefined,
      (e: unknown) => e as grpc.ServiceError
    );
  }

  it("gültige Anfrage: OK, Antwort nur status=accepted, Insert dann Publish", async () => {
    const h = backendHarness();
    const c = await connect(h);
    const response = await calculateOnce(c, calcRequest());
    expect(response).toEqual({ status: "accepted" });
    expect(Object.keys(response)).toEqual(["status"]);
    expect(h.events).toEqual(["insert", "publish"]);
    expect(h.records[0].result).toBe(7);
    expect(validateResultPayload(h.payloads[0])).toEqual([]);
  });

  it("Validierungsfehler (operand_a=0): gRPC != OK, kein DB-Write/Publish", async () => {
    const h = backendHarness();
    const c = await connect(h);
    const error = await grpcError(c, rawRequest({ operand_a: 0 }));
    expect(error).toBeDefined();
    expect(error?.code).not.toBe(grpc.status.OK);
    expect(h.events).toEqual([]);
  });

  it("Validierungsfehler (unbekannter Operator): gRPC != OK, kein DB-Write/Publish", async () => {
    const h = backendHarness();
    const c = await connect(h);
    const error = await grpcError(c, rawRequest({ operator: "%" }));
    expect(error).toBeDefined();
    expect(error?.code).not.toBe(grpc.status.OK);
    expect(h.events).toEqual([]);
  });

  it("Validierungsfehler (requestId keine UUID v4): gRPC != OK, kein DB-Write/Publish", async () => {
    const h = backendHarness();
    const c = await connect(h);
    const error = await grpcError(c, rawRequest({ request_id: "not-a-uuid" }));
    expect(error).toBeDefined();
    expect(error?.code).not.toBe(grpc.status.OK);
    expect(h.events).toEqual([]);
  });

  it("UNIQUE-Verletzung request_id (23505): gRPC != OK, kein Publish, kein Ack", async () => {
    const h = backendHarness();
    h.deps.insertCalculation = async () => {
      h.events.push("insert");
      throw Object.assign(new Error("duplicate key value"), { code: "23505" });
    };
    const c = await connect(h);
    const error = await grpcError(c, calcRequest());
    expect(error).toBeDefined();
    expect(error?.code).not.toBe(grpc.status.OK);
    expect(h.events).toEqual(["insert"]);
    expect(h.payloads).toHaveLength(0);
  });

  it("Publish-Fehler ist nicht fatal: gRPC OK mit accepted, DB bleibt (AC-8/FR-16)", async () => {
    const h = backendHarness();
    h.deps.publishResult = async () => {
      h.events.push("publish");
      throw new Error("broker down");
    };
    const c = await connect(h);
    const response = await calculateOnce(c, calcRequest());
    expect(response).toEqual({ status: "accepted" });
    expect(h.events).toEqual(["insert", "publish"]);
    expect(h.records).toHaveLength(1);
  });

  it("NFR-06: Server bindet nur 127.0.0.1 — Loopback erreichbar, 127.0.0.2 abgewiesen", async () => {
    const h = backendHarness();
    const c = await connect(h);
    // Positiv: der Vertrag spricht 127.0.0.1 an und bekommt eine Antwort.
    const response = await calculateOnce(c, calcRequest());
    expect(response.status).toBe("accepted");
    // Negativ: 127.0.0.2 ist eine andere Loopback-Adresse (Linux 127.0.0.0/8).
    // Ein nur an 127.0.0.1 gebundener Server weist sie ab (ECONNREFUSED);
    // ein 0.0.0.0-Bind würde sie annehmen. Das unterscheidet die Bind-Adresse.
    const port = server?.port;
    expect(port).toBeGreaterThan(0);
    const probe = await tcpProbe("127.0.0.2", port as number);
    expect(probe.connected).toBe(false);
  });
});
