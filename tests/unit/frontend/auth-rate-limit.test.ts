// TASK-26 — Rote Tests für den Fehlversuchs-Zähler beim Login.
// Vertrag für die Implementierung (Smith):
//   src/frontend/src/auth-rate-limit.ts exportiert
//     interface RateLimitDecision { allowed: boolean; retryAfterSeconds?: number }
//     interface RateLimiter {
//       check(key: string): RateLimitDecision;
//       recordFailure(key: string): void;
//       recordSuccess(key: string): void;
//     }
//     createRateLimiter(options?: {
//       maxFailures?: number;   // Default 5
//       windowMs?: number;      // Default 60_000
//       now?: () => number;     // Millisekunden
//     }): RateLimiter
// Nach maxFailures Fehlversuchen im Fenster ist der Schlüssel gesperrt.
// Ein Erfolg setzt den Zähler zurück; nach Ablauf des Fensters ebenso.
import { describe, expect, it } from "vitest";
import { createRateLimiter } from "../../../src/frontend/src/auth-rate-limit.js";

function failTimes(
  limiter: ReturnType<typeof createRateLimiter>,
  key: string,
  times: number
): void {
  for (let i = 0; i < times; i += 1) {
    limiter.recordFailure(key);
  }
}

describe("createRateLimiter", () => {
  it("erlaubt fünf Fehlversuche und sperrt den sechsten", () => {
    const limiter = createRateLimiter({ now: () => 0 });
    expect(limiter.check("alice").allowed).toBe(true);
    failTimes(limiter, "alice", 5);
    expect(limiter.check("alice").allowed).toBe(false);
  });

  it("nennt die verbleibende Wartezeit bis zum Fensterende", () => {
    let now = 0;
    const limiter = createRateLimiter({ now: () => now });
    failTimes(limiter, "alice", 5);
    now = 15_000;
    expect(limiter.check("alice")).toEqual({
      allowed: false,
      retryAfterSeconds: 45,
    });
  });

  it("trennt Schlüssel voneinander", () => {
    const limiter = createRateLimiter({ now: () => 0 });
    failTimes(limiter, "alice", 5);
    expect(limiter.check("alice").allowed).toBe(false);
    expect(limiter.check("bob").allowed).toBe(true);
  });

  it("setzt den Zähler nach einem Erfolg zurück", () => {
    const limiter = createRateLimiter({ now: () => 0 });
    failTimes(limiter, "alice", 4);
    limiter.recordSuccess("alice");
    expect(limiter.check("alice").allowed).toBe(true);
    failTimes(limiter, "alice", 4);
    expect(limiter.check("alice").allowed).toBe(true);
    failTimes(limiter, "alice", 1);
    expect(limiter.check("alice").allowed).toBe(false);
  });

  it("gibt den Schlüssel nach Ablauf des Fensters wieder frei", () => {
    let now = 0;
    const limiter = createRateLimiter({ windowMs: 60_000, now: () => now });
    failTimes(limiter, "alice", 5);
    expect(limiter.check("alice").allowed).toBe(false);
    now = 60_001;
    expect(limiter.check("alice").allowed).toBe(true);
  });

  it("respektiert eine konfigurierte Obergrenze", () => {
    const limiter = createRateLimiter({ maxFailures: 2, now: () => 0 });
    failTimes(limiter, "k", 2);
    expect(limiter.check("k").allowed).toBe(false);
  });
});

