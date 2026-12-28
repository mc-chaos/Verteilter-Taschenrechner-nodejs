// TASK-65.3.1: WebUI-Validierungstexte byte-genau (ADR-007 Tabellen) und
// 400-Mapping ohne Polling (rest.yaml Zeilen 46-48, 169-183).
// Clientseitige Validierung (FR-03): kein POST bei ungueltiger Eingabe.
// RED: src/frontend/public/app.js fehlt (TASK-65.3.2 implementiert).
import { describe, expect, it } from "vitest";
import { jsonResponse, loadWebUi } from "../helpers/webui.js";

const GENERIC_TEXT = "Die Anfrage ist ungültig. Bitte versuchen Sie es erneut.";

describe("WebUI clientseitige Validierung (ADR-007, FR-03, RED)", () => {
  const cases: [string, string, string, string, string][] = [
    ["operandA leer", "", "4", "+", "Bitte geben Sie Operand A ein."],
    ["operandB leer", "3", "", "+", "Bitte geben Sie Operand B ein."],
    [
      "operandA Dezimalzahl",
      "3.5",
      "4",
      "+",
      "Operand A muss eine ganze Zahl sein.",
    ],
    [
      "operandB nichtnumerisch",
      "3",
      "abc",
      "+",
      "Operand B muss eine ganze Zahl sein.",
    ],
    ["operandA 0", "0", "4", "+", "Operand A muss zwischen 1 und 9999 liegen."],
    [
      "operandB 10000",
      "3",
      "10000",
      "+",
      "Operand B muss zwischen 1 und 9999 liegen.",
    ],
    ["operator leer", "3", "4", "", "Bitte wählen Sie einen Operator aus."],
  ];

  it.each(cases)(
    "%s: byte-genauer Text, kein POST, kein Polling",
    async (_name, a, b, operator, expected) => {
      const ui = await loadWebUi();
      ui.fill(a, b, operator);
      await ui.clickSubmit();
      expect(ui.el("result-text").textContent).toBe(expected);
      expect(ui.calls.filter((c) => c.method === "POST")).toHaveLength(0);
      expect(ui.el("submit").disabled).toBe(false);
      await ui.clock.advance(1500);
      expect(
        ui.calls.filter((c) => c.url.split("?")[0] === "/api/result")
      ).toHaveLength(0);
    }
  );
});

describe("WebUI 400-Mapping (ADR-007, rest.yaml, RED)", () => {
  const cases: [string, string, string][] = [
    ["operandA", "missing", "Bitte geben Sie Operand A ein."],
    ["operandB", "missing", "Bitte geben Sie Operand B ein."],
    ["operandA", "not_integer", "Operand A muss eine ganze Zahl sein."],
    ["operandB", "not_integer", "Operand B muss eine ganze Zahl sein."],
    ["operandA", "out_of_range", "Operand A muss zwischen 1 und 9999 liegen."],
    ["operandB", "out_of_range", "Operand B muss zwischen 1 und 9999 liegen."],
    ["operator", "missing", "Bitte wählen Sie einen Operator aus."],
    [
      "operator",
      "unknown_operator",
      "Bitte wählen Sie einen gültigen Operator aus.",
    ],
    ["requestId", "not_uuid", GENERIC_TEXT],
    ["body", "malformed_json", GENERIC_TEXT],
    ["body", "unexpected_property", GENERIC_TEXT],
  ];

  it.each(cases)(
    "400 VALIDATION_FAILED %s/%s: byte-genauer Text, kein Polling",
    async (field, reason, expected) => {
      const ui = await loadWebUi({
        routes: {
          calculation: () =>
            jsonResponse(400, {
              error: { code: "VALIDATION_FAILED", field, reason },
            }),
        },
      });
      ui.fill("3", "4", "+");
      await ui.clickSubmit();
      expect(ui.el("result-text").textContent).toBe(expected);
      expect(ui.el("submit").disabled).toBe(false);
      await ui.clock.advance(15000);
      expect(
        ui.calls.filter((c) => c.url.split("?")[0] === "/api/result")
      ).toHaveLength(0);
    }
  );
});
