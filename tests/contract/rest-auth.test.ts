// TASK-65.4.1: Auth-Vertrag des Frontend (rest.yaml, docs/auth.md,
// ADR-013/ADR-014/ADR-017). Die zehn it.todo aus TASK-65.1.2 sind hier
// echte Vertragstests; dazu Auth-Pflicht (ADR-017), CSRF auf state-changing
// POSTs, Per-User-Schutz (auth.md §6) und Cookie-Details (auth.md §3).
// AUTH_MODE=off bleibt unveraendert geprueft (404, kein 401/403).
// RED: src/frontend/src/app.ts und src/frontend/src/result-store.ts fehlen
// (TASK-65.3.2), die Auth-Implementierung folgt in TASK-65.4.2.
import * as crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ResultPayload } from "../helpers/contracts.js";
import {
  CALC_INPUT,
  REQUEST_ID,
  REQUEST_ID_2,
  RESULT_41,
  RESULT_42,
} from "../helpers/fixtures.js";
import {
  backendFake,
  createResultStore,
  historyFake,
  postJson,
  startFrontend,
  type BackendFake,
  type HistoryFake,
  type RunningFrontend,
} from "../helpers/harness.js";
import {
  ALICE_PASS,
  BOB_PASS,
  DEFAULT_ISSUER,
  TEST_KEY_ID,
  authHarness,
  authHeaders,
  cookieValues,
  login,
  loginSession,
  parseSetCookies,
  testKeyPair,
  type AuthHarness,
} from "../helpers/auth.js";

describe("Auth-Routen mit AUTH_MODE=off (rest.yaml, ADR-012)", function () {
  let frontend: RunningFrontend;

  beforeEach(async () => {
    frontend = await startFrontend({
      calculate: backendFake().calculate,
      readHistory: historyFake([]).readHistory,
      resultStore: await createResultStore(),
      authMode: "off",
    });
  });

  afterEach(async () => {
    if (frontend) {
      await frontend.close();
    }
  });

  const unmounted: [string, string][] = [
    ["POST", "/api/login"],
    ["POST", "/api/logout"],
    ["GET", "/api/session"],
    ["GET", "/auth/jwks"],
    ["GET", "/.well-known/openid-configuration"],
  ];

  it.each(unmounted)("%s %s ist nicht montiert: 404", async (method, path) => {
    const res = await fetch(`${frontend.baseUrl}${path}`, { method });
    expect(res.status).toBe(404);
  });

  it("POST /api/calculation ohne Session/CSRF: 202 statt 401/403", async () => {
    const res = await postJson(
      frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(CALC_INPUT)
    );
    expect(res.status).toBe(202);
  });

  it("GET /api/result ohne Session: kein 401", async () => {
    const res = await fetch(`${frontend.baseUrl}/api/result`);
    expect([200, 204]).toContain(res.status);
  });
});

/** Session-Modus mit kontrolliert ersetzter Auth-Infrastruktur. */
interface SessionRig {
  frontend: RunningFrontend;
  harness: AuthHarness;
  backend: BackendFake;
  dbRead: HistoryFake;
  store: Awaited<ReturnType<typeof createResultStore>>;
}

async function startSessionRig(
  options: Parameters<typeof authHarness>[0] = {},
  entries: ResultPayload[] = []
): Promise<SessionRig> {
  const harness = authHarness(options);
  const backend = backendFake();
  const dbRead = historyFake(entries);
  const store = await createResultStore();
  const frontend = await startFrontend({
    calculate: backend.calculate,
    readHistory: dbRead.readHistory,
    resultStore: store,
    authMode: "session",
    auth: harness.auth,
  });
  return { frontend, harness, backend, dbRead, store };
}

describe("Auth-Pflicht mit AUTH_MODE=session (ADR-017, rest.yaml)", function () {
  let rig: SessionRig;

  beforeEach(async () => {
    rig = await startSessionRig();
  });

  afterEach(async () => {
    await rig.frontend.close();
  });

  const unauthorized: [string, string][] = [
    ["POST", "/api/calculation"],
    ["GET", "/api/result"],
    ["GET", "/api/history"],
    ["GET", "/api/session"],
    ["POST", "/api/logout"],
  ];

  it.each(unauthorized)(
    "%s %s ohne Session: 401 UNAUTHORIZED (exakter ErrorBody)",
    async (method, path) => {
      const res = await fetch(`${rig.frontend.baseUrl}${path}`, {
        method,
        headers: { "content-type": "application/json" },
        body: method === "POST" ? JSON.stringify(CALC_INPUT) : undefined,
      });
      expect(res.status).toBe(401);
      expect(res.headers.get("content-type")).toMatch(/application\/json/);
      expect(await res.json()).toEqual({ error: { code: "UNAUTHORIZED" } });
    }
  );

  it("401: kein gRPC-Aufruf und kein DB-Read ohne Session", async () => {
    await postJson(
      rig.frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(CALC_INPUT)
    );
    await fetch(`${rig.frontend.baseUrl}/api/history`);
    expect(rig.backend.calls).toHaveLength(0);
    expect(rig.dbRead.calls).toHaveLength(0);
  });
});