// TASK-32 (Review N1/N4 zu TASK-28) – Eviction härten.
// Entscheidung des Projekt-Leiters: Verdrängungs-Priorität ist
// abgelaufen -> nicht gesperrt -> ältester gesperrter Eintrag.
// Restrisiko: besteht die Map ausschließlich aus gesperrten Einträgen, wird
// der älteste gesperrte Eintrag verdrängt (dokumentiert in den Grenzfall-Tests).
describe("createRateLimiter – Eviction schützt aktive Sperren (TASK-32)", () => {
  it("lässt eine aktive Sperre überleben, wenn andere Schlüssel Eviction auslösen", () => {
    // maxKeys=3. k1 ist gesperrt und zugleich der älteste Eintrag.
    // k2 ist nicht gesperrt, k3 ist gesperrt.
    const limiter = createRateLimiter({ maxKeys: 3, now: () => 0 });
    failTimes(limiter, "k1", 5);
    failTimes(limiter, "k2", 1);
    failTimes(limiter, "k3", 5);

    // Ein weiterer Schlüssel erzwingt genau eine Verdrängung.
    failTimes(limiter, "k4", 1);

    // Die Sperren von k1 und k3 dürfen nicht durch Eviction aufgehoben werden.
    expect(limiter.check("k1")).toEqual({
      allowed: false,
      retryAfterSeconds: 60,
    });
    expect(limiter.check("k3")).toEqual({
      allowed: false,
      retryAfterSeconds: 60,
    });
    expect(limiter.check("k4").allowed).toBe(true);
  });

  it("verdrängt einen nicht gesperrten älteren Schlüssel vor gesperrten", () => {
    // k1 (gesperrt, ältester), k2 (nicht gesperrt), k3 (gesperrt).
    // Erwartet: k2 wird verdrängt – nicht k1 oder k3.
    const limiter = createRateLimiter({ maxKeys: 3, now: () => 0 });
    failTimes(limiter, "k1", 5);
    failTimes(limiter, "k2", 1);
    failTimes(limiter, "k3", 5);

    failTimes(limiter, "k4", 1);

    // k2 ist danach nicht mehr beobachtbar gesperrt – entscheidend ist, dass
    // beide Sperren erhalten bleiben (wäre k3 statt k2 verdrängt, wäre k3 frei).
    expect(limiter.check("k1").allowed).toBe(false);
    expect(limiter.check("k3").allowed).toBe(false);
  });

  it("entfernt abgelaufene Fenster beim Einfügen, statt gültige zu verdrängen (Fake-Clock)", () => {
    // Diskriminierung (Review-Auflage A1): k1 ist gesperrt, k2 nur einmal
    // fehlgeschlagen. Bei t=1001 ist k1 abgelaufen, k2 noch gültig.
    //   mit Expiry-Zweig: k1 wird entfernt, k2 bleibt mit Zähler 1 stehen.
    //   ohne Expiry-Zweig: die Priorität "nicht gesperrt zuerst" verdrängt k2
    //                       (k1 ist gesperrt und bliebe), k2 beginnt danach
    //                       wieder bei 0.
    // Der Zählerstand von k2 nach dem Einfügen ist damit beobachtbar.
    let now = 0;
    const limiter = createRateLimiter({
      maxKeys: 2,
      windowMs: 1_000,
      now: () => now,
    });
    failTimes(limiter, "k1", 5); // t=0, gesperrt, läuft bei 1000 ab
    now = 500;
    failTimes(limiter, "k2", 1); // gültig bis 1500

    now = 1_001;
    failTimes(limiter, "k3", 1); // löst evictIfNeeded aus

    // Vier weitere Fehlversuche: hat k2 überlebt, steht es bei 5 → gesperrt.
    // Wurde k2 verdrängt, steht es bei 4 → noch erlaubt.
    failTimes(limiter, "k2", 4);
    expect(limiter.check("k2").allowed).toBe(false);
  });

  it("Grenzfall maxKeys=1: die einzige Sperre wird verdrängt (dokumentiertes Restrisiko)", () => {
    const limiter = createRateLimiter({ maxKeys: 1, now: () => 0 });
    failTimes(limiter, "gesperrt", 5);
    failTimes(limiter, "neu", 1);

    // Kein Ausweichkandidat vorhanden: der älteste gesperrte Eintrag fällt.
    expect(limiter.check("gesperrt").allowed).toBe(true);
    expect(limiter.check("neu").allowed).toBe(true);
  });

  it("Grenzfall alle Schlüssel gesperrt: der älteste gesperrte Eintrag wird verdrängt", () => {
    const limiter = createRateLimiter({ maxKeys: 2, now: () => 0 });
    failTimes(limiter, "k1", 5);
    failTimes(limiter, "k2", 5);
    failTimes(limiter, "k3", 1);

    // k1 (ältester gesperrter) wird verdrängt, k2 bleibt gesperrt.
    expect(limiter.check("k1").allowed).toBe(true);
    expect(limiter.check("k2").allowed).toBe(false);
    expect(limiter.check("k3").allowed).toBe(true);
  });
});
