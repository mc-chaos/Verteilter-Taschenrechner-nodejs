// TASK-5 — Rote Tests für POST /api/calculation (rest.yaml, I-1).
// Vertrag: 202 { status: "accepted", requestId, baselineSeq } ohne Ergebnis;
// Validierung VOR dem gRPC-Kontakt (400, Fehlerformat exakt); gRPC-Fehler,
// Timeout oder Transportfehler ergeben 502 { error: { code: "BACKEND_UNAVAILABLE" } }.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../../src/frontend/src/app.js";
import { createResultStore } from "../../../src/frontend/src/result-store.js";
import type { ResultStore } from "../../../src/frontend/src/result-store.js";
import { GRPC_TIMEOUT_MS } from "../../../src/frontend/src/grpc-calculator.js";
import type { Calculator } from "../../../src/frontend/src/grpc-calculator.js";
import type { HistoryRepository } from "../../../src/frontend/src/history-repository.js";
import {
  fakeHistory,
  makeResult,
  OTHER_REQUEST_ID,
  postJson,
  REQUEST_ID,
  startServer,
  validRequest,
  type TestServer,
} from "./helpers.js";

const servers: TestServer[] = [];

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()));
  vi.restoreAllMocks();
});

async function boot(
  overrides: {
    calculator?: Calculator;
    store?: ResultStore;
    history?: HistoryRepository;
  } = {}
) {
  const store = overrides.store ?? createResultStore();
  const calculator: Calculator = overrides.calculator ?? {
    calculate: vi.fn(async () => {}),
  };
  const history = overrides.history ?? fakeHistory([]);
  const server = await startServer(createApp({ calculator, history, store }));
  servers.push(server);
  return { server, store, calculator, history };
}

function without(
  body: Record<string, unknown>,
  key: string
): Record<string, unknown> {
  const copy = { ...body };
  delete copy[key];
  return copy;
}

describe("POST /api/calculation — Annahme (202)", () => {
  it("liefert 202 mit status accepted, requestId-Echo und baselineSeq 0 bei leerem Speicher", async () => {
    const { server, calculator } = await boot();
    const res = await postJson(server.baseUrl, validRequest());
    expect(res.status).toBe(202);
    expect(res.headers.get("content-type")).toMatch(/application\/json/);
    const body = await res.json();
    expect(body).toEqual({
      status: "accepted",
      requestId: REQUEST_ID,
      baselineSeq: 0,
    });
    // Die Annahme trägt niemals das Ergebnis (rest.yaml, REQUIREMENTS §2.3 R3).
    expect(body).not.toHaveProperty("result");
    // Der Request wird unverändert per gRPC weitergereicht (I-2).
    expect(calculator.calculate).toHaveBeenCalledTimes(1);
    expect(calculator.calculate).toHaveBeenCalledWith({
      requestId: REQUEST_ID,
      operandA: 3,
      operandB: 4,
      operator: "+",
    });
  });

  it("nennt als baselineSeq die seq des zuletzt gehaltenen Ergebnisses", async () => {
    const store = createResultStore();
    store.update(makeResult(41));
    const { server } = await boot({ store });
    const res = await postJson(server.baseUrl, validRequest());
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({
      status: "accepted",
      requestId: REQUEST_ID,
      baselineSeq: 41,
    });
  });

  it("erfasst baselineSeq VOR dem gRPC-Aufruf (später eintreffendes MQTT-Ergebnis verändert sie nicht)", async () => {
    const store = createResultStore();
    store.update(makeResult(41));
    // Der gRPC-Double simuliert ein Ergebnis, das während des gRPC-Aufrufs
    // eintrifft: die Baseline muss trotzdem 41 bleiben (Devil D-01 Fall A).
    const calculator: Calculator = {
      calculate: vi.fn(async () => {
        store.update(makeResult(99, { requestId: OTHER_REQUEST_ID }));
      }),
    };
    const { server } = await boot({ store, calculator });
    const res = await postJson(server.baseUrl, validRequest());
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({
      status: "accepted",
      requestId: REQUEST_ID,
      baselineSeq: 41,
    });
    expect(store.getLastSeq()).toBe(99);
  });

  it("nimmt alle vier Operatoren an", async () => {
    const { server } = await boot();
    for (const operator of ["+", "-", "*", "/"]) {
      const res = await postJson(server.baseUrl, validRequest({ operator }));
      expect(res.status).toBe(202);
      expect((await res.json()).status).toBe("accepted");
    }
  });

  it("akzeptiert die Grenzwerte 1 und 9999", async () => {
    const { server } = await boot();
    const res = await postJson(
      server.baseUrl,
      validRequest({ operandA: 1, operandB: 9999 })
    );
    expect(res.status).toBe(202);
  });
});

