// TASK-65.1.2: REST-Vertrag POST /api/calculation (docs/specs/rest.yaml).
// RED: src/frontend/src/app.ts und src/frontend/src/result-store.ts
// existieren noch nicht (TASK-65.3.2 implementiert sie).
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FrontendDeps, ResultStore } from "../helpers/contracts.js";
import {
  CALC_INPUT,
  REQUEST_ID,
  RESULT_41,
  RESULT_42,
} from "../helpers/fixtures.js";
import {
  backendFake,
  createResultStore,
  historyFake,
  postJson,
  startFrontend,
  type BackendFake,
  type RunningFrontend,
} from "../helpers/harness.js";

describe("POST /api/calculation (rest.yaml)", () => {
  let store: ResultStore;
  let backend: BackendFake;
  let frontend: RunningFrontend;

  async function start(impl?: FrontendDeps["calculate"]): Promise<void> {
    store = await createResultStore();
    backend = backendFake(impl);
    frontend = await startFrontend({
      calculate: backend.calculate,
      readHistory: historyFake([]).readHistory,
      resultStore: store,
      authMode: "off",
    });
  }

  beforeEach(async () => {
    await start();
  });

  afterEach(async () => {
    if (frontend) {
      await frontend.close();
    }
  });

  it("202: genau status/requestId/baselineSeq, niemals ein Ergebnis", async () => {
    const res = await postJson(
      frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(CALC_INPUT)
    );
    expect(res.status).toBe(202);
    expect(res.headers.get("content-type")).toMatch(/application\/json/);
    const body: unknown = await res.json();
    expect(body).toEqual({
      status: "accepted",
      requestId: REQUEST_ID,
      baselineSeq: 0,
    });
  });

  it("202: baselineSeq ist die seq des zuletzt gehaltenen Ergebnisses", async () => {
    store.accept(JSON.stringify(RESULT_41));
    const res = await postJson(
      frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(CALC_INPUT)
    );
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({
      status: "accepted",
      requestId: REQUEST_ID,
      baselineSeq: 41,
    });
  });

  it("202: baselineSeq wird VOR dem gRPC-Dispatch erfasst (Devil D-01 A)", async () => {
    await frontend.close();
    let seqAtDispatch = -1;
    await start(async (req) => {
      seqAtDispatch = store.lastSeq();
      // Waehrend des Dispatchs trifft das eigene Ergebnis ein: es darf
      // nicht zur Baseline der laufenden Submission werden.
      store.accept(JSON.stringify(RESULT_42));
      expect(req.requestId).toBe(REQUEST_ID);
      return { status: "accepted" };
    });
    store.accept(JSON.stringify(RESULT_41));
    const res = await postJson(
      frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(CALC_INPUT)
    );
    expect(res.status).toBe(202);
    expect(seqAtDispatch).toBe(41);
    expect(await res.json()).toEqual({
      status: "accepted",
      requestId: REQUEST_ID,
      baselineSeq: 41,
    });
  });

  const notUuidCases: [string, unknown][] = [
    ["requestId fehlt", { operandA: 3, operandB: 4, operator: "+" }],
    ["requestId keine UUID", { ...CALC_INPUT, requestId: "not-a-uuid" }],
    [
      "requestId UUID v1 statt v4",
      { ...CALC_INPUT, requestId: "3f2b8c1e-9d4a-1f6b-8c2e-1a5d7e9f0b3c" },
    ],
    [
      "requestId Grossbuchstaben",
      { ...CALC_INPUT, requestId: REQUEST_ID.toUpperCase() },
    ],
  ];

  it.each(notUuidCases)("400 not_uuid: %s", async (_name, input) => {
    const res = await postJson(
      frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(input)
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: {
        code: "VALIDATION_FAILED",
        field: "requestId",
        reason: "not_uuid",
      },
    });
    expect(backend.calls).toHaveLength(0);
  });

  const outOfRangeCases: [string, Record<string, unknown>, string][] = [
    ["operandA 0", { ...CALC_INPUT, operandA: 0 }, "operandA"],
    ["operandA 10000", { ...CALC_INPUT, operandA: 10000 }, "operandA"],
    ["operandB 0", { ...CALC_INPUT, operandB: 0 }, "operandB"],
    ["operandB 10000", { ...CALC_INPUT, operandB: 10000 }, "operandB"],
  ];

  it.each(outOfRangeCases)(
    "400 out_of_range: %s",
    async (_name, input, field) => {
      const res = await postJson(
        frontend.baseUrl,
        "/api/calculation",
        JSON.stringify(input)
      );
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({
        error: { code: "VALIDATION_FAILED", field, reason: "out_of_range" },
      });
      expect(backend.calls).toHaveLength(0);
    }
  );

  const notIntegerCases: [string, Record<string, unknown>, string][] = [
    ["operandA String", { ...CALC_INPUT, operandA: "3" }, "operandA"],
    ["operandA Dezimalzahl", { ...CALC_INPUT, operandA: 3.5 }, "operandA"],
    ["operandB String", { ...CALC_INPUT, operandB: "4" }, "operandB"],
  ];

  it.each(notIntegerCases)(
    "400 not_integer: %s",
    async (_name, input, field) => {
      const res = await postJson(
        frontend.baseUrl,
        "/api/calculation",
        JSON.stringify(input)
      );
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({
        error: { code: "VALIDATION_FAILED", field, reason: "not_integer" },
      });
      expect(backend.calls).toHaveLength(0);
    }
  );

  const missingCases: [string, Record<string, unknown>, string][] = [
    [
      "operandA fehlt",
      { requestId: REQUEST_ID, operandB: 4, operator: "+" },
      "operandA",
    ],
    [
      "operandB fehlt",
      { requestId: REQUEST_ID, operandA: 3, operator: "+" },
      "operandB",
    ],
    [
      "operator fehlt",
      { requestId: REQUEST_ID, operandA: 3, operandB: 4 },
      "operator",
    ],
  ];

  it.each(missingCases)("400 missing: %s", async (_name, input, field) => {
    const res = await postJson(
      frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(input)
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: { code: "VALIDATION_FAILED", field, reason: "missing" },
    });
    expect(backend.calls).toHaveLength(0);
  });

  it("400 unknown_operator: % ist keine Grundrechenart", async () => {
    const res = await postJson(
      frontend.baseUrl,
      "/api/calculation",
      JSON.stringify({ ...CALC_INPUT, operator: "%" })
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: {
        code: "VALIDATION_FAILED",
        field: "operator",
        reason: "unknown_operator",
      },
    });
    expect(backend.calls).toHaveLength(0);
  });

  it("400 unexpected_property: zusaetzliche Eigenschaft", async () => {
    const res = await postJson(
      frontend.baseUrl,
      "/api/calculation",
      JSON.stringify({ ...CALC_INPUT, extra: 1 })
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: expect.objectContaining({
        code: "VALIDATION_FAILED",
        reason: "unexpected_property",
      }) as unknown,
    });
    expect(backend.calls).toHaveLength(0);
  });

  it("400 malformed_json: unparsbarer Body", async () => {
    const res = await postJson(frontend.baseUrl, "/api/calculation", "{");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: expect.objectContaining({
        code: "VALIDATION_FAILED",
        reason: "malformed_json",
      }) as unknown,
    });
    expect(backend.calls).toHaveLength(0);
  });

  it("502 BACKEND_UNAVAILABLE: gRPC-Aufruf scheitert", async () => {
    await frontend.close();
    await start(async () => {
      throw new Error("backend down");
    });
    const res = await postJson(
      frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(CALC_INPUT)
    );
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({
      error: { code: "BACKEND_UNAVAILABLE" },
    });
    expect(backend.calls).toHaveLength(1);
  });
});
