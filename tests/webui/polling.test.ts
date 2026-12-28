// TASK-65.3.1: WebUI-Polling und Anzeige-Gate (rest.yaml Zeilen 32-73,
// ADR-007; Devil D-01/D-03, R2-01; FR-09/FR-10, NFR-01/NFR-07, AC-6).
// Ausfuehrung in der Node-VM mit DOM-Double (ADR-010, tests/helpers/webui.ts).
// RED: src/frontend/public/app.js fehlt (TASK-65.3.2 implementiert).
import { describe, expect, it } from "vitest";
import type { ResultPayload } from "../helpers/contracts.js";
import {
  REQUEST_ID,
  REQUEST_ID_2,
  RESULT_42,
  TIMESTAMP,
} from "../helpers/fixtures.js";
import {
  deferred,
  jsonResponse,
  loadWebUi,
  TIMEOUT_TEXT,
  WAITING_TEXT,
  type FetchResponse,
  type WebUi,
} from "../helpers/webui.js";

/** Unterscheidbares Ergebnis: 1234 * 4321 = 5332114, seq 43. */
const BIG_RESULT: ResultPayload = {
  seq: 43,
  requestId: REQUEST_ID,
  operandA: 1234,
  operandB: 4321,
  operator: "*",
  result: 5332114,
  timestamp: TIMESTAMP,
};

function resultPolls(ui: WebUi): number {
  return ui.calls.filter(
    (c) => c.method === "GET" && c.url.split("?")[0] === "/api/result"
  ).length;
}

function posts(ui: WebUi): WebUi["calls"] {
  return ui.calls.filter((c) => c.method === "POST");
}

function historyCalls(ui: WebUi): WebUi["calls"] {
  return ui.calls.filter((c) => c.url.split("?")[0] === "/api/history");
}

function accepted(baselineSeq: number): FetchResponse {
  return jsonResponse(202, {
    status: "accepted",
    requestId: REQUEST_ID,
    baselineSeq,
  });
}

