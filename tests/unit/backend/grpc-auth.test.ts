// TASK-49-Folge — Rote Tests für die gRPC-Metadaten-Auth (Produktbefund aus
// dem Robot-Lauf: calculation.user_id blieb NULL, History im Session-Modus
// leer, weil grpc-server.ts das Bearer-JWT nicht auswertet).
//
// Vertrag für die Implementierung (Smith):
//   src/backend/src/grpc-server.ts: GrpcServerOptions bekommt das optionale
//   Feld auth?: { verifyToken: (token: string) => number } (Name verbindlich).
//   Bei gesetztem auth:
//     - der Server liest das gRPC-Metadatum "authorization" (erster Wert,
//       String/Buffer → String),
//     - verlangt exakt das Schema "Bearer <token>" (Token nach "Bearer "),
//     - ruft auth.verifyToken(token) → userId und danach
//       handler(call.request, { userId }).
//     - Fehlt der Header, ist das Schema ungültig oder wirft verifyToken,
//       antwortet der Server mit UNAUTHENTICATED: kein DB-Write, kein
//       MQTT-Publish, der Handler wird nicht aufgerufen.
//   Ohne auth bleibt das Verhalten wie bisher: Handler ohne Kontext,
//   anonymer DB-Record ohne userId (Regression zu grpc-contract.test.ts).
//
// Strategie wie grpc-contract.test.ts: echter ephemerer gRPC-Server über
// createGrpcServer, DB/MQTT-Doubles aus doubles.ts, echte RS256-Tokens aus
// createJwtSigner (Frontend) und echte Prüfkette verifyJwt + parseUserId.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { generateKeyPairSync, type KeyObject } from "node:crypto";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import type { CalculateHandlerDeps } from "../../../src/backend/src/service.js";
import { verifyJwt } from "../../../src/backend/src/auth-verify.js";
import { parseUserId } from "../../../src/backend/src/index.js";
import { createJwtSigner } from "../../../src/frontend/src/auth-jwt.js";
import { GRPC_PROTO_PATH } from "./grpc-config.js";
import {
  validRequest,
  recordingDb,
  recordingMqtt,
  fixedNow,
  REQUEST_ID,
  TIMESTAMP,
} from "./doubles.js";

const ISSUER = "http://localhost:8150";
const AUDIENCE = "backend";
const KID = "default";

// --- Vertragstypen der Server-Fabrik (die Schnittstelle, die Smith baut)

interface GrpcServerHandle {
  host: string;
  port: number;
  close: () => Promise<void>;
}

interface GrpcAuthOptions {
  verifyToken: (token: string) => number;
}

type GrpcServerFactory = (options: {
  port: number;
  deps: CalculateHandlerDeps;
  protoPath?: string;
  auth?: GrpcAuthOptions;
}) => Promise<GrpcServerHandle>;

interface CalculatorServiceClient extends grpc.Client {
  Calculate(
    request: Record<string, unknown>,
    metadata: grpc.Metadata,
    options: grpc.CallOptions,
    callback: (
      error: grpc.ServiceError | null,
      response: Record<string, unknown>
    ) => void
  ): void;
}

type CalculatorServiceClientCtor = new (
  address: string,
  credentials: grpc.ChannelCredentials
) => CalculatorServiceClient;

// --- Hilfsfunktionen

function protocolClientCtor(): CalculatorServiceClientCtor {
  const definition = protoLoader.loadSync(GRPC_PROTO_PATH, {
    keepCase: false,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });
  const loaded = grpc.loadPackageDefinition(definition) as unknown as {
    taschenrechner: {
      calculator: { v1: { Calculator: CalculatorServiceClientCtor } };
    };
  };
  return loaded.taschenrechner.calculator.v1.Calculator;
}

async function startBackendServer(
  deps: CalculateHandlerDeps,
  auth?: GrpcAuthOptions
): Promise<GrpcServerHandle> {
  const mod = (await import("../../../src/backend/src/grpc-server")) as Record<
    string,
    unknown
  >;
  expect(
    typeof mod.createGrpcServer,
    "src/backend/src/grpc-server.ts muss die Fabrik createGrpcServer exportieren"
  ).toBe("function");
  const factory = mod.createGrpcServer as GrpcServerFactory;
  const handle = await factory({
    port: 0,
    deps,
    protoPath: GRPC_PROTO_PATH,
    ...(auth === undefined ? {} : { auth }),
  });
  expect(handle.host).toBe("127.0.0.1");
  expect(handle.port).toBeGreaterThan(0);
  return handle;
}

