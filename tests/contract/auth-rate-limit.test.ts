// TASK-65.4.1: Login-Rate-Limit (docs/auth.md §11, rest.yaml 429).
// Zwei getrennte Zaehler (Username/IP), Defaults 5 Fehlversuche in 60 s,
// begrenzte Map (maxKeys 10000) mit Verdraengung: abgelaufene Fenster zuerst,
// dann aeltester nicht gesperrter, zuletzt aeltester gesperrter Eintrag
// (TASK-32). Bewusste Trade-offs: gueltiger Login trotz IP-Sperre (F2),
// harte Username-Sperre (F3), kein Retry-After (F4).
// RED: src/frontend/src/auth-rate-limit.ts und src/frontend/src/app.ts fehlen
// (TASK-65.4.2 / TASK-65.3.2).
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { RateLimiterModule } from "../helpers/contracts.js";
import { futureImport } from "../helpers/future.js";
import {
  ALICE_PASS,
  BOB_PASS,
  authHarness,
  login,
  type AuthHarness,
  type FakeClock,
} from "../helpers/auth.js";
import {
  backendFake,
  createResultStore,
  historyFake,
  startFrontend,
  type RunningFrontend,
} from "../helpers/harness.js";

function clock(): FakeClock {
  return {
    current: new Date("2026-11-30T19:40:00.123Z"),
    advance(ms: number): void {
      this.current = new Date(this.current.getTime() + ms);
    },
  };
}

describe("Rate-Limiter-Modul (auth.md §11, RED)", function () {
  let create: RateLimiterModule["createRateLimiter"];

  beforeAll(async () => {
    const mod = await futureImport<RateLimiterModule>(
      "src/frontend/src/auth-rate-limit.ts"
    );
    create = mod.createRateLimiter;
  });

  it("Defaults: 5 Fehlversuche sperren, 4 noch nicht", function () {
    const limiter = create();
    for (let i = 0; i < 4; i += 1) {
      limiter.recordFailure("user:a");
    }
    expect(limiter.isBlocked("user:a")).toBe(false);
    limiter.recordFailure("user:a");
    expect(limiter.isBlocked("user:a")).toBe(true);
  });

  it("60-Sekunden-Fenster: nach 61 s wieder frei, nach 30 s noch gesperrt", function () {
    const c = clock();
    const limiter = create({ now: () => c.current });
    for (let i = 0; i < 5; i += 1) {
      limiter.recordFailure("user:a");
    }
    expect(limiter.isBlocked("user:a")).toBe(true);
    c.advance(30000);
    expect(limiter.isBlocked("user:a")).toBe(true);
    c.advance(31000);
    expect(limiter.isBlocked("user:a")).toBe(false);
  });

  it("reset setzt den Zaehler zurueck (Erfolg, auth.md §11)", function () {
    const limiter = create();
    for (let i = 0; i < 5; i += 1) {
      limiter.recordFailure("user:a");
    }
    expect(limiter.isBlocked("user:a")).toBe(true);
    limiter.reset("user:a");
    expect(limiter.isBlocked("user:a")).toBe(false);
  });

  it("Verdraengung 1: abgelaufene Fenster werden zuerst entfernt (TASK-32)", function () {
    const c = clock();
    const limiter = create({ maxKeys: 3, now: () => c.current });
    for (let i = 0; i < 5; i += 1) {
      limiter.recordFailure("alt-abgelaufen");
    }
    c.advance(61000);
    for (let i = 0; i < 5; i += 1) {
      limiter.recordFailure("gesperrt-aktiv");
    }
    limiter.recordFailure("teilzaehler");
    expect(limiter.has("alt-abgelaufen")).toBe(true);
    limiter.recordFailure("neu");
    expect(limiter.has("alt-abgelaufen")).toBe(false);
    expect(limiter.has("gesperrt-aktiv")).toBe(true);
    expect(limiter.has("teilzaehler")).toBe(true);
    expect(limiter.has("neu")).toBe(true);
  });

  it("Verdraengung 2: aeltester nicht gesperrter Eintrag vor gesperrten (TASK-32)", function () {
    const c = clock();
    const limiter = create({ maxKeys: 3, now: () => c.current });
    for (let i = 0; i < 5; i += 1) {
      limiter.recordFailure("gesperrt-aelter");
    }
    c.advance(1000);
    limiter.recordFailure("teil-aelter");
    c.advance(1000);
    limiter.recordFailure("teil-juenger");
    limiter.recordFailure("neu");
    expect(limiter.has("gesperrt-aelter")).toBe(true);
    expect(limiter.isBlocked("gesperrt-aelter")).toBe(true);
    expect(limiter.has("teil-aelter")).toBe(false);
    expect(limiter.has("teil-juenger")).toBe(true);
  });

  it("Verdraengung 3: nur gesperrte Einträge — aeltester gesperrter weicht (Restrisiko TASK-32)", function () {
    const c = clock();
    const limiter = create({ maxKeys: 3, now: () => c.current });
    for (const key of ["s1", "s2", "s3"]) {
      for (let i = 0; i < 5; i += 1) {
        limiter.recordFailure(key);
      }
      c.advance(1000);
    }
    limiter.recordFailure("neu");
    expect(limiter.has("s1")).toBe(false);
    expect(limiter.isBlocked("s1")).toBe(false);
    expect(limiter.isBlocked("s2")).toBe(true);
    expect(limiter.isBlocked("s3")).toBe(true);
  });

  it("Default maxKeys=10000: der 10001. Schluessel verdraengt den aeltesten", function () {
    const limiter = create();
    for (let i = 0; i < 10000; i += 1) {
      limiter.recordFailure(`key-${i}`);
    }
    expect(limiter.has("key-0")).toBe(true);
    limiter.recordFailure("key-10000");
    expect(limiter.has("key-0")).toBe(false);
    expect(limiter.has("key-10000")).toBe(true);
  });
});