describe("POST /api/login (rest.yaml, auth.md §3/§5)", function () {
  let rig: SessionRig;

  beforeEach(async () => {
    rig = await startSessionRig();
  });

  afterEach(async () => {
    await rig.frontend.close();
  });

  it("200: body ist genau der Nutzer; session HttpOnly/SameSite=Lax/Path=/, csrf lesbar", async () => {
    const res = await login(rig.frontend.baseUrl, "alice", ALICE_PASS);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/application\/json/);
    expect(await res.json()).toEqual({
      id: 1,
      username: "alice",
      role: "admin",
    });
    const cookies = parseSetCookies(res);
    const session = cookies.get("session");
    const csrf = cookies.get("csrf");
    expect(session).toBeDefined();
    expect(csrf).toBeDefined();
    expect(session?.value.length).toBeGreaterThan(0);
    expect(csrf?.value.length).toBeGreaterThan(0);
    expect(session?.attrs.httponly).toBe(true);
    expect(String(session?.attrs.samesite)).toBe("Lax");
    expect(session?.attrs.path).toBe("/");
    // Secure nur per Konfiguration (auth.md §3); Default false.
    expect(session?.attrs.secure).toBeUndefined();
    expect(csrf?.attrs.path).toBe("/");
    expect(csrf?.attrs.httponly).toBeUndefined();
  });

  it("200: Session-Store erhaelt nur den SHA-256 des Tokens, Ablauf = now + 480 min", async () => {
    const res = await login(rig.frontend.baseUrl, "alice", ALICE_PASS);
    expect(res.status).toBe(200);
    const sessionCookie = cookieValues(res).session;
    expect(rig.harness.created).toHaveLength(1);
    const record = rig.harness.created[0];
    expect(record.userId).toBe(1);
    const hex = crypto.createHash("sha256").update(sessionCookie).digest("hex");
    const b64 = crypto
      .createHash("sha256")
      .update(sessionCookie)
      .digest("base64");
    // Kodierung ist nicht gepinnt; der rohe Token darf nie gespeichert werden.
    expect([hex, b64]).toContain(record.tokenHash);
    expect(record.tokenHash).not.toBe(sessionCookie);
    const ttlMs =
      record.expiresAt.getTime() - rig.harness.clock.current.getTime();
    expect(ttlMs).toBe(480 * 60 * 1000);
  });

  it("401 INVALID_CREDENTIALS: unbekannter Nutzer und falsches Passwort ununterscheidbar", async () => {
    const unknown = await login(rig.frontend.baseUrl, "gibtsnicht", ALICE_PASS);
    const wrong = await login(
      rig.frontend.baseUrl,
      "alice",
      "falsches-passwort"
    );
    expect(unknown.status).toBe(401);
    expect(wrong.status).toBe(401);
    const unknownBody: unknown = await unknown.json();
    const wrongBody: unknown = await wrong.json();
    expect(unknownBody).toEqual({ error: { code: "INVALID_CREDENTIALS" } });
    expect(wrongBody).toEqual(unknownBody);
    expect(rig.harness.created).toHaveLength(0);
  });

  it("403 ORIGIN_FORBIDDEN: Cross-Origin-Login, keine Session", async () => {
    const res = await login(rig.frontend.baseUrl, "alice", ALICE_PASS, {
      origin: "https://evil.example",
    });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: { code: "ORIGIN_FORBIDDEN" } });
    expect(rig.harness.created).toHaveLength(0);
  });

  it("SESSION_COOKIE_SECURE=true: __Host-session/__Host-csrf mit Secure, Path=/, ohne Domain", async () => {
    await rig.frontend.close();
    rig = await startSessionRig({ secureCookies: true });
    const res = await login(rig.frontend.baseUrl, "alice", ALICE_PASS);
    expect(res.status).toBe(200);
    const cookies = parseSetCookies(res);
    expect(cookies.get("session")).toBeUndefined();
    expect(cookies.get("csrf")).toBeUndefined();
    for (const name of ["__Host-session", "__Host-csrf"]) {
      const cookie = cookies.get(name);
      expect(cookie).toBeDefined();
      expect(cookie?.attrs.secure).toBe(true);
      expect(cookie?.attrs.path).toBe("/");
      expect(cookie?.attrs.domain).toBeUndefined();
    }
    expect(cookies.get("__Host-session")?.attrs.httponly).toBe(true);
    expect(cookies.get("__Host-csrf")?.attrs.httponly).toBeUndefined();
  });

  it("Eine Session pro Nutzer: zweiter Login entwertet die erste Session (database.md §2.1)", async () => {
    const first = await loginSession(rig.frontend.baseUrl, "alice", ALICE_PASS);
    expect(first.res.status).toBe(200);
    const second = await loginSession(
      rig.frontend.baseUrl,
      "alice",
      ALICE_PASS
    );
    expect(second.res.status).toBe(200);
    const old = await fetch(`${rig.frontend.baseUrl}/api/session`, {
      headers: authHeaders(first.cookies),
    });
    expect(old.status).toBe(401);
    const fresh = await fetch(`${rig.frontend.baseUrl}/api/session`, {
      headers: authHeaders(second.cookies),
    });
    expect(fresh.status).toBe(200);
  });

  it("429 TOO_MANY_REQUESTS: 5 Fehlversuche in 60 s, kein Retry-After (auth.md §11)", async () => {
    for (let i = 0; i < 5; i += 1) {
      const res = await login(
        rig.frontend.baseUrl,
        "alice",
        "falsches-passwort"
      );
      expect(res.status).toBe(401);
    }
    const blocked = await login(
      rig.frontend.baseUrl,
      "alice",
      "falsches-passwort"
    );
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toEqual({
      error: { code: "TOO_MANY_REQUESTS" },
    });
    // F4 (auth.md §11): bewusst kein Retry-After-Header.
    expect(blocked.headers.get("retry-after")).toBeNull();
  });
});

