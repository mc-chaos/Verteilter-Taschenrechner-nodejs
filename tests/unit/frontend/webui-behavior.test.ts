// TASK-9 — Rote Verhaltenstests für die WebUI (Weg B, AC #1, #2, #3).
// app.js wird über das Harness in node:vm ausgeführt: DOM-Double mit den
// sieben ADR-007-Elementen, steuerbares fetch-Double und eine manuelle Uhr.
// Geprüft wird ausgeführtes Verhalten gegen rest.yaml Zeilen 32–73:
// 500-ms-Raster, Annahme nur mit eigener 202 + exakter requestId +
// seq groesser baselineSeq, absolute Frist t0 + 10 s ab POST-Dispatch,
// byte-genauer Timeout-Text, Verlaufs-Aktualisierung mit beforeSeq.
// Kein Textabgleich auf dem Quelltext: die Timer werden wirklich vorgerückt.
import { describe, expect, it } from "vitest";
import type { CalculationResult } from "../../../src/frontend/src/result-store.js";
import { makeResult, OTHER_REQUEST_ID } from "./helpers.js";
import {
  deferred,
  loadWebUi,
  TEXT_GENERIC_INVALID,
  TEXT_MISSING_A,
  TEXT_MISSING_B,
  TEXT_NOT_INTEGER_A,
  TEXT_OPERATOR_MISSING,
  TEXT_OPERATOR_UNKNOWN,
  TEXT_OUT_OF_RANGE_A,
  TEXT_TIMEOUT,
  TEXT_WAITING,
  type Reply,
  type RouteHandler,
  type WebUiHarness,
} from "./webui-harness.js";

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// Zwei deterministische Verlauf-Einträge aus dem rest.yaml-Beispiel
// (twoEntries): seq 41 = 7 / 2 = 3, seq 40 = 3 - 7 = -4.
const HISTORY_ENTRIES = [
  makeResult(41, {
    requestId: OTHER_REQUEST_ID,
    operandA: 7,
    operandB: 2,
    operator: "/",
    result: 3,
    timestamp: "2026-11-30T19:39:10.001Z",
  }),
  makeResult(40, {
    requestId: OTHER_REQUEST_ID,
    operandA: 3,
    operandB: 7,
    operator: "-",
    result: -4,
    timestamp: "2026-11-30T19:38:55.500Z",
  }),
];

function fill(h: WebUiHarness, a = "3", b = "4", op = "+"): void {
  h.dom.elements["operand-a"].value = a;
  h.dom.elements["operand-b"].value = b;
  h.dom.elements.operator.value = op;
}

function postedRequestId(h: WebUiHarness): string {
  const post = h.fd.callsTo("/api/calculation", "POST")[0];
  expect(post).toBeDefined();
  return String(post.body?.requestId);
}

// Ergebnis-Payload, dessen requestId dynamisch aus dem tatsächlich
// gesendeten POST stammt — die Tests bestehen nicht auf einer bestimmten
// UUID, sondern auf exakter Korrelation mit der eigenen Einsendung.
function matchingResult(
  h: WebUiHarness,
  seq: number,
  overrides: Partial<CalculationResult> = {}
): Reply {
  return {
    status: 200,
    body: makeResult(seq, {
      requestId: postedRequestId(h),
      ...overrides,
    }),
  };
}

async function submitValid(h: WebUiHarness): Promise<void> {
  fill(h);
  await h.dom.clickSubmit();
}

describe("Polling-Raster und Wartezustand (AC #1, rest.yaml 39–49)", () => {
  it("sendet einen POST mit frischer UUID v4 und zeigt exakt den Wartetext", async () => {
    const h = await loadWebUi();
    await submitValid(h);
    const posts = h.fd.callsTo("/api/calculation", "POST");
    expect(posts).toHaveLength(1);
    expect(posts[0].body?.requestId).toMatch(UUID_V4);
    expect(posts[0].body?.operandA).toBe(3);
    expect(posts[0].body?.operandB).toBe(4);
    expect(posts[0].body?.operator).toBe("+");
    expect(h.resultText().trim()).toBe(TEXT_WAITING);
    expect(h.dom.elements.submit.disabled).toBe(true);
  });

  it("fragt /api/result alle 500 ms ab — durch Vorrücken der Timer geprüft", async () => {
    const h = await loadWebUi();
    await submitValid(h);
    expect(h.fd.callsTo("/api/result")).toHaveLength(0);
    await h.advance(2000);
    const times = h.fd.callsTo("/api/result").map((call) => call.time);
    expect(times.length).toBeGreaterThanOrEqual(4);
    expect(times[0]).toBeLessThanOrEqual(500);
    const gaps = times.slice(1).map((time, i) => time - times[i]);
    for (const gap of gaps) {
      expect(gap).toBe(500);
    }
  });
});

