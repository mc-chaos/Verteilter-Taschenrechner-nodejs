// TASK-26 — Rote Tests für die Auth-Endpunkte des Frontends.
// Vertrag für die Implementierung (Smith): createApp in app.ts nimmt eine
// optionale Auth-Abhängigkeit entgegen (ohne sie gilt AUTH_MODE=off):
//
//   auth: {
//     mode: "session";
//     users: { findByUsername(username: string): Promise<{
//       id: number; username: string; role: string; passwordHash: string;
//     } | null> };
//     sessions: SessionStore;          // siehe auth-session-store.test.ts
//     rateLimiter: RateLimiter;        // siehe auth-rate-limit.test.ts
//     issuer: string;
//     publicKey: KeyObject | string;
//     kid: string;
//     secureCookies?: boolean;         // Default false
//     jwksUri?: string;
//   }
//
// Endpunkte: POST /api/login (200 mit Nutzerobjekt und Cookies, 401 mit
// einheitlicher Meldung, 429 nach zu vielen Fehlversuchen),
// POST /api/logout (200, Cookies gelöscht), GET /api/session (200/401),
// GET /auth/jwks, GET /.well-known/openid-configuration.
// In session sind /api/calculation, /api/result und /api/history ohne
// Session 401. POST/PUT/DELETE unter /api/ verlangen – außer /api/login –
// ein zum Cookie passendes X-CSRF-Token (sonst 403). In off bleibt alles
// wie bisher.
import { generateKeyPairSync, type KeyObject } from "node:crypto";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createApp } from "../../../src/frontend/src/app.js";
import { createResultStore } from "../../../src/frontend/src/result-store.js";
import { hashPassword } from "../../../src/frontend/src/auth-password.js";
import { createRateLimiter } from "../../../src/frontend/src/auth-rate-limit.js";
import type { SessionStore } from "../../../src/frontend/src/auth-session-store.js";
import {
  fakeHistory,
  startServer,
  validRequest,
  type TestServer,
} from "./helpers.js";

const PASSWORT = "synthetisches-testpasswort";
const ISSUER = "http://frontend.test";
const JWKS_URI = `${ISSUER}/auth/jwks`;
const KID = "kid-1";
const USER = { id: 1, username: "alice", role: "user" };

let aliceHash: string;
let publicKey: KeyObject;
let now = 0;
const servers: TestServer[] = [];

beforeAll(async () => {
  aliceHash = await hashPassword(PASSWORT);
  publicKey = Object.values(
    generateKeyPairSync("rsa", { modulusLength: 2048 })
  ).find((entry) => entry.type === "public") as KeyObject;
});

beforeEach(() => {
  now = 0;
});

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()));
  vi.restoreAllMocks();
});