describe("POST /api/logout (rest.yaml)", function () {
  let rig: SessionRig;

  beforeEach(async () => {
    rig = await startSessionRig();
  });

  afterEach(async () => {
    await rig.frontend.close();
  });

  it("200 { status: ok }: beide Cookies Max-Age=0, Session danach ungueltig", async () => {
    const session = await loginSession(
      rig.frontend.baseUrl,
      "alice",
      ALICE_PASS
    );
    const res = await fetch(`${rig.frontend.baseUrl}/api/logout`, {
      method: "POST",
      headers: authHeaders(session.cookies, session.csrf),
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
    const cleared = parseSetCookies(res);
    expect(cleared.get("session")?.attrs["max-age"]).toBe("0");
    expect(cleared.get("csrf")?.attrs["max-age"]).toBe("0");
    const after = await fetch(`${rig.frontend.baseUrl}/api/session`, {
      headers: authHeaders(session.cookies),
    });
    expect(after.status).toBe(401);
  });

  it("401 UNAUTHORIZED ohne Session", async () => {
    const res = await fetch(`${rig.frontend.baseUrl}/api/logout`, {
      method: "POST",
    });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: { code: "UNAUTHORIZED" } });
  });

  it("403 CSRF_INVALID: fehlender oder falscher X-CSRF-Token", async () => {
    const session = await loginSession(
      rig.frontend.baseUrl,
      "alice",
      ALICE_PASS
    );
    const missing = await fetch(`${rig.frontend.baseUrl}/api/logout`, {
      method: "POST",
      headers: authHeaders(session.cookies),
    });
    expect(missing.status).toBe(403);
    expect(await missing.json()).toEqual({ error: { code: "CSRF_INVALID" } });
    const wrong = await fetch(`${rig.frontend.baseUrl}/api/logout`, {
      method: "POST",
      headers: authHeaders(session.cookies, "falscher-token"),
    });
    expect(wrong.status).toBe(403);
    expect(await wrong.json()).toEqual({ error: { code: "CSRF_INVALID" } });
    // Die Session darf durch den fehlgeschlagenen Logout nicht geloescht sein.
    const still = await fetch(`${rig.frontend.baseUrl}/api/session`, {
      headers: authHeaders(session.cookies),
    });
    expect(still.status).toBe(200);
  });
});