describe("WebUI-Polling (rest.yaml, ADR-007, RED)", () => {
  it("202: Wartezustand byte-genau, Submit ab Dispatch deaktiviert (NFR-01)", async () => {
    const post = deferred<FetchResponse>();
    const ui = await loadWebUi({ routes: { calculation: () => post.promise } });
    ui.fill("3", "4", "+");
    await ui.clickSubmit();
    expect(ui.el("submit").disabled).toBe(true);
    const sent = posts(ui);
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toBe("/api/calculation");
    expect(JSON.parse(sent[0].body ?? "")).toEqual({
      requestId: REQUEST_ID,
      operandA: 3,
      operandB: 4,
      operator: "+",
    });
    post.resolve(accepted(0));
    await ui.clock.advance(0);
    expect(ui.el("result-text").textContent).toBe(WAITING_TEXT);
    await ui.clock.advance(500);
    expect(resultPolls(ui)).toBe(1);
  });

  it("500-ms-Raster: erster Poll 500 ms nach POST-Abschluss, dann alle 500 ms", async () => {
    const ui = await loadWebUi();
    ui.fill("3", "4", "+");
    await ui.clickSubmit();
    await ui.clock.advance(499);
    expect(resultPolls(ui)).toBe(0);
    await ui.clock.advance(1);
    expect(resultPolls(ui)).toBe(1);
    await ui.clock.advance(1500);
    expect(resultPolls(ui)).toBe(4);
  });

  it("absolute Frist t0+10s: Timeout-Text byte-genau, kein Poll ab Frist, keine Datenschreibung", async () => {
    const ui = await loadWebUi();
    ui.fill("3", "4", "+");
    await ui.clickSubmit();
    await ui.clock.advance(9999);
    expect(ui.el("result-text").textContent).toBe(WAITING_TEXT);
    // Raster 500..9500 ms = 19 Polls; der Poll bei genau 10000 ms entfaellt.
    expect(resultPolls(ui)).toBe(19);
    await ui.clock.advance(1);
    expect(ui.el("result-text").textContent).toBe(TIMEOUT_TEXT);
    expect(ui.el("submit").disabled).toBe(false);
    await ui.clock.advance(5000);
    expect(resultPolls(ui)).toBe(19);
    // Die UI schreibt keinen Datensatz: genau ein POST, sonst nur GET.
    expect(posts(ui)).toHaveLength(1);
    expect(
      ui.calls.every((c) => c.method === "GET" || c.url === "/api/calculation")
    ).toBe(true);
  });

  it("t0 ist der POST-Dispatch: spaete 202 (t0+9,8s) verlaengert die Frist nicht", async () => {
    const post = deferred<FetchResponse>();
    const ui = await loadWebUi({ routes: { calculation: () => post.promise } });
    ui.fill("3", "4", "+");
    await ui.clickSubmit();
    await ui.clock.advance(9800);
    post.resolve(accepted(0));
    await ui.clock.advance(200);
    expect(ui.el("result-text").textContent).toBe(TIMEOUT_TEXT);
    // Der erste Raster-Tick laege bei t0+10,3s > Frist: kein Poll mehr.
    expect(resultPolls(ui)).toBe(0);
  });

  it("POST bis Frist offen: Abbruch (AbortSignal) und direkter Timeout", async () => {
    const post = deferred<FetchResponse>();
    const ui = await loadWebUi({ routes: { calculation: () => post.promise } });
    ui.fill("3", "4", "+");
    await ui.clickSubmit();
    const signal = posts(ui)[0].signal;
    expect(signal).not.toBeNull();
    await ui.clock.advance(10000);
    expect(ui.el("result-text").textContent).toBe(TIMEOUT_TEXT);
    expect(signal?.aborted).toBe(true);
    expect(resultPolls(ui)).toBe(0);
    expect(ui.el("submit").disabled).toBe(false);
  });

  it("502 ohne Acceptance: nichts anzeigen, auch bei gleicher requestId (Devil R2-01 C)", async () => {
    const ui = await loadWebUi({
      routes: {
        calculation: () =>
          jsonResponse(502, { error: { code: "BACKEND_UNAVAILABLE" } }),
        // RESULT_42 traegt dieselbe requestId wie die Einsendung.
        result: () => jsonResponse(200, RESULT_42),
      },
    });
    ui.fill("3", "4", "+");
    await ui.clickSubmit();
    expect(ui.el("result-text").textContent).toBe(WAITING_TEXT);
    await ui.clock.advance(500);
    expect(resultPolls(ui)).toBeGreaterThanOrEqual(1);
    expect(ui.el("result-text").textContent).toBe(WAITING_TEXT);
    await ui.clock.advance(9500);
    expect(ui.el("result-text").textContent).toBe(TIMEOUT_TEXT);
    // Nichts angezeigt: kein Verlaufs-Refresh mit beforeSeq.
    expect(historyCalls(ui).some((c) => c.url.includes("beforeSeq"))).toBe(
      false
    );
  });

  it("202 + eigene requestId + seq > baselineSeq: Ergebnis angezeigt, Polling stoppt", async () => {
    const ui = await loadWebUi({
      routes: { result: () => jsonResponse(200, BIG_RESULT) },
    });
    ui.fill("1234", "4321", "*");
    await ui.clickSubmit();
    await ui.clock.advance(500);
    const text = ui.el("result-text").textContent;
    // Das Anzeigeformat ist delegiert; der Ergebniswert muss erscheinen.
    expect(text).toContain("5332114");
    expect(text).not.toBe(WAITING_TEXT);
    expect(ui.el("submit").disabled).toBe(false);
    const polls = resultPolls(ui);
    await ui.clock.advance(5000);
    expect(resultPolls(ui)).toBe(polls);
    expect(ui.el("result-text").textContent).not.toBe(TIMEOUT_TEXT);
  });

  it("fremde requestId wird nie angezeigt (NFR-07): Timeout an der Frist", async () => {
    const foreign = { ...BIG_RESULT, requestId: REQUEST_ID_2 };
    const ui = await loadWebUi({
      routes: { result: () => jsonResponse(200, foreign) },
    });
    ui.fill("1234", "4321", "*");
    await ui.clickSubmit();
    await ui.clock.advance(500);
    expect(ui.el("result-text").textContent).toBe(WAITING_TEXT);
    await ui.clock.advance(9500);
    expect(ui.el("result-text").textContent).toBe(TIMEOUT_TEXT);
  });

  it("seq == baselineSeq genuegt nicht: Anzeige nur bei seq > baselineSeq", async () => {
    const ui = await loadWebUi({
      routes: {
        calculation: () => accepted(42),
        result: () => jsonResponse(200, RESULT_42),
      },
    });
    ui.fill("3", "4", "+");
    await ui.clickSubmit();
    await ui.clock.advance(10000);
    expect(ui.el("result-text").textContent).toBe(TIMEOUT_TEXT);
  });

  it("Submit waehrend laufender Anfrage deaktiviert: kein zweiter POST", async () => {
    const post = deferred<FetchResponse>();
    const ui = await loadWebUi({ routes: { calculation: () => post.promise } });
    ui.fill("3", "4", "+");
    await ui.clickSubmit();
    expect(ui.el("submit").disabled).toBe(true);
    await ui.clickSubmit();
    expect(posts(ui)).toHaveLength(1);
    post.resolve(accepted(0));
    await ui.clock.advance(0);
    expect(ui.el("result-text").textContent).toBe(WAITING_TEXT);
  });

  it("spaete 202 einer abgebrochenen POST wird nicht als Acceptance adoptiert", async () => {
    const first = deferred<FetchResponse>();
    let postCount = 0;
    const ui = await loadWebUi({
      requestIds: [REQUEST_ID, REQUEST_ID_2],
      routes: {
        calculation: () => {
          postCount += 1;
          return postCount === 1
            ? first.promise
            : Promise.resolve(
                jsonResponse(502, { error: { code: "BACKEND_UNAVAILABLE" } })
              );
        },
        // Payload traegt die requestId der ZWEITEN Einsendung: wuerde die
        // verspaetete 202 der ersten als Acceptance adoptiert, erschiene es.
        result: () =>
          jsonResponse(200, { ...BIG_RESULT, requestId: REQUEST_ID_2 }),
      },
    });
    ui.fill("1234", "4321", "*");
    await ui.clickSubmit();
    await ui.clock.advance(10000);
    expect(ui.el("result-text").textContent).toBe(TIMEOUT_TEXT);
    // Zweite Einsendung (502-Pfad), dann trifft die 202 der ersten ein.
    await ui.clickSubmit();
    const second = posts(ui)[1];
    expect(JSON.parse(second.body ?? "").requestId).toBe(REQUEST_ID_2);
    first.resolve(accepted(0));
    await ui.clock.advance(500);
    expect(ui.el("result-text").textContent).toBe(WAITING_TEXT);
    await ui.clock.advance(9500);
    expect(ui.el("result-text").textContent).toBe(TIMEOUT_TEXT);
  });
});