function createFakeSessions(): SessionStore & { tokens: Map<string, number> } {
  const tokens = new Map<string, number>();
  let counter = 0;
  return {
    tokens,
    async create(userId) {
      counter += 1;
      const sessionValue = `s-${counter}`;
      tokens.set(sessionValue, userId);
      return sessionValue;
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

function createFakeUsers() {
  return {
    findByUsername: vi.fn(async (username: string) =>
      username === USER.username ? { ...USER, passwordHash: aliceHash } : null
    ),
  };
}

async function boot(options: { auth?: boolean; secureCookies?: boolean } = {}) {
  const sessions = createFakeSessions();
  const users = createFakeUsers();
  const rateLimiter = createRateLimiter({ now: () => now });
  const app = createApp({
    calculator: { calculate: vi.fn(async () => {}) },
    history: fakeHistory([]),
    store: createResultStore(),
    ...(options.auth === false
      ? {}
      : {
          auth: {
            mode: "session",
            users,
            sessions,
            rateLimiter,
            issuer: ISSUER,
            publicKey,
            kid: KID,
            secureCookies: options.secureCookies ?? false,
            jwksUri: JWKS_URI,
          },
        }),
  });
  const server = await startServer(app);
  servers.push(server);
  return { server, sessions, users, baseUrl: server.baseUrl };
}

async function login(
  baseUrl: string,
  username = USER.username,
  pw = PASSWORT
): Promise<Response> {
  return fetch(`${baseUrl}/api/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username, password: pw }),
  });
}

async function loginWithHeaders(
  baseUrl: string,
  headers: Record<string, string>
): Promise<Response> {
  const pw = PASSWORT;
  return fetch(`${baseUrl}/api/login`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify({ username: USER.username, password: pw }),
  });
}

function cookiesFrom(response: Response): Record<string, string> {
  const cookies: Record<string, string> = {};
  for (const line of response.headers.getSetCookie()) {
    const [pair] = line.split(";");
    const index = pair.indexOf("=");
    cookies[pair.slice(0, index).trim()] = pair.slice(index + 1).trim();
  }
  return cookies;
}

function cookieHeader(cookies: Record<string, string>): string {
  return Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
}

function setCookieLines(response: Response): string[] {
  return response.headers.getSetCookie();
}

describe("POST /api/login", () => {
  it("antwortet 200 mit Nutzerobjekt und setzt Session- und CSRF-Cookie", async () => {
    const { baseUrl, sessions } = await boot();
    const res = await login(baseUrl);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(USER);
    expect(sessions.tokens.size).toBe(1);

    const lines = setCookieLines(res);
    const sessionLine = lines.find((line) => line.startsWith("session="));
    const csrfLine = lines.find((line) => line.startsWith("csrf="));
    expect(sessionLine).toBeDefined();
    expect(csrfLine).toBeDefined();
    expect(sessionLine).toMatch(/HttpOnly/i);
    expect(sessionLine).toMatch(/SameSite=/i);
    expect(sessionLine).toMatch(/Path=\//i);
    expect(sessionLine).not.toMatch(/Secure/i);
    expect(csrfLine).not.toMatch(/HttpOnly/i);
    expect(csrfLine).toMatch(/Path=\//i);
  });

  it("setzt Secure nur, wenn es konfiguriert ist", async () => {
    const { baseUrl } = await boot({ secureCookies: true });
    const res = await login(baseUrl);
    // TASK-31 N2: Mit Secure heißt das Cookie __Host-session.
    const sessionLine = setCookieLines(res).find((line) =>
      line.startsWith("__Host-session=")
    );
    expect(sessionLine).toMatch(/Secure/i);
  });

  it("antwortet 401 mit derselben Meldung bei falschem Passwort und unbekanntem Nutzer", async () => {
    const { baseUrl } = await boot();
    const wrongPass = await login(baseUrl, USER.username, "falsch");
    const unknownUser = await login(baseUrl, "unbekannt", PASSWORT);
    expect(wrongPass.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(await wrongPass.json()).toEqual(await unknownUser.json());
  });

  it("setzt bei 401 keinen Session-Cookie", async () => {
    const { baseUrl } = await boot();
    const res = await login(baseUrl, USER.username, "falsch");
    expect(
      setCookieLines(res).some((line) => line.startsWith("session="))
    ).toBe(false);
  });

  it("lehnt einen Cross-Origin-Login ab und erlaubt den gleichen Origin", async () => {
    const { baseUrl } = await boot();
    const cross = await loginWithHeaders(baseUrl, {
      origin: "http://evil.test",
      referer: "http://evil.test/",
    });
    expect(cross.status).toBe(403);
    const same = await loginWithHeaders(baseUrl, {
      origin: baseUrl,
      referer: `${baseUrl}/`,
    });
    expect(same.status).toBe(200);
  });

  it("antwortet 429 nach fünf Fehlversuchen, auch mit richtigem Passwort", async () => {
    const { baseUrl } = await boot();
    for (let i = 0; i < 5; i += 1) {
      expect((await login(baseUrl, USER.username, "falsch")).status).toBe(401);
    }
    const blocked = await login(baseUrl);
    expect(blocked.status).toBe(429);
  });
});

describe("POST /api/logout", () => {
  it("antwortet 200, löscht die Session und räumt die Cookies ab", async () => {
    const { baseUrl, sessions } = await boot();
    const loginRes = await login(baseUrl);
    const cookies = cookiesFrom(loginRes);
    const res = await fetch(`${baseUrl}/api/logout`, {
      method: "POST",
      headers: {
        cookie: cookieHeader(cookies),
        "x-csrf-token": cookies.csrf,
      },
    });
    expect(res.status).toBe(200);
    expect(sessions.tokens.size).toBe(0);
    const cleared = setCookieLines(res).filter(
      (line) => line.startsWith("session=") || line.startsWith("csrf=")
    );
    expect(cleared).toHaveLength(2);
    for (const line of cleared) {
      expect(line).toMatch(/Max-Age=0|Expires=Thu, 01 Jan 1970/i);
    }
  });
});

describe("GET /api/session", () => {
  it("antwortet 200 mit dem angemeldeten Nutzer", async () => {
    const { baseUrl } = await boot();
    const cookies = cookiesFrom(await login(baseUrl));
    const res = await fetch(`${baseUrl}/api/session`, {
      headers: { cookie: cookieHeader(cookies) },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(USER);
  });

  it("antwortet 401 ohne und mit unbekannter Session", async () => {
    const { baseUrl } = await boot();
    const without = await fetch(`${baseUrl}/api/session`);
    const unknown = await fetch(`${baseUrl}/api/session`, {
      headers: { cookie: "session=unbekannt" },
    });
    expect(without.status).toBe(401);
    expect(unknown.status).toBe(401);
  });
});

describe("Schutz der API in session", () => {
  it("antwortet 401 ohne Session für /api/result, /api/history und /api/calculation", async () => {
    const { baseUrl } = await boot();
    expect((await fetch(`${baseUrl}/api/result`)).status).toBe(401);
    expect((await fetch(`${baseUrl}/api/history`)).status).toBe(401);
    const calculation = await fetch(`${baseUrl}/api/calculation`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(validRequest()),
    });
    expect(calculation.status).toBe(401);
  });

  it("verlangt bei POST/PUT/DELETE unter /api/ ein passendes CSRF-Token", async () => {
    const { baseUrl } = await boot();
    const cookies = cookiesFrom(await login(baseUrl));
    const cookie = cookieHeader(cookies);

    const missing = await fetch(`${baseUrl}/api/calculation`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify(validRequest()),
    });
    expect(missing.status).toBe(403);

    const wrong = await fetch(`${baseUrl}/api/calculation`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
        "x-csrf-token": "falsches-token",
      },
      body: JSON.stringify(validRequest()),
    });
    expect(wrong.status).toBe(403);

    const accepted = await fetch(`${baseUrl}/api/calculation`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
        "x-csrf-token": cookies.csrf,
      },
      body: JSON.stringify(validRequest()),
    });
    expect(accepted.status).toBe(202);

    const deleteWithoutCsrf = await fetch(`${baseUrl}/api/calculation`, {
      method: "DELETE",
      headers: { cookie },
    });
    expect(deleteWithoutCsrf.status).toBe(403);
  });
});

describe("JWKS und Discovery", () => {
  it("liefert /auth/jwks mit dem öffentlichen Schlüssel", async () => {
    const { baseUrl } = await boot();
    const res = await fetch(`${baseUrl}/auth/jwks`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { keys: Array<Record<string, unknown>> };
    expect(body.keys[0]).toMatchObject({ kty: "RSA", alg: "RS256", kid: KID });
  });

  it("liefert /.well-known/openid-configuration mit issuer und jwks_uri", async () => {
    const { baseUrl } = await boot();
    const res = await fetch(`${baseUrl}/.well-known/openid-configuration`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.issuer).toBe(ISSUER);
    expect(body.jwks_uri).toBe(JWKS_URI);
  });
});

describe("AUTH_MODE=off (Default ohne Auth-Abhängigkeit)", () => {
  it("lässt die bestehenden Endpunkte ohne Session und CSRF zu", async () => {
    const { baseUrl } = await boot({ auth: false });
    expect((await fetch(`${baseUrl}/api/result`)).status).toBe(204);
    expect((await fetch(`${baseUrl}/api/history`)).status).toBe(200);
    const calculation = await fetch(`${baseUrl}/api/calculation`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(validRequest()),
    });
    expect(calculation.status).toBe(202);
  });

  it("beantwortet Login, Logout und Session im Off-Modus mit 404", async () => {
    const { baseUrl } = await boot({ auth: false });
    const login = await fetch(`${baseUrl}/api/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "alice", password: "egal" }),
    });
    const logout = await fetch(`${baseUrl}/api/logout`, { method: "POST" });
    const session = await fetch(`${baseUrl}/api/session`);
    expect(login.status).toBe(404);
    expect(logout.status).toBe(404);
    expect(session.status).toBe(404);
  });
});
