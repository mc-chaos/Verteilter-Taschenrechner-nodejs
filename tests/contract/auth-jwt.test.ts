// TASK-65.4.1: JWT-Vertrag zwischen Frontend und Backend (docs/auth.md §4,
// ADR-013, database.md §6, ADR-015-Nachtrag). RS256 mit typ at+jwt und kid;
// Claims iss, sub, aud=backend, iat, exp (Default 60 s), jti=requestId; pro
// gRPC-Aufruf frisch. Das Backend prueft Signatur, alg, kid, typ, aud, iss,
// iat/nbf mit Toleranz (<2 s, ADR-013), exp und eine Lebensdauer-Obergrenze;
// ohne gueltiges Token antwortet es 401 (gRPC: UNAUTHENTICATED, database.md §6).
// RED: src/frontend/src/app.ts, src/backend/src/auth-verify.ts fehlen
// (TASK-65.3.2 / TASK-65.4.2).
import * as crypto from "node:crypto";
import * as grpc from "@grpc/grpc-js";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type {
  AuthVerifyModule,
  BackendServiceModule,
  CalculationInput,
  CallAuth,
  FrontendDeps,
  GrpcServerHandle,
  GrpcServerModule,
  TokenVerifierOptions,
} from "../helpers/contracts.js";
import { futureImport } from "../helpers/future.js";
import {
  CALC_INPUT,
  FIXED_NOW,
  REQUEST_ID,
  REQUEST_ID_2,
} from "../helpers/fixtures.js";
import {
  ALICE_PASS,
  DEFAULT_ISSUER,
  TEST_KEY_ID,
  authHarness,
  authHeaders,
  b64url,
  decodeTestJwt,
  loginSession,
  signTestJwt,
  testClaims,
  testKeyPair,
  verifyTestJwt,
} from "../helpers/auth.js";
import {
  createResultStore,
  historyFake,
  startFrontend,
  type RunningFrontend,
} from "../helpers/harness.js";
import { backendHarness, calcRequest } from "../helpers/backend.js";
import {
  calculateOnce,
  calculateWithToken,
  loadCalculatorCtor,
  type CalculatorClient,
} from "../helpers/grpc.js";

interface CapturedCall {
  req: CalculationInput;
  auth?: CallAuth;
}

describe("Frontend signiert Bearer-JWT pro gRPC-Aufruf (auth.md §4, ADR-013)", function () {
  let frontend: RunningFrontend;
  let calls: CapturedCall[];

  async function start(ttlSeconds?: number): Promise<void> {
    calls = [];
    const harness = authHarness(
      ttlSeconds === undefined ? {} : { jwt: { ttlSeconds } }
    );
    const calculate: FrontendDeps["calculate"] = async (req, auth) => {
      calls.push({ req, auth });
      return { status: "accepted" };
    };
    frontend = await startFrontend({
      calculate,
      readHistory: historyFake([]).readHistory,
      resultStore: await createResultStore(),
      authMode: "session",
      auth: harness.auth,
    });
  }

  afterEach(async () => {
    if (frontend) {
      await frontend.close();
    }
  });

  async function submit(requestId: string): Promise<Response> {
    const session = await loginSession(frontend.baseUrl, "alice", ALICE_PASS);
    return fetch(`${frontend.baseUrl}/api/calculation`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...authHeaders(session.cookies, session.csrf),
      },
      body: JSON.stringify({ ...CALC_INPUT, requestId }),
    });
  }

  it("Session-Modus: RS256, typ at+jwt, kid; iss/sub/aud/iat/exp/jti korrekt, Signatur gueltig", async () => {
    await start();
    const res = await submit(REQUEST_ID);
    expect(res.status).toBe(202);
    expect(calls).toHaveLength(1);
    const jwt = calls[0].auth?.bearerToken;
    expect(jwt).toBeDefined();
    const { header, claims } = decodeTestJwt(jwt as string);
    expect(header.alg).toBe("RS256");
    expect(header.typ).toBe("at+jwt");
    expect(header.kid).toBe(TEST_KEY_ID);
    expect(claims.iss).toBe(DEFAULT_ISSUER);
    expect(String(claims.sub)).toBe("1");
    expect(claims.aud).toBe("backend");
    expect(claims.jti).toBe(REQUEST_ID);
    const nowSec = Math.floor(FIXED_NOW.getTime() / 1000);
    expect(claims.iat).toBe(nowSec);
    expect(Number(claims.exp) - Number(claims.iat)).toBe(60);
    expect(verifyTestJwt(jwt as string)).toBe(true);
  });

  it("Pro Aufruf frisch: zweite Anfrage traegt neues Token mit jti=requestId", async () => {
    await start();
    await submit(REQUEST_ID);
    await submit(REQUEST_ID_2);
    expect(calls).toHaveLength(2);
    const first = calls[0].auth?.bearerToken as string;
    const second = calls[1].auth?.bearerToken as string;
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    expect(second).not.toBe(first);
    expect(decodeTestJwt(first).claims.jti).toBe(REQUEST_ID);
    expect(decodeTestJwt(second).claims.jti).toBe(REQUEST_ID_2);
  });

  it("JWT_TTL_SECONDS konfigurierbar: exp - iat folgt der Konfiguration", async () => {
    await start(30);
    await submit(REQUEST_ID);
    const { claims } = decodeTestJwt(calls[0].auth?.bearerToken as string);
    expect(Number(claims.exp) - Number(claims.iat)).toBe(30);
  });

  it("AUTH_MODE=off: kein Bearer-JWT am gRPC-Aufruf", async () => {
    calls = [];
    const calculate: FrontendDeps["calculate"] = async (req, auth) => {
      calls.push({ req, auth });
      return { status: "accepted" };
    };
    frontend = await startFrontend({
      calculate,
      readHistory: historyFake([]).readHistory,
      resultStore: await createResultStore(),
      authMode: "off",
    });
    const res = await fetch(`${frontend.baseUrl}/api/calculation`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(CALC_INPUT),
    });
    expect(res.status).toBe(202);
    expect(calls).toHaveLength(1);
    expect(calls[0].auth).toBeUndefined();
  });
});

