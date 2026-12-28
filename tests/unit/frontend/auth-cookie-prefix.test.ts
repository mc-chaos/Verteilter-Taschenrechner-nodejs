// TASK-31 N2: Cookie-Präfix nach RFC 6265bis.
// Bei secureCookies=true heißen die Cookies __Host-session und __Host-csrf
// und tragen Secure, Path=/ und kein Domain. Bei false bleiben es session und
// csrf ohne Secure. Der __Host-Präfix verlangt genau diese Attribute.
import { generateKeyPairSync, scryptSync, type KeyObject } from "node:crypto";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../../../src/frontend/src/app.js";
import { createResultStore } from "../../../src/frontend/src/result-store.js";
import { createRateLimiter } from "../../../src/frontend/src/auth-rate-limit.js";
import type { SessionStore } from "../../../src/frontend/src/auth-session-store.js";
import {
  fakeHistory,
  startServer,
  validRequest,
  type TestServer,
} from "./helpers.js";

const DUMMY_PASSWORT = "synthetisches-testpasswort";
const ISSUER = "http://frontend.test";
const KID = "kid-1";
const USER = { id: 1, username: "alice", role: "user" };
const SALT = Buffer.from("0123456789abcdef0123456789abcdef", "hex");

// Günstiger Legacy-Hash (N=16384): Die Cookie-Tests prüfen nicht die
// scrypt-Parameter, sondern Namen und Attribute.
const ALICE_HASH = (() => {
  const digest = scryptSync(DUMMY_PASSWORT, SALT, 32, { N: 16384, r: 8, p: 1 });
  return [
    "scrypt",
    16384,
    8,
    1,
    SALT.toString("base64"),
    digest.toString("base64"),
  ].join("$");
})();

let publicKey: KeyObject;
const servers: TestServer[] = [];

beforeAll(() => {
  publicKey = Object.values(
    generateKeyPairSync("rsa", { modulusLength: 2048 })
  ).find((entry) => entry.type === "public") as KeyObject;
});

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()));
  vi.restoreAllMocks();
});

function createFakeSessions(): SessionStore {
  const tokens = new Map<string, number>();
  let counter = 0;
  return {
    async create(userId) {
      counter += 1;
      const value = `s-${counter}`;
      tokens.set(value, userId);
      return value;
    },
    async find(token) {
      const userId = tokens.get(token);
      return userId === undefined ? null : { userId };
    },
    async delete(token) {
      tokens.delete(token);
    },
  };
}

async function boot(secureCookies: boolean): Promise<string> {
  const app = createApp({
    calculator: { calculate: vi.fn(async () => {}) },
    history: fakeHistory([]),
    store: createResultStore(),
    auth: {
      mode: "session",
      users: {
        findByUsername: async (username: string) =>
          username === USER.username
            ? { ...USER, passwordHash: ALICE_HASH }
            : null,
      },
      sessions: createFakeSessions(),
      rateLimiter: createRateLimiter({ now: () => 0 }),
      issuer: ISSUER,
      publicKey,
      kid: KID,
      secureCookies,
    },
  });
  const server = await startServer(app);
  servers.push(server);
  return server.baseUrl;
}

