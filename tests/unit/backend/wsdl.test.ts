// WSDL-Abgleich (AC-1): byte-identisch mit docs/specs/calculator.wsdl.
// Schlägt fehl, solange die Datei fehlt (ENOENT), und erkennt jede Byte-Abweichung.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { readSpec, repoRoot } from "./spec-source";

describe("WSDL-Abgleich (AC-1)", () => {
  it("src/backend/wsdl/calculator.wsdl ist byte-identisch mit der Spezifikation", () => {
    const target = path.join(
      repoRoot,
      "src",
      "backend",
      "wsdl",
      "calculator.wsdl"
    );
    const actual = readFileSync(target); // ENOENT, solange die Datei fehlt → rot
    const expected = readSpec("calculator.wsdl");

    expect(actual.length).toBe(expected.length);
    expect(actual.equals(expected)).toBe(true); // Buffer.equals erkennt jedes abweichende Byte
  });
});