describe("Annahmebedingung (AC #1, rest.yaml 49–60)", () => {
  it("zeigt ein passendes Ergebnis und stoppt das Polling", async () => {
    let harness: WebUiHarness | null = null;
    let resultCalls = 0;
    const resultRoute: RouteHandler = () => {
      resultCalls += 1;
      if (resultCalls === 1 || harness === null) {
        return { status: 204 };
      }
      return matchingResult(harness, 42);
    };
    const historyRoute: RouteHandler = () => ({
      status: 200,
      body: { entries: HISTORY_ENTRIES },
    });
    const h = await loadWebUi({ result: resultRoute, history: historyRoute });
    harness = h;
    await submitValid(h);
    await h.advance(1000);
    expect(h.resultText()).toContain("7");
    expect(h.resultText()).not.toContain(TEXT_WAITING);
    const countAfterResult = h.fd.callsTo("/api/result").length;
    await h.advance(2000);
    expect(h.fd.callsTo("/api/result")).toHaveLength(countAfterResult);
  });

  it("aktualisiert den Verlauf nach dem Ergebnis mit beforeSeq = seq", async () => {
    let harness: WebUiHarness | null = null;
    const resultRoute: RouteHandler = () =>
      harness === null ? { status: 204 } : matchingResult(harness, 42);
    const h = await loadWebUi({ result: resultRoute });
    harness = h;
    await submitValid(h);
    await h.advance(1000);
    const refresh = h.fd
      .callsTo("/api/history")
      .filter((call) => call.query.beforeSeq !== undefined);
    expect(refresh.length).toBeGreaterThanOrEqual(1);
    expect(refresh[0].query.beforeSeq).toBe("42");
  });

  it("zeigt auf dem 502-Pfad kein Ergebnis, auch bei gleicher requestId", async () => {
    let harness: WebUiHarness | null = null;
    const postRoute: RouteHandler = () => ({
      status: 502,
      body: { error: { code: "BACKEND_UNAVAILABLE" } },
    });
    // Devil R2-01 Fall C: der Store hält einen Datensatz mit derselben
    // requestId und neuerer seq — ohne eigene 202 darf nichts erscheinen.
    const resultRoute: RouteHandler = () =>
      harness === null
        ? { status: 204 }
        : matchingResult(harness, 99, { result: 4242 });
    const h = await loadWebUi({ post: postRoute, result: resultRoute });
    harness = h;
    await submitValid(h);
    expect(h.resultText().trim()).toBe(TEXT_WAITING);
    for (let step = 0; step < 19; step += 1) {
      await h.advance(500);
      expect(h.anyText()).not.toContain("4242");
    }
    await h.advance(500);
    expect(h.resultText().trim()).toBe(TEXT_TIMEOUT);
  });

  it("zeigt ein Ergebnis mit fremder requestId nie an, auch mit neuerer seq", async () => {
    const resultRoute: RouteHandler = () => ({
      status: 200,
      body: makeResult(99, {
        requestId: OTHER_REQUEST_ID,
        result: 4242,
      }),
    });
    const h = await loadWebUi({ result: resultRoute });
    await submitValid(h);
    for (let step = 0; step < 19; step += 1) {
      await h.advance(500);
      expect(h.anyText()).not.toContain("4242");
    }
    await h.advance(500);
    expect(h.resultText().trim()).toBe(TEXT_TIMEOUT);
  });

  it("zeigt ein Ergebnis mit seq gleich baselineSeq nicht an", async () => {
    let harness: WebUiHarness | null = null;
    const resultRoute: RouteHandler = () =>
      harness === null
        ? { status: 204 }
        : matchingResult(harness, 41, { result: 4242 });
    const h = await loadWebUi({ result: resultRoute, baselineSeq: 41 });
    harness = h;
    await submitValid(h);
    for (let step = 0; step < 19; step += 1) {
      await h.advance(500);
      expect(h.anyText()).not.toContain("4242");
    }
    await h.advance(500);
    expect(h.resultText().trim()).toBe(TEXT_TIMEOUT);
  });

  it("zeigt ein Ergebnis mit seq kleiner baselineSeq nicht an", async () => {
    let harness: WebUiHarness | null = null;
    const resultRoute: RouteHandler = () =>
      harness === null
        ? { status: 204 }
        : matchingResult(harness, 40, { result: 4242 });
    const h = await loadWebUi({ result: resultRoute, baselineSeq: 41 });
    harness = h;
    await submitValid(h);
    for (let step = 0; step < 19; step += 1) {
      await h.advance(500);
      expect(h.anyText()).not.toContain("4242");
    }
    await h.advance(500);
    expect(h.resultText().trim()).toBe(TEXT_TIMEOUT);
  });
});

