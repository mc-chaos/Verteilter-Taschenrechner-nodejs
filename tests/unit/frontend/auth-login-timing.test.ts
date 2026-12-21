// TASK-26 / Review-Befund 3 (MAJOR): User-Enumeration über Timing.
// Bei unbekanntem Nutzer muss trotzdem ein scrypt-Vergleich gegen einen
// festen Dummy-Hash laufen, damit die Antwortzeit die Existenz des Nutzers
// nicht verrät. Der Test ersetzt verifyPassword durch einen Spion und prüft,
// dass er in beiden Fällen genau einmal aufgerufen wird.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ verify: vi.fn() }));

vi.mock("../../../src/frontend/src/auth-password.js", () => ({
  verifyPassword: mocks.verify, // dummy-Spion
}));

import { createApp } from "../../../src/frontend/src/app.js";
import { createResultStore } from "../../../src/frontend/src/result-store.js";
import { fakeHistory, startServer, type TestServer } from "./helpers.js";

const servers: TestServer[] = [];

beforeEach(() => {
  mocks.verify.mockReset();
  mocks.verify.mockResolvedValue(false);
});

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()));
  vi.restoreAllMocks();
});

async function boot() {
  const app = createApp({
    calculator: { calculate: vi.fn(async () => {}) },
    history: fakeHistory([]),
    store: createResultStore(),
    auth: {
      mode: "session",
      users: {
        findByUsername: vi.fn(async (username: string) =>
          username === "alice"
            ? {
                id: 1,
                username: "alice",
                role: "user",
                passwordHash: "dummy-hash",
              }
            : null
        ),
      },
      sessions: {
        create: vi.fn(async () => "session-value"),
        find: vi.fn(async () => null),
        delete: vi.fn(async () => {}),
      },
      rateLimiter: {
        check: () => ({ allowed: true }),
        recordFailure: () => {},
        recordSuccess: () => {},
      },
      issuer: "http://frontend.test",
      publicKey: "public-key",
      kid: "kid-1",
    },
  });
  const server = await startServer(app);
  servers.push(server);
  return server;
}

async function attempt(baseUrl: string, username: string): Promise<number> {
  const res = await fetch(`${baseUrl}/api/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username, password: "egal" }),
  });
  return res.status;
}

describe("Login-Timing bei unbekanntem Nutzer", () => {
  it("ruft verifyPassword auch für einen unbekannten Nutzer auf", async () => {
    const server = await boot();
    expect(await attempt(server.baseUrl, "unbekannt")).toBe(401);
    expect(mocks.verify).toHaveBeenCalledTimes(1);
  });

  it("ruft verifyPassword für einen bekannten Nutzer mit dem gespeicherten Hash auf", async () => {
    const server = await boot();
    expect(await attempt(server.baseUrl, "alice")).toBe(401);
    expect(mocks.verify).toHaveBeenCalledWith("egal", "dummy-hash");
  });
});