describe("GET /api/session (rest.yaml)", function () {
  let rig: SessionRig;

  beforeEach(async () => {
    rig = await startSessionRig();
  });

  afterEach(async () => {
    await rig.frontend.close();
  });

  it("200: genau der Nutzer hinter der Session", async () => {
    const session = await loginSession(
      rig.frontend.baseUrl,
      "alice",
      ALICE_PASS
    );
    const res = await fetch(`${rig.frontend.baseUrl}/api/session`, {
      headers: authHeaders(session.cookies),
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      id: 1,
      username: "alice",
      role: "admin",
    });
  });

  it("401 UNAUTHORIZED: ohne Cookie und mit unbekanntem Cookie", async () => {
    const none = await fetch(`${rig.frontend.baseUrl}/api/session`);
    expect(none.status).toBe(401);
    expect(await none.json()).toEqual({ error: { code: "UNAUTHORIZED" } });
    const garbage = await fetch(`${rig.frontend.baseUrl}/api/session`, {
      headers: { cookie: "session=unbekannter-token" },
    });
    expect(garbage.status).toBe(401);
    expect(await garbage.json()).toEqual({ error: { code: "UNAUTHORIZED" } });
  });

  it("401 nach Ablauf: abgelaufene Session zaehlt nicht (auth.md §5)", async () => {
    const session = await loginSession(
      rig.frontend.baseUrl,
      "alice",
      ALICE_PASS
    );
    rig.harness.clock.advance(481 * 60 * 1000);
    const res = await fetch(`${rig.frontend.baseUrl}/api/session`, {
      headers: authHeaders(session.cookies),
    });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: { code: "UNAUTHORIZED" } });
  });
});

describe("GET /auth/jwks (rest.yaml, auth.md §4)", function () {
  let rig: SessionRig;

  beforeEach(async () => {
    rig = await startSessionRig();
  });

  afterEach(async () => {
    await rig.frontend.close();
  });

  it("200: nur oeffentliche RSA-Parameter (n, e), RS256, kid — nie der private Schluessel", async () => {
    const res = await fetch(`${rig.frontend.baseUrl}/auth/jwks`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/application\/json/);
    const body = (await res.json()) as { keys: Record<string, unknown>[] };
    expect(Array.isArray(body.keys)).toBe(true);
    expect(body.keys.length).toBeGreaterThanOrEqual(1);
    const publicJwk = crypto
      .createPublicKey(testKeyPair().signingPem)
      .export({ format: "jwk" });
    const key = body.keys[0];
    expect(key.kty).toBe("RSA");
    expect(key.use).toBe("sig");
    expect(key.alg).toBe("RS256");
    expect(key.kid).toBe(TEST_KEY_ID);
    expect(key.n).toBe(publicJwk.n);
    expect(key.e).toBe(publicJwk.e);
    for (const secretPart of ["d", "p", "q", "dp", "dq", "qi"]) {
      expect(key[secretPart]).toBeUndefined();
    }
  });
});