describe("Absolute Frist und Timeout-Text (AC #2, rest.yaml 61–68)", () => {
  it("zeigt nach 10 s ab POST-Dispatch exakt den Timeout-Text mit U+2014", async () => {
    const h = await loadWebUi();
    await submitValid(h);
    await h.advance(9500);
    expect(h.resultText().trim()).toBe(TEXT_WAITING);
    await h.advance(500);
    expect(h.resultText().trim()).toBe(TEXT_TIMEOUT);
    expect(TEXT_TIMEOUT).toContain("\u2014");
    const polls = h.fd.callsTo("/api/result").length;
    await h.advance(3000);
    expect(h.fd.callsTo("/api/result")).toHaveLength(polls);
    expect(h.resultText().trim()).toBe(TEXT_TIMEOUT);
  });

  it("eine späte 202 verlängert die Frist nicht (t0 = Dispatch, nicht Antwort)", async () => {
    const gate = deferred<Reply>();
    const postRoute: RouteHandler = () => gate.promise;
    const h = await loadWebUi({ post: postRoute });
    await submitValid(h);
    await h.advance(3000);
    const requestId = postedRequestId(h);
    gate.resolve({
      status: 202,
      body: { status: "accepted", requestId, baselineSeq: 41 },
    });
    await h.advance(6500);
    expect(h.clock.now).toBe(9500);
    expect(h.resultText().trim()).toBe(TEXT_WAITING);
    await h.advance(500);
    expect(h.resultText().trim()).toBe(TEXT_TIMEOUT);
    const polls = h.fd.callsTo("/api/result").length;
    await h.advance(3000);
    expect(h.fd.callsTo("/api/result")).toHaveLength(polls);
    expect(h.resultText().trim()).toBe(TEXT_TIMEOUT);
  });

  it("bricht einen bis zur Frist offenen POST ab und geht direkt in den Timeout", async () => {
    const gate = deferred<Reply>();
    const postRoute: RouteHandler = () => gate.promise;
    const h = await loadWebUi({ post: postRoute });
    await submitValid(h);
    await h.advance(10000);
    expect(h.resultText().trim()).toBe(TEXT_TIMEOUT);
    const post = h.fd.callsTo("/api/calculation", "POST")[0];
    expect(post.signal).not.toBeNull();
    expect(post.signal?.aborted).toBe(true);
    // Die späte 202 wird nicht mehr als Annahme übernommen.
    gate.resolve({
      status: 202,
      body: {
        status: "accepted",
        requestId: String(post.body?.requestId),
        baselineSeq: 41,
      },
    });
    await h.advance(2000);
    expect(h.resultText().trim()).toBe(TEXT_TIMEOUT);
    expect(h.fd.callsTo("/api/result")).toHaveLength(0);
  });

  it("verändert den Verlauf beim Timeout nicht", async () => {
    const historyRoute: RouteHandler = () => ({
      status: 200,
      body: { entries: HISTORY_ENTRIES },
    });
    const h = await loadWebUi({ history: historyRoute });
    const listBefore = h.textOf("history-list");
    expect(listBefore).toContain("7 / 2 = 3");
    await submitValid(h);
    await h.advance(10000);
    expect(h.resultText().trim()).toBe(TEXT_TIMEOUT);
    expect(h.textOf("history-list")).toBe(listBefore);
    const withBeforeSeq = h.fd
      .callsTo("/api/history")
      .filter((call) => call.query.beforeSeq !== undefined);
    expect(withBeforeSeq).toHaveLength(0);
  });
});