async function withBackend<T>(
  deps: CalculateHandlerDeps,
  auth: GrpcAuthOptions | undefined,
  run: (client: CalculatorServiceClient) => Promise<T>
): Promise<T> {
  const handle = await startBackendServer(deps, auth);
  const Ctor = protocolClientCtor();
  const client = new Ctor(
    `${handle.host}:${handle.port}`,
    grpc.credentials.createInsecure()
  );
  try {
    return await run(client);
  } finally {
    client.close();
    await handle.close();
  }
}

interface CallOutcome {
  error: grpc.ServiceError | null;
  response: Record<string, unknown> | undefined;
}

function calculate(
  client: CalculatorServiceClient,
  request: Record<string, unknown>,
  metadata: grpc.Metadata = new grpc.Metadata()
): Promise<CallOutcome> {
  return new Promise((resolve) => {
    client.Calculate(
      request,
      metadata,
      { deadline: Date.now() + 5000 },
      (error, response) => {
        resolve({ error, response });
      }
    );
  });
}

function bearerMetadata(value: string): grpc.Metadata {
  const metadata = new grpc.Metadata();
  metadata.set("authorization", value);
  return metadata;
}

// --- Echte Schlüssel und Tokens (RS256, wie im Betrieb) --------------------

let signingKey: KeyObject;
let publicKey: KeyObject;
let validJwt: string;

beforeAll(() => {
  const pair = Object.values(
    generateKeyPairSync("rsa", { modulusLength: 2048 })
  );
  signingKey = pair.find((entry) => entry.type === "private") as KeyObject;
  publicKey = pair.find((entry) => entry.type === "public") as KeyObject;
  const signer = createJwtSigner({
    signingKey,
    kid: KID,
    issuer: ISSUER,
    audience: AUDIENCE,
    ttlSeconds: 60,
  });
  validJwt = signer({ sub: "42", jti: REQUEST_ID });
});

// --- Auth-Pflicht bei gesetzter auth-Option --------------------------------

