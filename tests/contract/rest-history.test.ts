// TASK-65.1.2: REST-Vertrag GET /api/history (docs/specs/rest.yaml, FR-12..FR-14).
// RED: src/frontend/src/app.ts und src/frontend/src/result-store.ts fehlen.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FrontendDeps, ResultPayload } from "../helpers/contracts.js";
import { RESULT_40, RESULT_41 } from "../helpers/fixtures.js";
import {
  backendFake,
  createResultStore,
  historyFake,
  startFrontend,
  type HistoryFake,
  type RunningFrontend,
} from "../helpers/harness.js";

describe("GET /api/history (rest.yaml)", function () {
  let dbRead: HistoryFake;
  let frontend: RunningFrontend;

  async function start(
    entries: ResultPayload[],
    impl?: FrontendDeps["readHistory"]
  ): Promise<void> {
    dbRead = historyFake(entries, impl);
    frontend = await startFrontend({
      calculate: backendFake().calculate,
      readHistory: dbRead.readHistory,
      resultStore: await createResultStore(),
      authMode: "off",
    });
  }

  beforeEach(async () => {
    await start([RESULT_41, RESULT_40]);
  });

  afterEach(async () => {
    if (frontend) {
      await frontend.close();
    }
  });

  it("200: genau { entries }, Reihenfolge wie aus der DB (newest first)", async () => {
    const res = await fetch(`${frontend.baseUrl}/api/history`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/application\/json/);
    expect(await res.json()).toEqual({ entries: [RESULT_41, RESULT_40] });
  });

  it("200: ohne beforeSeq wird die DB ohne Sequenzfilter gelesen", async () => {
    await fetch(`${frontend.baseUrl}/api/history`);
    expect(dbRead.calls).toEqual([undefined]);
  });

  it("200: beforeSeq geht als exklusive Obergrenze an den DB-Read", async () => {
    const res = await fetch(`${frontend.baseUrl}/api/history?beforeSeq=42`);
    expect(res.status).toBe(200);
    expect(dbRead.calls).toEqual([42]);
    expect(await res.json()).toEqual({ entries: [RESULT_41, RESULT_40] });
  });

  it("200: leere Historie liefert { entries: [] }", async () => {
    await frontend.close();
    await start([]);
    const res = await fetch(`${frontend.baseUrl}/api/history`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ entries: [] });
  });

  it("200: maximal 10 Eintraege", async () => {
    await frontend.close();
    const ten: ResultPayload[] = Array.from({ length: 10 }, (_, i) => ({
      ...RESULT_41,
      seq: 50 - i,
    }));
    await start(ten);
    const res = await fetch(`${frontend.baseUrl}/api/history`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { entries: ResultPayload[] };
    expect(body.entries).toHaveLength(10);
    expect(body.entries).toEqual(ten);
  });

  // D1-Lesart (TASK-65.3.1, bindend fuer TASK-65.3.2): rest.yaml:306 verlangt
  // "an integer >= 0"; die Beispielantwort rest.yaml:313 nennt dafuer reason
  // "not_integer". Nicht-ganze UND negative Werte (z. B. -1) sind damit
  // "not an integer >= 0" und werden mit INVALID_QUERY/not_integer abgelehnt
  // (kein out_of_range). Dieser Pin besteht bereits seit TASK-65.1.2.
  const invalidQuery = ["-1", "abc", "1.5"];

  it.each(invalidQuery)("400 INVALID_QUERY: beforeSeq=%s", async (value) => {
    const res = await fetch(
      `${frontend.baseUrl}/api/history?beforeSeq=${value}`
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: {
        code: "INVALID_QUERY",
        field: "beforeSeq",
        reason: "not_integer",
      },
    });
    expect(dbRead.calls).toHaveLength(0);
  });

  it("503 HISTORY_UNAVAILABLE: DB-Ausfall, keine erfundenen Eintraege", async () => {
    await frontend.close();
    await start([], async () => {
      throw new Error("db down");
    });
    const res = await fetch(`${frontend.baseUrl}/api/history`);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      error: { code: "HISTORY_UNAVAILABLE" },
    });
  });
});