describe("Clientseitige Validierung (FR-03, ADR-007-Texte)", () => {
  const cases: Array<[string, [string, string, string], string]> = [
    ["leeres Operand-A-Feld", ["", "4", "+"], TEXT_MISSING_A],
    ["nichtnumerisches Operand A", ["abc", "4", "+"], TEXT_NOT_INTEGER_A],
    ["Operand A = 0", ["0", "4", "+"], TEXT_OUT_OF_RANGE_A],
    ["Operand A = 10000", ["10000", "4", "+"], TEXT_OUT_OF_RANGE_A],
    ["leeres Operand-B-Feld", ["3", "", "+"], TEXT_MISSING_B],
    ["fehlender Operator", ["3", "4", ""], TEXT_OPERATOR_MISSING],
    ["unbekannter Operator", ["3", "4", "%"], TEXT_OPERATOR_UNKNOWN],
  ];

  it.each(cases)(
    "%s wird abgewiesen, ohne POST und ohne Polling",
    async (_name, inputs, expected) => {
      const h = await loadWebUi();
      fill(h, inputs[0], inputs[1], inputs[2]);
      await h.dom.clickSubmit();
      expect(h.fd.callsTo("/api/calculation", "POST")).toHaveLength(0);
      await h.advance(1000);
      expect(h.fd.callsTo("/api/result")).toHaveLength(0);
      expect(h.anyText().includes(expected)).toBe(true);
    }
  );
});

describe("Server-400-Mapping (rest.yaml 169–183, ADR-007)", () => {
  it("zeigt die gemappte Meldung und pollt nicht", async () => {
    const postRoute: RouteHandler = () => ({
      status: 400,
      body: {
        error: {
          code: "VALIDATION_FAILED",
          field: "operandA",
          reason: "out_of_range",
        },
      },
    });
    const h = await loadWebUi({ post: postRoute });
    await submitValid(h);
    expect(h.anyText()).toContain(TEXT_OUT_OF_RANGE_A);
    await h.advance(2000);
    expect(h.fd.callsTo("/api/result")).toHaveLength(0);
  });

  it("zeigt für sonstige VALIDATION_FAILED-Fälle den allgemeinen Text", async () => {
    const postRoute: RouteHandler = () => ({
      status: 400,
      body: {
        error: {
          code: "VALIDATION_FAILED",
          field: "body",
          reason: "malformed_json",
        },
      },
    });
    const h = await loadWebUi({ post: postRoute });
    await submitValid(h);
    expect(h.anyText()).toContain(TEXT_GENERIC_INVALID);
    await h.advance(2000);
    expect(h.fd.callsTo("/api/result")).toHaveLength(0);
  });
});

describe("Verlauf-Darstellung (AC #3, FR-12..FR-14, rest.yaml 69–73)", () => {
  it("lädt beim Seitenstart ohne beforeSeq und rendert in die Verlaufsliste", async () => {
    const historyRoute: RouteHandler = () => ({
      status: 200,
      body: { entries: HISTORY_ENTRIES },
    });
    const h = await loadWebUi({ history: historyRoute });
    const calls = h.fd.callsTo("/api/history");
    expect(calls.length).toBeGreaterThanOrEqual(1);
    expect(calls[0].query.beforeSeq).toBeUndefined();
    const list = h.textOf("history-list");
    expect(list).toContain("7 / 2 = 3");
    expect(list).toContain("3 - 7 = -4");
    expect(list.indexOf("7 / 2 = 3")).toBeLessThan(list.indexOf("3 - 7 = -4"));
  });

  it("lässt bei 503 den Verlauf unverändert und nutzt die Verlaufsmeldung", async () => {
    let harness: WebUiHarness | null = null;
    const resultRoute: RouteHandler = () =>
      harness === null ? { status: 204 } : matchingResult(harness, 42);
    const historyRoute: RouteHandler = (call) =>
      call.query.beforeSeq === undefined
        ? { status: 200, body: { entries: HISTORY_ENTRIES } }
        : { status: 503, body: { error: { code: "HISTORY_UNAVAILABLE" } } };
    const h = await loadWebUi({ result: resultRoute, history: historyRoute });
    harness = h;
    const listBefore = h.textOf("history-list");
    expect(listBefore).toContain("7 / 2 = 3");
    await submitValid(h);
    await h.advance(1000);
    expect(h.resultText()).toContain("7");
    expect(h.textOf("history-list")).toBe(listBefore);
    expect(h.textOf("history-message").trim()).not.toBe("");
  });
});