describe(
  "gRPC-Metadaten-Auth: auth-Option (TASK-49-Folge)",
  { timeout: 20000 },
  () => {
    it("gültiges Bearer-Token → verifyToken erhält das Token, DB-Record trägt userId, Publish wie üblich", async () => {
      const db = recordingDb();
      const mqtt = recordingMqtt();
      const stub = vi.fn(() => 42);
      await withBackend(
        { db, mqtt, now: fixedNow },
        { verifyToken: stub },
        async (client) => {
          const { error, response } = await calculate(
            client,
            validRequest(),
            bearerMetadata(`Bearer ${validJwt}`)
          );

          expect(error).toBeNull();
          expect(response).toEqual({ status: "accepted" });
          expect(stub).toHaveBeenCalledTimes(1);
          expect(stub).toHaveBeenCalledWith(validJwt);
          expect(db.records).toEqual([
            {
              requestId: REQUEST_ID,
              operandA: 3,
              operandB: 4,
              operator: "+",
              result: 7,
              timestamp: TIMESTAMP,
              userId: 42,
            },
          ]);
          expect(mqtt.messages).toHaveLength(1);
          expect(mqtt.messages[0].topic).toBe("taschenrechner/result");
          expect(mqtt.messages[0].options).toEqual({ qos: 1, retain: false });
          // Der MQTT-Payload ist exakt der Vertrag aus result.schema.json
          // (additionalProperties: false): userId gehört in den DB-Record,
          // nie in den Payload — sonst verwirft der Frontend-Subscriber ihn.
          expect(JSON.parse(mqtt.messages[0].payload)).toEqual({
            seq: 42,
            requestId: REQUEST_ID,
            operandA: 3,
            operandB: 4,
            operator: "+",
            result: 7,
            timestamp: TIMESTAMP,
          });
        }
      );
    });

    it("fehlender authorization-Header → UNAUTHENTICATED, kein DB-Write, kein Publish", async () => {
      const db = recordingDb();
      const mqtt = recordingMqtt();
      const stub = vi.fn(() => 42);
      await withBackend(
        { db, mqtt, now: fixedNow },
        { verifyToken: stub },
        async (client) => {
          const { error, response } = await calculate(client, validRequest());
          expect(
            response,
            "Ohne Token muss der Aufruf mit UNAUTHENTICATED abgelehnt werden"
          ).toBeUndefined();
          expect(error).not.toBeNull();
          expect((error as grpc.ServiceError).code).toBe(
            grpc.status.UNAUTHENTICATED
          );
          expect(stub).not.toHaveBeenCalled();
          expect(db.insert).not.toHaveBeenCalled();
          expect(mqtt.publish).not.toHaveBeenCalled();
        }
      );
    });

    it.each([
      ["Basic-Schema", "Basic x"],
      ["nur Bearer ohne Token", "Bearer"],
      ["Bearer mit leerem Token", "Bearer "],
      ["Schema kleingeschrieben", "bearer token"],
      ["leerer Header-Wert", ""],
    ])(
      "ungültiges Schema (%s) → UNAUTHENTICATED, kein DB-Write, kein Publish",
      async (_label, headerValue) => {
        const db = recordingDb();
        const mqtt = recordingMqtt();
        const stub = vi.fn(() => 42);
        await withBackend(
          { db, mqtt, now: fixedNow },
          { verifyToken: stub },
          async (client) => {
            const { error, response } = await calculate(
              client,
              validRequest(),
              bearerMetadata(headerValue)
            );
            expect(response).toBeUndefined();
            expect(error).not.toBeNull();
            expect((error as grpc.ServiceError).code).toBe(
              grpc.status.UNAUTHENTICATED
            );
            expect(stub).not.toHaveBeenCalled();
            expect(db.insert).not.toHaveBeenCalled();
            expect(mqtt.publish).not.toHaveBeenCalled();
          }
        );
      }
    );

    it("verifyToken wirft → UNAUTHENTICATED, kein DB-Write, kein Publish", async () => {
      const db = recordingDb();
      const mqtt = recordingMqtt();
      const stub = vi.fn((): number => {
        throw new Error("Access-Token ist abgelaufen");
      });
      await withBackend(
        { db, mqtt, now: fixedNow },
        { verifyToken: stub },
        async (client) => {
          const { error, response } = await calculate(
            client,
            validRequest(),
            bearerMetadata(`Bearer ${validJwt}`)
          );
          expect(response).toBeUndefined();
          expect(error).not.toBeNull();
          expect((error as grpc.ServiceError).code).toBe(
            grpc.status.UNAUTHENTICATED
          );
          expect(stub).toHaveBeenCalledTimes(1);
          expect(stub).toHaveBeenCalledWith(validJwt);
          expect(db.insert).not.toHaveBeenCalled();
          expect(mqtt.publish).not.toHaveBeenCalled();
        }
      );
    });

    // Der Serververtrag verlangt den ersten authorization-Wert
    // (call.metadata.get("authorization")[0]). Der grpc-js-Client (1.14.7)
    // lässt allerdings schon clientseitig keine multiplen Werte zu: Der Call
    // scheitert mit INTERNAL, bevor der Server den Request sieht. Dieser Test
    // belegt die Client-Sperre und dass dabei nichts geschrieben wird.
    it("mehrere authorization-Werte: Client lehnt mit INTERNAL ab, Server wird nicht erreicht", async () => {
      const db = recordingDb();
      const mqtt = recordingMqtt();
      const stub = vi.fn(() => 42);
      const metadata = new grpc.Metadata();
      metadata.add("authorization", `Bearer ${validJwt}`);
      metadata.add("authorization", "Bearer zweiter-wert");
      await withBackend(
        { db, mqtt, now: fixedNow },
        { verifyToken: stub },
        async (client) => {
          const { error, response } = await calculate(
            client,
            validRequest(),
            metadata
          );
          expect(response).toBeUndefined();
          expect(error).not.toBeNull();
          expect((error as grpc.ServiceError).code).toBe(grpc.status.INTERNAL);
          expect((error as grpc.ServiceError).details).toContain(
            '"authorization" metadata cannot have multiple values'
          );
          expect(stub).not.toHaveBeenCalled();
          expect(db.insert).not.toHaveBeenCalled();
          expect(mqtt.publish).not.toHaveBeenCalled();
        }
      );
    });
  }
);

// --- Regression: ohne auth-Option bleibt alles anonym ----------------------

describe(
  "gRPC ohne auth-Option: anonym wie bisher (Regression)",
  { timeout: 20000 },
  () => {
    it("Aufruf ohne Header → accepted, DB-Record ohne userId", async () => {
      const db = recordingDb();
      const mqtt = recordingMqtt();
      await withBackend(
        { db, mqtt, now: fixedNow },
        undefined,
        async (client) => {
          const { error, response } = await calculate(client, validRequest());
          expect(error).toBeNull();
          expect(response).toEqual({ status: "accepted" });
          expect(db.records).toEqual([
            {
              requestId: REQUEST_ID,
              operandA: 3,
              operandB: 4,
              operator: "+",
              result: 7,
              timestamp: TIMESTAMP,
            },
          ]);
          expect(db.records[0]).not.toHaveProperty("userId");
          expect(mqtt.messages).toHaveLength(1);
          expect(JSON.parse(mqtt.messages[0].payload)).not.toHaveProperty(
            "userId"
          );
        }
      );
    });

    it("authorization-Header wird ohne auth-Option ignoriert (keine Prüfung, kein userId)", async () => {
      const db = recordingDb();
      const mqtt = recordingMqtt();
      await withBackend(
        { db, mqtt, now: fixedNow },
        undefined,
        async (client) => {
          const { error, response } = await calculate(
            client,
            validRequest(),
            bearerMetadata(`Bearer ${validJwt}`)
          );
          expect(error).toBeNull();
          expect(response).toEqual({ status: "accepted" });
          expect(db.records[0]).not.toHaveProperty("userId");
          expect(JSON.parse(mqtt.messages[0].payload)).not.toHaveProperty(
            "userId"
          );
        }
      );
    });
  }
);