describe("POST /api/calculation — Validierung vor Backend-Kontakt (400)", () => {
  const cases = [
    {
      name: "operandA 0",
      body: validRequest({ operandA: 0 }),
      field: "operandA",
      reason: "out_of_range",
    },
    {
      name: "operandB 0",
      body: validRequest({ operandB: 0 }),
      field: "operandB",
      reason: "out_of_range",
    },
    {
      name: "operandA 10000",
      body: validRequest({ operandA: 10000 }),
      field: "operandA",
      reason: "out_of_range",
    },
    {
      name: "operandB 10000",
      body: validRequest({ operandB: 10000 }),
      field: "operandB",
      reason: "out_of_range",
    },
    {
      name: "operandA negativ",
      body: validRequest({ operandA: -1 }),
      field: "operandA",
      reason: "out_of_range",
    },
    {
      name: "operandA nichtnumerisch",
      body: validRequest({ operandA: "abc" }),
      field: "operandA",
      reason: "not_integer",
    },
    {
      name: "operandB Dezimalzahl",
      body: validRequest({ operandB: 2.5 }),
      field: "operandB",
      reason: "not_integer",
    },
    {
      name: "operandA numerischer String statt Zahl",
      body: validRequest({ operandA: "3" }),
      field: "operandA",
      reason: "not_integer",
    },
    {
      name: "operandA leer",
      body: validRequest({ operandA: "" }),
      field: "operandA",
      reason: "missing",
    },
    {
      name: "operandB leer",
      body: validRequest({ operandB: "" }),
      field: "operandB",
      reason: "missing",
    },
    {
      name: "operandA fehlt",
      body: without(validRequest(), "operandA"),
      field: "operandA",
      reason: "missing",
    },
    {
      name: "operandB fehlt",
      body: without(validRequest(), "operandB"),
      field: "operandB",
      reason: "missing",
    },
    {
      name: "operator fehlt",
      body: without(validRequest(), "operator"),
      field: "operator",
      reason: "missing",
    },
    {
      name: "operator leer",
      body: validRequest({ operator: "" }),
      field: "operator",
      reason: "missing",
    },
    {
      name: "operator unbekannt",
      body: validRequest({ operator: "%" }),
      field: "operator",
      reason: "unknown_operator",
    },
    {
      name: "requestId fehlt",
      body: without(validRequest(), "requestId"),
      field: "requestId",
      reason: "not_uuid",
    },
    {
      name: "requestId keine UUID",
      body: validRequest({ requestId: "not-a-uuid" }),
      field: "requestId",
      reason: "not_uuid",
    },
    {
      name: "requestId in Großbuchstaben",
      body: validRequest({ requestId: REQUEST_ID.toUpperCase() }),
      field: "requestId",
      reason: "not_uuid",
    },
    {
      name: "requestId ist keine UUID v4",
      body: validRequest({ requestId: "3f2b8c1e-9d4a-1f6b-8c2e-1a5d7e9f0b3c" }),
      field: "requestId",
      reason: "not_uuid",
    },
    {
      name: "unerwartete zusätzliche Eigenschaft",
      body: validRequest({ unexpected: "x" }),
      field: "body",
      reason: "unexpected_property",
    },
  ];

  it.each(cases)(
    "$name: 400 mit exaktem Fehlerformat, kein gRPC-Kontakt",
    async ({ body, field, reason }) => {
      const { server, calculator } = await boot();
      const res = await postJson(server.baseUrl, body);
      expect(res.status).toBe(400);
      expect(res.headers.get("content-type")).toMatch(/application\/json/);
      expect(await res.json()).toEqual({
        error: { code: "VALIDATION_FAILED", field, reason },
      });
      // Ein abgelehnter Request erreicht das Backend nie (FR-03).
      expect(calculator.calculate).not.toHaveBeenCalled();
    }
  );

  it("liefert bei unparsbarem JSON 400 mit malformed_json, ohne gRPC-Kontakt", async () => {
    const { server, calculator } = await boot();
    const res = await fetch(`${server.baseUrl}/api/calculation`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: '{"operandA":',
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: {
        code: "VALIDATION_FAILED",
        field: "body",
        reason: "malformed_json",
      },
    });
    expect(calculator.calculate).not.toHaveBeenCalled();
  });
});

