// gRPC-Zeitgrenze des Frontends (rest.yaml I-2: 5000 ms).
//
// Der Dateiname ist ein Rest aus der SOAP-Zeit; geprüft wird seit TASK-46 der
// Helfer withTimeout aus grpc-calculator.ts, den app.ts um jeden
// Backend-Aufruf legt. Die Umbenennung nach grpc-timeout.test.ts steht noch
// aus (Host verweigert dem Prover rm/mv).
//
// withTimeout muss nach Ablauf der konfigurierten Zeit ablehnen (nicht
// sofort), bei rechtzeitiger Erfüllung den Timer löschen, frühe Ablehnungen
// unverändert weiterreichen und späte Settle-Vorgänge der inneren Promise
// als No-op behandeln (keine unhandled rejection). Fake Timers stellen die
// Uhr kontrolliert; es wird keine echte Sekunde gewartet.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GRPC_TIMEOUT_MS,
  withTimeout,
} from "../../../src/frontend/src/grpc-calculator.js";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("GRPC_TIMEOUT_MS (rest.yaml I-2)", () => {
  it("beträgt 5000 ms", () => {
    expect(GRPC_TIMEOUT_MS).toBe(5000);
  });
});

describe("withTimeout — Zeitüberschreitung", () => {
  it("lehnt erst nach Ablauf von timeoutMs ab, nicht sofort", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const neverSettles = new Promise<void>(() => {});
    const wrapped = withTimeout(neverSettles, GRPC_TIMEOUT_MS);
    let outcome: "pending" | "resolved" | "rejected" = "pending";
    let reason: unknown;
    wrapped.then(
      () => {
        outcome = "resolved";
      },
      (error: unknown) => {
        outcome = "rejected";
        reason = error;
      }
    );
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(GRPC_TIMEOUT_MS - 1);
    expect(outcome).toBe("pending");
    await vi.advanceTimersByTimeAsync(1);
    expect(outcome).toBe("rejected");
    expect(reason).toBeInstanceOf(Error);
    expect((reason as Error).message).toMatch(
      /Zeitüberschreitung nach 5000 ms/
    );
    expect(vi.getTimerCount()).toBe(0);
  });

  it("löst bei rechtzeitiger Erfüllung auf und löscht den Timeout-Timer", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const inner = new Promise<number>((resolve) => {
      setTimeout(() => resolve(7), GRPC_TIMEOUT_MS - 1);
    });
    const wrapped = withTimeout(inner, GRPC_TIMEOUT_MS);
    // Beide Timer stehen: der innere (4999 ms) und der Timeout (5000 ms).
    expect(vi.getTimerCount()).toBe(2);
    let value: number | undefined;
    wrapped.then((v) => {
      value = v;
    });
    await vi.advanceTimersByTimeAsync(GRPC_TIMEOUT_MS - 1);
    expect(value).toBe(7);
    // Der Timeout-Timer wurde gelöscht, nicht nur vom Erfolg überholt.
    expect(vi.getTimerCount()).toBe(0);
  });

  it("reicht eine Ablehnung vor dem Timeout unverändert weiter", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const failure = new Error("gRPC-Status INTERNAL");
    const inner = new Promise<void>((_resolve, reject) => {
      setTimeout(() => reject(failure), 100);
    });
    const wrapped = withTimeout(inner, GRPC_TIMEOUT_MS);
    let rejected = false;
    let reason: unknown;
    wrapped.then(undefined, (error: unknown) => {
      rejected = true;
      reason = error;
    });
    await vi.advanceTimersByTimeAsync(100);
    expect(rejected).toBe(true);
    // Identität, nicht nur Text: die innere Ablehnung wird nicht verpackt.
    expect(reason).toBe(failure);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("erzeugt keine unhandled rejection, wenn die innere Promise nach dem Timeout ablehnt", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let rejectInner!: (error: Error) => void;
    const inner = new Promise<void>((_resolve, reject) => {
      rejectInner = reject;
    });
    const wrapped = withTimeout(inner, GRPC_TIMEOUT_MS);
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    try {
      let reason: unknown;
      wrapped.then(undefined, (error: unknown) => {
        reason = error;
      });
      await vi.advanceTimersByTimeAsync(GRPC_TIMEOUT_MS);
      expect((reason as Error).message).toMatch(
        /Zeitüberschreitung nach 5000 ms/
      );
      rejectInner(new Error("späte Ablehnung"));
      // Echte Event-Loop-Runden: Node meldet unhandled rejections erst
      // nach dem Mikrotask-Checkpoint, nicht im selben Tick.
      await vi.advanceTimersByTimeAsync(0);
      await new Promise<void>((resolve) => process.nextTick(resolve));
      await new Promise<void>((resolve) => process.nextTick(resolve));
      expect(unhandled).not.toHaveBeenCalled();
      // Das Ergebnis bleibt die Timeout-Ablehnung (spätes Settle ist No-op).
      expect((reason as Error).message).toMatch(
        /Zeitüberschreitung nach 5000 ms/
      );
    } finally {
      process.removeListener("unhandledRejection", unhandled);
    }
  });

  it("bleibt nach dem Timeout abgelehnt, wenn die innere Promise später auflöst (No-op)", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let resolveInner!: (value: number) => void;
    const inner = new Promise<number>((resolve) => {
      resolveInner = resolve;
    });
    const wrapped = withTimeout(inner, GRPC_TIMEOUT_MS);
    let outcome: "pending" | "resolved" | "rejected" = "pending";
    let value: number | undefined;
    wrapped.then(
      (v) => {
        outcome = "resolved";
        value = v;
      },
      () => {
        outcome = "rejected";
      }
    );
    await vi.advanceTimersByTimeAsync(GRPC_TIMEOUT_MS);
    expect(outcome).toBe("rejected");
    resolveInner(7);
    await vi.advanceTimersByTimeAsync(0);
    expect(outcome).toBe("rejected");
    expect(value).toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });
});