// --- Echte Kette: signiertes RS256-JWT + verifyJwt + parseUserId -------------

describe(
  "gRPC-Metadaten-Auth mit echter Prüfkette (verifyJwt + parseUserId)",
  { timeout: 20000 },
  () => {
    function realChainAuth(): GrpcAuthOptions {
      return {
        verifyToken: (token: string) =>
          parseUserId(
            verifyJwt(token, {
              publicKey,
              issuer: ISSUER,
              audience: AUDIENCE,
              kid: KID,
              maxLifetimeSeconds: 60,
            }).sub
          ),
      };
    }

    it("gültiges signiertes Token (sub=42) → DB-Record trägt userId 42", async () => {
      const db = recordingDb();
      const mqtt = recordingMqtt();
      await withBackend(
        { db, mqtt, now: fixedNow },
        realChainAuth(),
        async (client) => {
          const { error, response } = await calculate(
            client,
            validRequest(),
            bearerMetadata(`Bearer ${validJwt}`)
          );
          expect(error).toBeNull();
          expect(response).toEqual({ status: "accepted" });
          expect(db.records[0]).toMatchObject({ userId: 42 });
        }
      );
    });

    it("abgelaufenes Token → UNAUTHENTICATED, kein DB-Write, kein Publish", async () => {
      const expiredSigner = createJwtSigner({
        signingKey,
        kid: KID,
        issuer: ISSUER,
        audience: AUDIENCE,
        ttlSeconds: 60,
        now: () => Math.floor(Date.now() / 1000) - 3600,
      });
      const expiredJwt = expiredSigner({ sub: "42", jti: REQUEST_ID });
      const db = recordingDb();
      const mqtt = recordingMqtt();
      await withBackend(
        { db, mqtt, now: fixedNow },
        realChainAuth(),
        async (client) => {
          const { error, response } = await calculate(
            client,
            validRequest(),
            bearerMetadata(`Bearer ${expiredJwt}`)
          );
          expect(response).toBeUndefined();
          expect((error as grpc.ServiceError).code).toBe(
            grpc.status.UNAUTHENTICATED
          );
          expect(db.insert).not.toHaveBeenCalled();
          expect(mqtt.publish).not.toHaveBeenCalled();
        }
      );
    });

    it("falsche Audience → UNAUTHENTICATED, kein DB-Write, kein Publish", async () => {
      const wrongAudSigner = createJwtSigner({
        signingKey,
        kid: KID,
        issuer: ISSUER,
        audience: "frontend",
        ttlSeconds: 60,
      });
      const wrongAudJwt = wrongAudSigner({ sub: "42", jti: REQUEST_ID });
      const db = recordingDb();
      const mqtt = recordingMqtt();
      await withBackend(
        { db, mqtt, now: fixedNow },
        realChainAuth(),
        async (client) => {
          const { error, response } = await calculate(
            client,
            validRequest(),
            bearerMetadata(`Bearer ${wrongAudJwt}`)
          );
          expect(response).toBeUndefined();
          expect((error as grpc.ServiceError).code).toBe(
            grpc.status.UNAUTHENTICATED
          );
          expect(db.insert).not.toHaveBeenCalled();
          expect(mqtt.publish).not.toHaveBeenCalled();
        }
      );
    });

    it("sub ist keine Nutzer-ID → UNAUTHENTICATED, kein DB-Write, kein Publish", async () => {
      const signer = createJwtSigner({
        signingKey,
        kid: KID,
        issuer: ISSUER,
        audience: AUDIENCE,
        ttlSeconds: 60,
      });
      const badSubJwt = signer({ sub: "keine-zahl", jti: REQUEST_ID });
      const db = recordingDb();
      const mqtt = recordingMqtt();
      await withBackend(
        { db, mqtt, now: fixedNow },
        realChainAuth(),
        async (client) => {
          const { error, response } = await calculate(
            client,
            validRequest(),
            bearerMetadata(`Bearer ${badSubJwt}`)
          );
          expect(response).toBeUndefined();
          expect((error as grpc.ServiceError).code).toBe(
            grpc.status.UNAUTHENTICATED
          );
          expect(db.insert).not.toHaveBeenCalled();
          expect(mqtt.publish).not.toHaveBeenCalled();
        }
      );
    });
  }
);