describe("Backend-JWT-Verifikation (auth-verify.ts, auth.md §4)", function () {
  let verify: AuthVerifyModule["verifyBearerToken"];
  let options: TokenVerifierOptions;

  beforeAll(async () => {
    const mod = await futureImport<AuthVerifyModule>(
      "src/backend/src/auth-verify.ts"
    );
    verify = mod.verifyBearerToken;
    options = {
      publicKeyPem: testKeyPair().publicPem,
      keyId: TEST_KEY_ID,
      issuer: DEFAULT_ISSUER,
      now: () => FIXED_NOW,
    };
  });

  it("gueltiges Token: userId aus sub, requestId aus jti", async () => {
    const jwt = signTestJwt(testClaims());
    await expect(verify(`Bearer ${jwt}`, options)).resolves.toEqual({
      userId: 1,
      requestId: REQUEST_ID,
    });
  });

  it("fehlender oder malformed Authorization-Header: Reject", async () => {
    await expect(verify(undefined, options)).rejects.toThrow();
    await expect(verify("", options)).rejects.toThrow();
    await expect(verify("Basic abc", options)).rejects.toThrow();
    await expect(verify("Bearer kein-jwt", options)).rejects.toThrow();
  });

  it("alg HS256 wird abgelehnt (nur RS256)", async () => {
    const header = { alg: "HS256", typ: "at+jwt", kid: TEST_KEY_ID };
    const claims = testClaims();
    const signingInput = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(claims))}`;
    const sig = crypto
      .createHmac("sha256", "geteiltes-geheimnis")
      .update(signingInput)
      .digest();
    const jwt = `${signingInput}.${sig.toString("base64url")}`;
    await expect(verify(`Bearer ${jwt}`, options)).rejects.toThrow();
  });

  it("falscher typ, falsche kid, falsches aud, falscher iss: Reject", async () => {
    const cases = [
      signTestJwt(testClaims(), testKeyPair().signingPem, { typ: "JWT" }),
      signTestJwt(testClaims(), testKeyPair().signingPem, {
        kid: "andere-kid",
      }),
      signTestJwt(testClaims({ aud: "frontend" })),
      signTestJwt(testClaims({ iss: "https://falsch.example" })),
    ];
    for (const jwt of cases) {
      await expect(verify(`Bearer ${jwt}`, options)).rejects.toThrow();
    }
  });

  it("abgelaufenes exp: Reject", async () => {
    const nowSec = Math.floor(FIXED_NOW.getTime() / 1000);
    const jwt = signTestJwt(testClaims({ exp: nowSec - 5 }));
    await expect(verify(`Bearer ${jwt}`, options)).rejects.toThrow();
  });

  it("iat in der Zukunft: 5 s Reject, 1 s noch toleriert (ADR-013 <2 s)", async () => {
    const nowSec = Math.floor(FIXED_NOW.getTime() / 1000);
    const late = signTestJwt(testClaims({ iat: nowSec + 5, exp: nowSec + 65 }));
    await expect(verify(`Bearer ${late}`, options)).rejects.toThrow();
    const skew = signTestJwt(testClaims({ iat: nowSec + 1, exp: nowSec + 61 }));
    await expect(verify(`Bearer ${skew}`, options)).resolves.toEqual({
      userId: 1,
      requestId: REQUEST_ID,
    });
  });

  it("nbf in der Zukunft ausserhalb der Toleranz: Reject", async () => {
    const nowSec = Math.floor(FIXED_NOW.getTime() / 1000);
    const jwt = signTestJwt(testClaims({ nbf: nowSec + 5 }));
    await expect(verify(`Bearer ${jwt}`, options)).rejects.toThrow();
  });

  it("Lebensdauer-Obergrenze: 24-h-Token wird auch mit gueltiger Signatur abgelehnt", async () => {
    const nowSec = Math.floor(FIXED_NOW.getTime() / 1000);
    const jwt = signTestJwt(testClaims({ exp: nowSec + 86400 }));
    await expect(verify(`Bearer ${jwt}`, options)).rejects.toThrow();
  });

  it("manipulierte Signatur: Reject", async () => {
    const jwt = signTestJwt(testClaims());
    const [h, p] = jwt.split(".");
    const forged = `${h}.${p}.${b64url("manipulierte-signatur")}`;
    await expect(verify(`Bearer ${forged}`, options)).rejects.toThrow();
  });
});

describe("gRPC-Server erzwingt Bearer-JWT (database.md §6, ADR-015)", function () {
  let createService: BackendServiceModule["createCalculatorService"];
  let startServer: GrpcServerModule["startGrpcServer"];
  let authOptions: TokenVerifierOptions;
  let server: GrpcServerHandle | undefined;
  let client: CalculatorClient | undefined;

  beforeAll(async () => {
    // RED-Tor: die Verifikation ist Teil der Auth-Implementierung (65.4.2).
    await futureImport<AuthVerifyModule>("src/backend/src/auth-verify.ts");
    const serviceMod = await futureImport<BackendServiceModule>(
      "src/backend/src/service.ts"
    );
    createService = serviceMod.createCalculatorService;
    const serverMod = await futureImport<GrpcServerModule>(
      "src/backend/src/grpc-server.ts"
    );
    startServer = serverMod.startGrpcServer;
    authOptions = {
      publicKeyPem: testKeyPair().publicPem,
      keyId: TEST_KEY_ID,
      issuer: DEFAULT_ISSUER,
      now: () => FIXED_NOW,
    };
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

  async function connect(withAuth: boolean): Promise<CalculatorClient> {
    const h = backendHarness();
    server = await startServer(
      createService(h.deps),
      0,
      withAuth ? { auth: authOptions } : {}
    );
    const Ctor = loadCalculatorCtor();
    client = new Ctor(
      `127.0.0.1:${server.port}`,
      grpc.credentials.createInsecure()
    );
    return client;
  }

  it("ohne Token ergibt UNAUTHENTICATED (401), kein Insert/Publish", async () => {
    const h = backendHarness();
    server = await startServer(createService(h.deps), 0, { auth: authOptions });
    const Ctor = loadCalculatorCtor();
    client = new Ctor(
      `127.0.0.1:${server.port}`,
      grpc.credentials.createInsecure()
    );
    const error = await calculateOnce(client, calcRequest()).then(
      () => undefined,
      (e: unknown) => e as grpc.ServiceError
    );
    expect(error).toBeDefined();
    expect(error?.code).toBe(grpc.status.UNAUTHENTICATED);
    expect(h.events).toEqual([]);
  });

  it("ungueltiges Token ergibt UNAUTHENTICATED, kein Insert/Publish", async () => {
    const h = backendHarness();
    server = await startServer(createService(h.deps), 0, { auth: authOptions });
    const Ctor = loadCalculatorCtor();
    client = new Ctor(
      `127.0.0.1:${server.port}`,
      grpc.credentials.createInsecure()
    );
    const nowSec = Math.floor(FIXED_NOW.getTime() / 1000);
    const expired = signTestJwt(testClaims({ exp: nowSec - 5 }));
    const error = await calculateWithToken(client, calcRequest(), expired).then(
      () => undefined,
      (e: unknown) => e as grpc.ServiceError
    );
    expect(error).toBeDefined();
    expect(error?.code).toBe(grpc.status.UNAUTHENTICATED);
    expect(h.events).toEqual([]);
  });

  it("gueltiges Token: OK accepted, Insert traegt userId aus sub", async () => {
    const h = backendHarness();
    server = await startServer(createService(h.deps), 0, { auth: authOptions });
    const Ctor = loadCalculatorCtor();
    client = new Ctor(
      `127.0.0.1:${server.port}`,
      grpc.credentials.createInsecure()
    );
    const jwt = signTestJwt(testClaims());
    const response = await calculateWithToken(client, calcRequest(), jwt);
    expect(response).toEqual({ status: "accepted" });
    expect(h.events).toEqual(["insert", "publish"]);
    expect(h.records[0].userId).toBe(1);
  });

  it("ohne Auth-Option (off): kein Token noetig, Verhalten unveraendert", async () => {
    const c = await connect(false);
    const response = await calculateOnce(c, calcRequest());
    expect(response).toEqual({ status: "accepted" });
  });
});