describe("GET /.well-known/openid-configuration (rest.yaml)", function () {
  let rig: SessionRig;

  beforeEach(async () => {
    rig = await startSessionRig();
  });

  afterEach(async () => {
    await rig.frontend.close();
  });

  it("200: issuer-Default http://localhost:8150 (auth.md §9) und jwks_uri auf /auth/jwks", async () => {
    const res = await fetch(
      `${rig.frontend.baseUrl}/.well-known/openid-configuration`
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { issuer: string; jwks_uri: string };
    expect(body.issuer).toBe(DEFAULT_ISSUER);
    expect(new URL(body.jwks_uri).pathname).toBe("/auth/jwks");
    const jwks = await fetch(body.jwks_uri);
    expect(jwks.status).toBe(200);
    const jwksBody = (await jwks.json()) as { keys: unknown[] };
    expect(Array.isArray(jwksBody.keys)).toBe(true);
  });

  it("200: konfigurierter issuer wird unveraendert gefuehrt", async () => {
    await rig.frontend.close();
    rig = await startSessionRig({
      jwt: { issuer: "https://issuer.example.test" },
    });
    const res = await fetch(
      `${rig.frontend.baseUrl}/.well-known/openid-configuration`
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { issuer: string };
    expect(body.issuer).toBe("https://issuer.example.test");
  });
});

describe("CSRF und Per-User-Schutz im Session-Modus (rest.yaml, auth.md §6)", function () {
  let rig: SessionRig;

  beforeEach(async () => {
    rig = await startSessionRig();
  });

  afterEach(async () => {
    await rig.frontend.close();
  });

  async function loginAlice() {
    return loginSession(rig.frontend.baseUrl, "alice", ALICE_PASS);
  }

  it("POST /api/calculation ohne X-CSRF-Token: 403 CSRF_INVALID, kein gRPC-Aufruf", async () => {
    const session = await loginAlice();
    const res = await postJsonWithHeaders(
      rig.frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(CALC_INPUT),
      authHeaders(session.cookies)
    );
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: { code: "CSRF_INVALID" } });
    expect(rig.backend.calls).toHaveLength(0);
  });

  it("POST /api/calculation mit falschem CSRF-Token: 403; mit passendem: 202", async () => {
    const session = await loginAlice();
    const wrong = await postJsonWithHeaders(
      rig.frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(CALC_INPUT),
      authHeaders(session.cookies, "falscher-token")
    );
    expect(wrong.status).toBe(403);
    expect(await wrong.json()).toEqual({ error: { code: "CSRF_INVALID" } });
    const ok = await postJsonWithHeaders(
      rig.frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(CALC_INPUT),
      authHeaders(session.cookies, session.csrf)
    );
    expect(ok.status).toBe(202);
    expect(rig.backend.calls).toHaveLength(1);
  });

  it("CSRF Double-Submit: Header ohne csrf-Cookie ist ungueltig (403)", async () => {
    const session = await loginAlice();
    const res = await postJsonWithHeaders(
      rig.frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(CALC_INPUT),
      {
        cookie: `session=${session.cookies.session}`,
        "x-csrf-token": session.csrf,
      }
    );
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: { code: "CSRF_INVALID" } });
  });

  it("GET /api/history bindet die userId der Session an den DB-Read (database.md §4)", async function () {
    const session = await loginAlice();
    const res = await fetch(
      `${rig.frontend.baseUrl}/api/history?beforeSeq=42`,
      { headers: authHeaders(session.cookies) }
    );
    expect(res.status).toBe(200);
    expect(rig.dbRead.calls).toEqual([42]);
    expect(rig.dbRead.userIds).toEqual([1]);
  });

  it("GET /api/history ohne Session: 401, kein DB-Read", async function () {
    const res = await fetch(`${rig.frontend.baseUrl}/api/history`);
    expect(res.status).toBe(401);
    expect(rig.dbRead.calls).toHaveLength(0);
  });

  it("GET /api/result liefert in session nur das Ergebnis des angemeldeten Nutzers (auth.md §6)", async () => {
    const alice = await loginAlice();
    const bob = await loginSession(rig.frontend.baseUrl, "bob", BOB_PASS);
    const submitted = await postJsonWithHeaders(
      rig.frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(CALC_INPUT),
      authHeaders(alice.cookies, alice.csrf)
    );
    expect(submitted.status).toBe(202);
    // MQTT-Ergebnis zur requestId von alice (REQUEST_ID aus CALC_INPUT).
    rig.store.accept(JSON.stringify(RESULT_42));
    const aliceResult = await fetch(`${rig.frontend.baseUrl}/api/result`, {
      headers: authHeaders(alice.cookies),
    });
    expect(aliceResult.status).toBe(200);
    expect(await aliceResult.json()).toEqual(RESULT_42);
    const bobResult = await fetch(`${rig.frontend.baseUrl}/api/result`, {
      headers: authHeaders(bob.cookies),
    });
    expect(bobResult.status).toBe(204);
    const anonymous = await fetch(`${rig.frontend.baseUrl}/api/result`);
    expect(anonymous.status).toBe(401);
  });

  it("GET /api/result: ein nicht zugeordnetes neueres Ergebnis wird nie fremd angezeigt", async () => {
    const alice = await loginAlice();
    const submitted = await postJsonWithHeaders(
      rig.frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(CALC_INPUT),
      authHeaders(alice.cookies, alice.csrf)
    );
    expect(submitted.status).toBe(202);
    rig.store.accept(JSON.stringify(RESULT_42));
    // Neueres Ergebnis ohne zugehoerige Einsendung eines Nutzers.
    const unattributed: ResultPayload = { ...RESULT_41, seq: 99 };
    expect(unattributed.requestId).toBe(REQUEST_ID_2);
    rig.store.accept(JSON.stringify(unattributed));
    const res = await fetch(`${rig.frontend.baseUrl}/api/result`, {
      headers: authHeaders(alice.cookies),
    });
    // Entweder kein Ergebnis (204) oder nur das eigene — nie das fremde.
    if (res.status === 200) {
      const body = (await res.json()) as ResultPayload;
      expect(body.requestId).toBe(REQUEST_ID);
    } else {
      expect(res.status).toBe(204);
    }
  });
});

/** POST mit JSON-Body und eigenen Headern (CSRF/Cookie). */
function postJsonWithHeaders(
  baseUrl: string,
  path: string,
  body: string,
  headers: Record<string, string>
): Promise<Response> {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body,
  });
}
