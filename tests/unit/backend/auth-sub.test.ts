// TASK-26 / Review-Befund 10 (MINOR): sub-Parsing im Backend.
// Der sub-Claim ist eine Nutzer-ID: nur Dezimalziffern (/^\d+$/) und > 0.
// Number() allein würde "1e3" und " 42 " akzeptieren und "0" durchlassen.
// Vertrag: src/backend/src/index.ts exportiert
//   parseUserId(sub: unknown): number   // wirft bei ungültigem Wert
import { describe, expect, it } from "vitest";
import { parseUserId } from "../../../src/backend/src/index.js";

describe("parseUserId", () => {
  it("akzeptiert eine positive Dezimalzahl", () => {
    expect(parseUserId("42")).toBe(42);
  });

  it.each(["1e3", " 42 ", "abc", "0", "-1", "1.5", ""])(
    "lehnt %j ab",
    (value) => {
      expect(typeof parseUserId).toBe("function");
      expect(() => parseUserId(value)).toThrow();
    }
  );
});