describe("Login-Rate-Limit ueber HTTP (auth.md §11, rest.yaml)", function () {
  let harness: AuthHarness;
  let frontend: RunningFrontend;

  beforeEach(async () => {
    harness = authHarness();
    frontend = await startFrontend({
      calculate: backendFake().calculate,
      readHistory: historyFake([]).readHistory,
      resultStore: await createResultStore(),
      authMode: "session",
      auth: harness.auth,
    });
  });

  afterEach(async () => {
    await frontend.close();
  });

  async function fail(username: string, times: number): Promise<void> {
    for (let i = 0; i < times; i += 1) {
      const res = await login(frontend.baseUrl, username, "falsches-passwort");
      expect(res.status).toBe(401);
    }
  }

  it("F2: gueltiger Login trotz IP-Sperre — anderer Nutzer bleibt erfolgreich", async () => {
    // 5 Fehlversuche von derselben IP sperren den IP-Zaehler.
    await fail("alice", 5);
    const bob = await login(frontend.baseUrl, "bob", BOB_PASS);
    expect(bob.status).toBe(200);
  });

  it("F3: harte Username-Sperre — auch gueltige Zugangsdaten ergeben 429", async () => {
    await fail("alice", 5);
    const res = await login(frontend.baseUrl, "alice", ALICE_PASS);
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: { code: "TOO_MANY_REQUESTS" } });
  });

  it("Erfolg setzt nur den Username-Zaehler zurueck (auth.md §11)", async () => {
    await fail("alice", 4);
    const first = await login(frontend.baseUrl, "alice", ALICE_PASS);
    expect(first.status).toBe(200);
    // Ohne Reset waere der Username-Zaehler jetzt bei 5 und der naechste
    // gueltige Login gesperrt; die IP-Sperre (5 Fehlversuche) hindert ihn nicht.
    await fail("alice", 1);
    const second = await login(frontend.baseUrl, "alice", ALICE_PASS);
    expect(second.status).toBe(200);
  });

  it("Fensterende: nach 61 s ist der Login wieder moeglich", async () => {
    await fail("alice", 5);
    const blocked = await login(frontend.baseUrl, "alice", ALICE_PASS);
    expect(blocked.status).toBe(429);
    harness.clock.advance(61000);
    const free = await login(frontend.baseUrl, "alice", ALICE_PASS);
    expect(free.status).toBe(200);
  });

  it("IP-Zaehler: 5 Fehlversuche ueber verschiedene Nutzer sperren die IP", async () => {
    for (const name of ["u1", "u2", "u3", "u4", "u5"]) {
      const res = await login(frontend.baseUrl, name, "falsches-passwort");
      expect(res.status).toBe(401);
    }
    // Frischer Username, aber die IP ist gesperrt: Fehlerpfad -> 429.
    const blocked = await login(frontend.baseUrl, "u6", "falsches-passwort");
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toEqual({
      error: { code: "TOO_MANY_REQUESTS" },
    });
  });

  it("Unbekannter Nutzer zaehlt mit: 5 Fehlversuche, dann 429", async () => {
    await fail("gibtsnicht", 5);
    const blocked = await login(frontend.baseUrl, "gibtsnicht", "beliebig");
    expect(blocked.status).toBe(429);
  });
});
