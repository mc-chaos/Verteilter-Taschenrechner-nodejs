// TASK-65.1.2: gRPC-Vertrag I-2 (docs/specs/calculator.proto, ADR-015).
// Zwei Ebenen:
// 1. Statische Proto-Pruefung: Die Vertragsdatei selbst wird geparst
//    (protobufjs, eine Abhaengigkeit von @grpc/proto-loader). Diese Pins
//    sind gruen, weil der Vertrag bereits existiert — sie sichern ihn gegen
//    stille Aenderungen.
// 2. Server-Verhalten gegen die Implementierung: echter gRPC-Client gegen
//    src/backend/src/grpc-server.ts. RED, weil das Modul fehlt (TASK-65.2.2).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import protobuf from "protobufjs";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type {
  CalculateRequest,
  CalculateResponse,
  CalculatorService,
  GrpcServerHandle,
  GrpcServerModule,
} from "../helpers/contracts.js";
import { REQUEST_ID } from "../helpers/fixtures.js";
import { futureImport } from "../helpers/future.js";

const PROTO_PATH = fileURLToPath(
  new URL("../../docs/specs/calculator.proto", import.meta.url)
);
const PKG = "taschenrechner.calculator.v1";

interface CalculatorClient extends grpc.Client {
  Calculate(
    request: CalculateRequest,
    callback: (
      error: grpc.ServiceError | null,
      response: CalculateResponse
    ) => void
  ): void;
}

type CalculatorCtor = new (
  address: string,
  credentials: grpc.ChannelCredentials
) => CalculatorClient;

function loadCalculatorCtor(): CalculatorCtor {
  const definition = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });
  const pkg = grpc.loadPackageDefinition(definition) as unknown as {
    taschenrechner: { calculator: { v1: { Calculator: CalculatorCtor } } };
  };
  return pkg.taschenrechner.calculator.v1.Calculator;
}

describe("calculator.proto: statischer Vertrag", function () {
  // keepCase: die Wire-Namen des Vertrags sind snake_case (proto3).
  const root = protobuf.parse(readFileSync(PROTO_PATH, "utf8"), {
    keepCase: true,
  }).root;

  it("Service Calculator hat genau die unaere Operation Calculate", function () {
    const service = root.lookupService(`${PKG}.Calculator`);
    expect(Object.keys(service.methods)).toEqual(["Calculate"]);
    const method = service.methods.Calculate;
    // protobufjs setzt requestStream/responseStream nur bei Streaming.
    expect(Boolean(method.requestStream)).toBe(false);
    expect(Boolean(method.responseStream)).toBe(false);
    // requestType/responseType sind vor der Aufloesung Namen, danach Typen.
    const typeName = (t: unknown): string =>
      typeof t === "string" ? t : (t as { name: string }).name;
    expect(typeName(method.requestType)).toBe("CalculateRequest");
    expect(typeName(method.responseType)).toBe("CalculateResponse");
  });

  it("CalculateRequest: genau request_id/operand_a/operand_b/operator mit festen Typen und Nummern", function () {
    const message = root.lookupType(`${PKG}.CalculateRequest`);
    expect(message.fieldsArray.map((f) => [f.name, f.type, f.id])).toEqual([
      ["request_id", "string", 1],
      ["operand_a", "int32", 2],
      ["operand_b", "int32", 3],
      ["operator", "string", 4],
    ]);
  });

  it("CalculateResponse: ausschliesslich status — kein Ergebnis, kein seq, kein Zeitstempel", function () {
    const message = root.lookupType(`${PKG}.CalculateResponse`);
    expect(message.fieldsArray.map((f) => [f.name, f.type, f.id])).toEqual([
      ["status", "string", 1],
    ]);
  });
});

describe("gRPC-Server-Verhalten (Implementierung, RED)", function () {
  let serverMod: GrpcServerModule;
  let server: GrpcServerHandle | undefined;
  let client: CalculatorClient | undefined;
  const received: CalculateRequest[] = [];

  const service: CalculatorService = {
    calculate: async (req) => {
      received.push(req);
      return { status: "accepted" };
    },
  };

  beforeAll(async () => {
    serverMod = await futureImport<GrpcServerModule>(
      "src/backend/src/grpc-server.ts"
    );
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
    received.length = 0;
  });

  async function call(
    svc: CalculatorService,
    request: CalculateRequest
  ): Promise<CalculateResponse> {
    server = await serverMod.startGrpcServer(svc, 0);
    const Ctor = loadCalculatorCtor();
    client = new Ctor(
      `localhost:${server.port}`,
      grpc.credentials.createInsecure()
    );
    return new Promise<CalculateResponse>((resolve, reject) => {
      client?.Calculate(request, (error, response) => {
        if (error) {
          reject(error);
        } else {
          resolve(response);
        }
      });
    });
  }

  it("Calculate antwortet nur mit status=accepted; Request-Felder kommen unveraendert an", async () => {
    const request: CalculateRequest = {
      request_id: REQUEST_ID,
      operand_a: 3,
      operand_b: 4,
      operator: "+",
    };
    const response = await call(service, request);
    expect(response).toEqual({ status: "accepted" });
    expect(Object.keys(response)).toEqual(["status"]);
    expect(received).toEqual([request]);
  });

  it("Dienstfehler wird als gRPC-Fehlerstatus gemeldet (Mapping delegiert, ADR-015)", async () => {
    const failing: CalculatorService = {
      calculate: async () => {
        throw new Error("write failed");
      },
    };
    const request: CalculateRequest = {
      request_id: REQUEST_ID,
      operand_a: 3,
      operand_b: 4,
      operator: "+",
    };
    const error = await call(failing, request).then(
      () => undefined,
      (e: unknown) => e as grpc.ServiceError
    );
    expect(error).toBeDefined();
    expect(error?.code).not.toBe(grpc.status.OK);
  });
});