async function login(baseUrl: string): Promise<Response> {
  return fetch(`${baseUrl}/api/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: USER.username, password: DUMMY_PASSWORT }),
  });
}

interface ParsedCookie {
  name: string;
  value: string;
  line: string;
}

function cookiesFrom(response: Response): ParsedCookie[] {
  return response.headers.getSetCookie().map((line) => {
    const pair = line.split(";")[0];
    const index = pair.indexOf("=");
    return {
      name: pair.slice(0, index).trim(),
      value: pair.slice(index + 1).trim(),
      line,
    };
  });
}

function byName(
  cookies: ParsedCookie[],
  name: string
): ParsedCookie | undefined {
  return cookies.find((cookie) => cookie.name === name);
}

function cookieHeader(cookies: ParsedCookie[]): string {
  return cookies.map((cookie) => `${cookie.name}=${cookie.value}`).join("; ");
}

describe("Cookie-Namen mit secureCookies=true (__Host-Präfix)", () => {
  it("setzt beim Login __Host-session und __Host-csrf mit Secure, Path=/ und ohne Domain", async () => {
    const baseUrl = await boot(true);
    const cookies = cookiesFrom(await login(baseUrl));

    const session = byName(cookies, "__Host-session");
    const csrf = byName(cookies, "__Host-csrf");
    expect(session).toBeDefined();
    expect(csrf).toBeDefined();
    expect(byName(cookies, "session")).toBeUndefined();
    expect(byName(cookies, "csrf")).toBeUndefined();

    expect(session?.line).toMatch(/; Secure/i);
    expect(session?.line).toMatch(/; Path=\//i);
    expect(session?.line).toMatch(/HttpOnly/i);
    expect(session?.line).not.toMatch(/Domain=/i);
    expect(csrf?.line).toMatch(/; Secure/i);
    expect(csrf?.line).toMatch(/; Path=\//i);
    expect(csrf?.line).not.toMatch(/HttpOnly/i);
    expect(csrf?.line).not.toMatch(/Domain=/i);
  });

  it("löscht beim Logout __Host-session und __Host-csrf", async () => {
    const baseUrl = await boot(true);
    const cookies = cookiesFrom(await login(baseUrl));
    const res = await fetch(`${baseUrl}/api/logout`, {
      method: "POST",
      headers: {
        cookie: cookieHeader(cookies),
        "x-csrf-token": byName(cookies, "__Host-csrf")?.value ?? "",
      },
    });
    expect(res.status).toBe(200);
    const cleared = cookiesFrom(res);
    for (const name of ["__Host-session", "__Host-csrf"]) {
      const cookie = byName(cleared, name);
      expect(cookie).toBeDefined();
      expect(cookie?.line).toMatch(/Max-Age=0|Expires=Thu, 01 Jan 1970/i);
    }
  });

  it("akzeptiert das CSRF-Token aus __Host-csrf", async () => {
    const baseUrl = await boot(true);
    const cookies = cookiesFrom(await login(baseUrl));
    const csrf = byName(cookies, "__Host-csrf")?.value ?? "";

    const missing = await fetch(`${baseUrl}/api/calculation`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: cookieHeader(cookies),
      },
      body: JSON.stringify(validRequest()),
    });
    expect(missing.status).toBe(403);

    const accepted = await fetch(`${baseUrl}/api/calculation`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: cookieHeader(cookies),
        "x-csrf-token": csrf,
      },
      body: JSON.stringify(validRequest()),
    });
    expect(accepted.status).toBe(202);
  });
});

describe("Cookie-Namen mit secureCookies=false", () => {
  it("behält session und csrf ohne Secure und ohne __Host-Präfix", async () => {
    const baseUrl = await boot(false);
    const cookies = cookiesFrom(await login(baseUrl));

    expect(byName(cookies, "session")).toBeDefined();
    expect(byName(cookies, "csrf")).toBeDefined();
    expect(byName(cookies, "__Host-session")).toBeUndefined();
    expect(byName(cookies, "__Host-csrf")).toBeUndefined();
    for (const cookie of cookies) {
      expect(cookie.line).not.toMatch(/Secure/i);
    }
  });

  it("akzeptiert das CSRF-Token aus csrf", async () => {
    const baseUrl = await boot(false);
    const cookies = cookiesFrom(await login(baseUrl));
    const csrf = byName(cookies, "csrf")?.value ?? "";
    const accepted = await fetch(`${baseUrl}/api/calculation`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: cookieHeader(cookies),
        "x-csrf-token": csrf,
      },
      body: JSON.stringify(validRequest()),
    });
    expect(accepted.status).toBe(202);
  });
});
