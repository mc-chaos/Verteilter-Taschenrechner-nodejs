// TASK-65.3.1: WebUI-Verlauf (rest.yaml Zeilen 69-73, 268-333; FR-13/FR-14,
// NFR-07). Verlauf nur aus GET /api/history (DB), nie aus MQTT rekonstruiert;
// Refresh nach Anzeige mit beforeSeq = seq des angezeigten Ergebnisses;
// 503 laesst den gerenderten Verlaufsblock unveraendert.
// RED: src/frontend/public/app.js fehlt (TASK-65.3.2 implementiert).
import { describe, expect, it } from "vitest";
import type { ResultPayload } from "../helpers/contracts.js";
import {
  REQUEST_ID,
  RESULT_40,
  RESULT_41,
  TIMESTAMP,
} from "../helpers/fixtures.js";
import {
  jsonResponse,
  loadWebUi,
  type FetchHandler,
} from "../helpers/webui.js";

const BIG_RESULT: ResultPayload = {
  seq: 43,
  requestId: REQUEST_ID,
  operandA: 1234,
  operandB: 4321,
  operator: "*",
  result: 5332114,
  timestamp: TIMESTAMP,
};

const resultRoute: FetchHandler = () => jsonResponse(200, BIG_RESULT);
const twoEntries: FetchHandler = () =>
  jsonResponse(200, { entries: [RESULT_41, RESULT_40] });
const emptyEntries: FetchHandler = () => jsonResponse(200, { entries: [] });
function historyUnavailable() {
  return jsonResponse(503, { error: { code: "HISTORY_UNAVAILABLE" } });
}
const dbDown: FetchHandler = () => historyUnavailable();

describe("WebUI-Verlauf (rest.yaml, FR-13/FR-14, RED)", () => {
  it("Seitenstart: genau ein GET ohne beforeSeq, ein li je Eintrag", async () => {
    const ui = await loadWebUi({ routes: { history: twoEntries } });
    const reads = ui.calls.filter(
      (c) => c.url.split("?")[0] === "/api/history"
    );
    expect(reads).toHaveLength(1);
    expect(reads[0].method).toBe("GET");
    expect(reads[0].url).toBe("/api/history");
    const list = ui.el("history-list");
    expect(list.children).toHaveLength(2);
    expect(list.children.map((c) => c.tagName)).toEqual(["li", "li"]);
  });

  it("nach Anzeige: Refresh mit beforeSeq = seq des angezeigten Ergebnisses (FR-13 L1)", async () => {
    const ui = await loadWebUi({
      routes: { result: resultRoute, history: twoEntries },
    });
    ui.fill("1234", "4321", "*");
    await ui.clickSubmit();
    await ui.clock.advance(500);
    expect(ui.el("result-text").textContent).toContain("5332114");
    const reads = ui.calls.filter(
      (c) => c.url.split("?")[0] === "/api/history"
    );
    expect(reads.length).toBeGreaterThanOrEqual(2);
    expect(reads[reads.length - 1].url).toBe("/api/history?beforeSeq=43");
    expect(ui.el("history-list").children).toHaveLength(2);
    // Keine Datenschreibung durch die UI: genau ein POST, sonst nur GET.
    expect(ui.calls.filter((c) => c.method === "POST")).toHaveLength(1);
    expect(
      ui.calls.every((c) => c.method === "GET" || c.url === "/api/calculation")
    ).toBe(true);
  });

  it("Verlauf kommt nur aus der DB: leere Antwort leert die Liste trotz Anzeige", async () => {
    const ui = await loadWebUi({
      routes: { result: resultRoute, history: emptyEntries },
    });
    ui.fill("1234", "4321", "*");
    await ui.clickSubmit();
    await ui.clock.advance(500);
    expect(ui.el("result-text").textContent).toContain("5332114");
    // Das angezeigte Ergebnis wird NICHT in den Verlauf rekonstruiert.
    expect(ui.el("history-list").children).toHaveLength(0);
  });

  it("503 beim Refresh: gerendeter Verlaufsblock bleibt unveraendert (NFR-07)", async () => {
    let reads = 0;
    const firstThenDown: FetchHandler = () => {
      reads += 1;
      return reads === 1
        ? jsonResponse(200, { entries: [RESULT_41] })
        : historyUnavailable();
    };
    const ui = await loadWebUi({
      routes: { result: resultRoute, history: firstThenDown },
    });
    const before = ui.el("history-list").snapshot();
    expect(ui.el("history-list").children).toHaveLength(1);
    ui.fill("1234", "4321", "*");
    await ui.clickSubmit();
    await ui.clock.advance(500);
    expect(ui.el("result-text").textContent).toContain("5332114");
    expect(reads).toBeGreaterThanOrEqual(2);
    expect(ui.el("history-list").snapshot()).toBe(before);
  });

  it("503 beim Seitenstart: keine erfundenen Eintraege, Liste bleibt leer", async () => {
    const ui = await loadWebUi({ routes: { history: dbDown } });
    expect(ui.el("history-list").children).toHaveLength(0);
  });
});
