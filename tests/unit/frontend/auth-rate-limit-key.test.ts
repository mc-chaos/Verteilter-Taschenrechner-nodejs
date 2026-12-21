// TASK-33 (Review N2 zu TASK-28) – Rate-Limit-Schlüssel begrenzen.
//
// Vertrag für die Implementierung (Smith): app.ts exportiert
//   userRateLimitKey(username: string): string
// Der Schlüssel ist deterministisch, höchstens 128 Zeichen lang und kollidiert
// nicht zwischen langen Usernames, die sich nur am Ende unterscheiden (also
// nicht bloß gekürzt). Der Login benutzt denselben Schlüssel für den
// Username-Zähler, damit ein 100-KB-Username nicht ~1 GB belegbaren Speicher
// über maxKeys Einträge ermöglicht.

import { afterEach, describe, expect, it } from "vitest";
import http from "node:http";
import { createApp, userRateLimitKey } from "../../../src/frontend/src/app.js";
import { createResultStore } from "../../../src/frontend/src/result-store.js";
import { createRateLimiter } from "../../../src/frontend/src/auth-rate-limit.js";
import { fakeHistory, startServer, type TestServer } from "./helpers.js";

// Obergrenze: `user:` + 64 Hexzeichen (sha256) = 69; 128 lässt Spielraum,
// schließt aber jeden ungekürzten Username aus.
const MAX_KEY_LENGTH = 128;

describe("userRateLimitKey – Schlüsselgröße begrenzt (TASK-33)", () => {
  it("begrenzt den Schlüssel für einen sehr langen Username", () => {
    const key = userRateLimitKey("u".repeat(100_000));
    expect(typeof key).toBe("string");
    expect(key.length).toBeGreaterThan(0);
    expect(key.length).toBeLessThanOrEqual(MAX_KEY_LENGTH);
  });

  it("kollidiert nicht zwischen langen Usernames, die sich nur am Ende unterscheiden", () => {
    const prefix = "a".repeat(99_999);
    expect(userRateLimitKey(`${prefix}x`)).not.toBe(
      userRateLimitKey(`${prefix}y`)
    );
  });

  it("ist deterministisch für denselben Username", () => {
    const name = "u".repeat(50_000);
    expect(userRateLimitKey(name)).toBe(userRateLimitKey(name));
  });

  it("unterscheidet normale Usernames", () => {
    expect(userRateLimitKey("alice")).not.toBe(userRateLimitKey("bob"));
  });
});

const servers: TestServer[] = [];

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()));
});

function createFakeSessions() {
  const tokens = new Map<string, number>();
  let counter = 0;
  return {
    async create(userId: number) {
      counter += 1;
      const value = `s-${counter}`;
      tokens.set(value, userId);
      return value;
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

// Der Rate-Limiter wird beobachtet: jeder übergebene Schlüssel landet in
// seenKeys. So ist die Schlüsselgröße auch über den Login-Pfad nachweisbar.
async function boot(): Promise<{ baseUrl: string; seenKeys: string[] }> {
  const seenKeys: string[] = [];
  const inner = createRateLimiter({ now: () => Date.now() });
  const rateLimiter = {
    check(key: string) {
      seenKeys.push(key);
      return inner.check(key);
    },
    recordFailure(key: string) {
      inner.recordFailure(key);
    },
    recordSuccess(key: string) {
      inner.recordSuccess(key);
    },
  };
  const app = createApp({
    calculator: { calculate: async () => undefined },
    history: fakeHistory([]),
    store: createResultStore(),
    auth: {
      mode: "session",
      users: { findByUsername: async () => null },
      sessions: createFakeSessions(),
      rateLimiter,
      issuer: "http://frontend.test",
      publicKey: "dummy-public-key",
      kid: "kid-1",
    },
  });
  // 127.0.0.1 statt localhost, damit mehrere Quell-IPs unterscheidbar sind.
  const server = await startServer(app, "127.0.0.1");
  servers.push(server);
  return { baseUrl: server.baseUrl, seenKeys };
}

// Login mit wählbarer Quell-IP (127.0.0.1, 127.0.0.2, …).
function loginFrom(
  baseUrl: string,
  localAddress: string,
  username: string,
  password: string
): Promise<number> {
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
        res.on("end", () => resolve(res.statusCode ?? 0));
      }
    );
    req.on("error", reject);
    req.end(JSON.stringify({ username, password }));
  });
}

describe("POST /api/login – langer Username (TASK-33)", () => {
  it("hält alle Rate-Limit-Schlüssel klein und sperrt nach 5 Fehlversuchen auch von frischer IP", async () => {
    const { baseUrl, seenKeys } = await boot();
    const longName = "u".repeat(10_000);

    for (let i = 0; i < 5; i += 1) {
      expect(await loginFrom(baseUrl, "127.0.0.1", longName, "falsch")).toBe(
        401
      );
    }
    // Frische IP: ein reines IP-Limit ließe 401 durch. 429 beweist, dass der
    // Username-Bucket trotz begrenztem Schlüssel greift.
    expect(await loginFrom(baseUrl, "127.0.0.2", longName, "falsch")).toBe(429);

    expect(seenKeys.length).toBeGreaterThan(0);
    for (const key of seenKeys) {
      expect(key.length).toBeLessThanOrEqual(MAX_KEY_LENGTH);
    }
  });
});
