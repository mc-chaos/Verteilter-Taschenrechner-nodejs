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