describe("POST /api/calculation — Backend-Fehler (502)", () => {
  it("bildet einen gRPC-Fault auf 502 BACKEND_UNAVAILABLE ab", async () => {
    const calculator: Calculator = {
      calculate: vi
        .fn()
        .mockRejectedValue(new Error("gRPC: Server nicht erreichbar")),
    };
    const { server } = await boot({ calculator });
    const res = await postJson(server.baseUrl, validRequest());
    expect(res.status).toBe(502);
    expect(res.headers.get("content-type")).toMatch(/application\/json/);
    expect(await res.json()).toEqual({
      error: { code: "BACKEND_UNAVAILABLE" },
    });
  });

  it("bildet einen Transportfehler/Timeout auf 502 BACKEND_UNAVAILABLE ab", async () => {
    const calculator: Calculator = {
      calculate: vi.fn().mockRejectedValue(new Error("connect ECONNREFUSED")),
    };
    const { server } = await boot({ calculator });
    const res = await postJson(server.baseUrl, validRequest());
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({
      error: { code: "BACKEND_UNAVAILABLE" },
    });
  });

  it("bildet einen hängenden gRPC-Aufruf nach 5000 ms Zeitüberschreitung auf 502 BACKEND_UNAVAILABLE ab", async () => {
    // Nur setTimeout/clearTimeout werden gefälscht: HTTP und fetch laufen
    // über echte I/O-Ereignisse, der 5000-ms-Timer wird kontrolliert gestellt.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const calculator: Calculator = {
        calculate: vi.fn(() => new Promise<void>(() => {})),
      };
      const { server } = await boot({ calculator });
      let settled = false;
      const resPromise = postJson(server.baseUrl, validRequest()).then(
        (res) => {
          settled = true;
          return res;
        }
      );
      // Warten, bis die Anfrage die App erreicht hat (echtes setImmediate).
      for (
        let i = 0;
        i < 1000 && calculator.calculate.mock.calls.length === 0;
        i++
      ) {
        await new Promise<void>((resolve) => setImmediate(resolve));
      }
      expect(calculator.calculate).toHaveBeenCalledTimes(1);
      // Vor Ablauf der 5000 ms darf keine Antwort kommen (rest.yaml I-2).
      await vi.advanceTimersByTimeAsync(GRPC_TIMEOUT_MS - 1);
      expect(settled).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      const res = await resPromise;
      expect(res.status).toBe(502);
      expect(res.headers.get("content-type")).toMatch(/application\/json/);
      expect(await res.json()).toEqual({
        error: { code: "BACKEND_UNAVAILABLE" },
      });
    } finally {
      vi.useRealTimers();
    }
  });
});
