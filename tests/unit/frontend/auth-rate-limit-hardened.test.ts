// TASK-28 — Tests für gehärtetes Login-Rate-Limit (Review-Befund 6).
// Abdeckung:
//   - Limit pro IP UND pro Username (getrennte Zähler)
//   - Zähler reservieren VOR scrypt-Verifikation (kein TOCTOU-Burst)
//   - Erfolg setzt nur den eigenen (Username-)Zähler zurück
//   - Bestehende 429-Semantik bleibt unverändert (alte Tests dürfen nicht rot werden)

import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import http from "node:http";
import { createApp } from "../../../src/frontend/src/app.js";
import { createResultStore } from "../../../src/frontend/src/result-store.js";
import { createRateLimiter } from "../../../src/frontend/src/auth-rate-limit.js";
import { fakeHistory, startServer, type TestServer } from "./helpers.js";
import { generateKeyPairSync, type KeyObject } from "node:crypto";
import { hashPassword } from "../../../src/frontend/src/auth-password.js";

const servers: TestServer[] = [];
const PASSWORT = "synthetisches-testpasswort";
const ISSUER = "http://frontend.test";
const JWKS_URI = `${ISSUER}/auth/jwks`;
const KID = "kid-1";
const USER = { id: 1, username: "alice", role: "user" };
let aliceHash: string;
let publicKey: KeyObject;

beforeEach(async () => {
  aliceHash = await hashPassword(PASSWORT);
  publicKey = Object.values(
    generateKeyPairSync("rsa", { modulusLength: 2048 })
  ).find((entry) => entry.type === "public") as KeyObject;
});

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()));
  vi.restoreAllMocks();
});

function createFakeSessions() {
  const tokens = new Map<string, number>();
  let counter = 0;
  return {
    tokens,
    async create(userId: number) {
      counter += 1;
      const sessionValue = `s-${counter}`;
      tokens.set(sessionValue, userId);
      return sessionValue;
    },
    async find(token: string) {
      const userId = tokens.get(token);
      return userId === undefined ? null : { userId };
    },
    async delete(token: string) {
      tokens.delete(token);
    },
  };
}

function createFakeUsers() {
  return {
    findByUsername: vi.fn(async (username: string) =>
      username === USER.username ? { ...USER, passwordHash: aliceHash } : null
    ),
  };
}

async function boot(options: { host?: string } = {}) {
  const sessions = createFakeSessions();
  const users = createFakeUsers();
  const rateLimiter = createRateLimiter({ now: () => Date.now() });
  const app = createApp({
    calculator: { calculate: vi.fn(async () => {}) },
    history: fakeHistory([]),
    store: createResultStore(),
    auth: {
      mode: "session",
      users,
      sessions,
      rateLimiter,
      issuer: ISSUER,
      publicKey,
      kid: KID,
      jwksUri: JWKS_URI,
    },
  });
  const server = await startServer(app, options.host);
  servers.push(server);
  return { server, sessions, users, baseUrl: server.baseUrl };
}

async function login(
  baseUrl: string,
  username = USER.username,
  pw = PASSWORT,
  headers: Record<string, string> = {}
): Promise<Response> {
  return fetch(`${baseUrl}/api/login`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify({ username, password: pw }),
  });
}

// Login mit wählbarer Quell-IP (localhost ist ::1, deshalb binden diese Tests
// den Server an 127.0.0.1 und sprechen ihn über 127.0.0.1/127.0.0.2 an).
function loginFrom(
  baseUrl: string,
  localAddress: string,
  username: string,
  pw: string
): Promise<{ status: number }> {
  const url = new URL("/api/login", baseUrl);
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: url.hostname,
        port: url.port,
        path: url.pathname,
        method: "POST",
        localAddress,
        headers: { "content-type": "application/json" },
      },
      (res) => {
        res.resume();
        res.on("end", () => resolve({ status: res.statusCode ?? 0 }));
      }
    );
    req.on("error", reject);
    req.end(JSON.stringify({ username, password: pw }));
  });
}

describe("POST /api/login — gehärtetes Rate-Limit (TASK-28)", () => {
  it("sperrt nach 5 Fehlversuchen den Username auch von einer anderen IP", async () => {
    const { baseUrl } = await boot({ host: "127.0.0.1" });
    // 5 Fehlversuche für alice von 127.0.0.1
    for (let i = 0; i < 5; i += 1) {
      const res = await loginFrom(
        baseUrl,
        "127.0.0.1",
        USER.username,
        "falsch"
      );
      expect(res.status).toBe(401);
    }
    // Gleiche IP, richtiges Passwort → 429
    expect(
      (await loginFrom(baseUrl, "127.0.0.1", USER.username, PASSWORT)).status
    ).toBe(429);
    // ANDERE IP (frischer IP-Zähler), richtiges Passwort → 429 nur durch
    // den Username-Zähler; ein reines IP-Limit ließe hier 200 durch.
    expect(
      (await loginFrom(baseUrl, "127.0.0.2", USER.username, PASSWORT)).status
    ).toBe(429);
  });

  it("Username-Limit ist unabhängig vom IP-Limit (anderer Username, gleiche IP)", async () => {
    const { baseUrl, users } = await boot();
    // Füge einen zweiten Nutzer hinzu
    const bobHash = await hashPassword("bob-pass");
    vi.mocked(users.findByUsername).mockImplementation(
      async (username: string) =>
        username === USER.username
          ? { ...USER, passwordHash: aliceHash }
          : username === "bob"
            ? { id: 2, username: "bob", role: "user", passwordHash: bobHash }
            : null
    );

    // 5 Fehlversuche für alice
    for (let i = 0; i < 5; i += 1) {
      expect((await login(baseUrl, USER.username, "falsch")).status).toBe(401);
    }
    // alice gesperrt
    expect((await login(baseUrl, USER.username, PASSWORT)).status).toBe(429);

    // bob kann sich trotzdem anmelden (anderer Username-Zähler)
    const bobLogin = await login(baseUrl, "bob", "bob-pass");
    expect(bobLogin.status).toBe(200);
  });

  it("Erfolgreicher Login setzt NUR den Username-Zähler zurück, NICHT den IP-Zähler", async () => {
    const { baseUrl } = await boot();
    // 4 Fehlversuche (nicht gesperrt)
    for (let i = 0; i < 4; i += 1) {
      expect((await login(baseUrl, USER.username, "falsch")).status).toBe(401);
    }
    // Erfolgreicher Login
    const success = await login(baseUrl, USER.username, PASSWORT);
    expect(success.status).toBe(200);
    // Username-Zähler ist zurückgesetzt, IP-Zähler steht noch auf 4:
    // Dieser Fehlversuch ist erlaubt (IP 4 < 5) und erhöht die IP auf 5.
    expect((await login(baseUrl, USER.username, "falsch")).status).toBe(401);
    // IP-Zähler ist voll (5) und wurde durch den Erfolg nicht zurückgesetzt:
    // jeder weitere fehlgeschlagene Login von dieser IP ist gesperrt.
    expect((await login(baseUrl, USER.username, "falsch")).status).toBe(429);
  });

  it("Reserviert Username-Zähler VOR scrypt (kein TOCTOU-Burst bei parallelen Requests)", async () => {
    // Der Seam ist findByUsername: app.ts reserviert den Username-Zähler
    // (check + recordFailure) *vor* diesem await. Hängt der Aufruf, stehen
    // alle fünf Anfragen nachweislich hinter der Reservierung fest. Ein
    // sechster Versuch ist dann mit Reservierung 429; würde erst nach der
    // Verifikation gezählt, liefe er ebenfalls hinein und wäre 401.
    const { baseUrl, users } = await boot();
    type FakeUser = {
      id: number;
      username: string;
      role: string;
      passwordHash: string;
    } | null;
    const pending: Array<(user: FakeUser) => void> = [];
    const aliceRecord = { ...USER, passwordHash: aliceHash };
    const gate: { open: boolean; user: FakeUser } = { open: false, user: null };
    users.findByUsername.mockImplementation(() => {
      if (gate.open) {
        return Promise.resolve(gate.user);
      }
      return new Promise<FakeUser>((resolve) => {
        pending.push(resolve);
      });
    });

    const five = Array.from({ length: 5 }, () =>
      login(baseUrl, USER.username, "falsch")
    );
    // Warten, bis alle fünf Anfragen die Verifikation erreicht haben.
    for (let i = 0; i < 1000 && pending.length < 5; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    expect(pending).toHaveLength(5);

    const sixth = login(baseUrl, USER.username, "falsch");
    // Sechste Anfrage routen lassen, dann die hängenden Verifikationen lösen.
    await new Promise((resolve) => setTimeout(resolve, 0));
    gate.open = true;
    gate.user = aliceRecord;
    for (const resolve of pending.splice(0)) {
      resolve(aliceRecord);
    }

    const fiveStatuses = (await Promise.all(five)).map((r) => r.status);
    expect(fiveStatuses).toEqual([401, 401, 401, 401, 401]);
    // Mit Reservierung vor scrypt: 429. Ohne Reservierung wäre es 401.
    expect((await sixth).status).toBe(429);
    // Ohne Reservierung würde auch die sechste Anfrage hier ankommen.
    expect(users.findByUsername).toHaveBeenCalledTimes(5);
  });

  it("Bestehende 429-Semantik bleibt: alter Test 'antwortet 429 nach fünf Fehlversuchen' funktioniert unverändert", async () => {
    // Dieser Test spiegelt den bestehenden Test aus auth-api.test.ts wider.
    // Er muss grün bleiben, damit die Rückwärtskompatibilität gewahrt ist.
    const { baseUrl } = await boot();
    for (let i = 0; i < 5; i += 1) {
      expect((await login(baseUrl, USER.username, "falsch")).status).toBe(401);
    }
    const blocked = await login(baseUrl);
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toEqual({
      error: { code: "TOO_MANY_REQUESTS" },
    });
  });
});

// Review-Befund F1: Die Rate-Limit-Map wuchs unbegrenzt, weil abgelaufene
// Einträge nur beim Zugriff auf genau diesen Schlüssel entfernt wurden. Ein
// nicht authentifizierter Client konnte so beliebig viele Schlüssel anlegen.
// Vertrag für die Implementierung: createRateLimiter({ maxKeys }) begrenzt die
// Zahl gehaltener Schlüssel; beim Überschreiten wird der älteste Eintrag
// verdrängt.
describe("createRateLimiter – Speicherbegrenzung (Review-Befund F1)", () => {
  it("begrenzt die Zahl der Schlüssel auf maxKeys und verdrängt den ältesten", () => {
    const limiter = createRateLimiter({ maxKeys: 3, now: () => 0 });
    for (const key of ["k1", "k2", "k3"]) {
      for (let i = 0; i < 5; i += 1) {
        limiter.recordFailure(key);
      }
    }
    // Neuer Schlüssel überschreitet maxKeys → ältester Eintrag (k1) wird verdrängt.
    limiter.recordFailure("k4");

    expect(limiter.check("k1").allowed).toBe(true);
    expect(limiter.check("k2").allowed).toBe(false);
    expect(limiter.check("k3").allowed).toBe(false);
    expect(limiter.check("k4").allowed).toBe(true);
  });
});
