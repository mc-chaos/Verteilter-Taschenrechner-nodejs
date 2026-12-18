// TASK-26 — Rote Tests für den CSRF-Schutz (Double-Submit-Cookie).
// Vertrag für die Implementierung (Smith):
//   src/frontend/src/auth-csrf.ts exportiert
//     CSRF_COOKIE = "csrf"
//     CSRF_HEADER = "X-CSRF-Token"
//     generateCsrfToken(): string
//     verifyCsrfToken(cookieValue: string | undefined,
//                     headerValue: string | undefined): boolean
// Ein Request gilt nur als geschützt, wenn Cookie und Header vorhanden,
// nicht leer und byte-gleich sind.
import { describe, expect, it } from "vitest";
import {
  CSRF_COOKIE,
  CSRF_HEADER,
  generateCsrfToken,
  verifyCsrfToken,
} from "../../../src/frontend/src/auth-csrf.js";

describe("auth-csrf", () => {
  it("benennt Cookie und Header gemäß Vertrag", () => {
    expect(CSRF_COOKIE).toBe("csrf");
    expect(CSRF_HEADER).toBe("X-CSRF-Token");
  });

  it("erzeugt zufällige, ausreichend lange Tokens", () => {
    const first = generateCsrfToken();
    const second = generateCsrfToken();
    expect(first.length).toBeGreaterThanOrEqual(32);
    expect(first).not.toBe(second);
  });

  it("akzeptiert übereinstimmendes Cookie und Header", () => {
    const value = generateCsrfToken();
    expect(verifyCsrfToken(value, value)).toBe(true);
  });

  it("lehnt ein fehlendes Cookie ab", () => {
    const value = generateCsrfToken();
    expect(verifyCsrfToken(undefined, value)).toBe(false);
  });

  it("lehnt einen fehlenden Header ab", () => {
    const value = generateCsrfToken();
    expect(verifyCsrfToken(value, undefined)).toBe(false);
  });

  it("lehnt abweichende Werte ab", () => {
    expect(verifyCsrfToken(generateCsrfToken(), generateCsrfToken())).toBe(
      false
    );
  });

  it("lehnt leere Werte ab", () => {
    expect(verifyCsrfToken("", "")).toBe(false);
    expect(verifyCsrfToken("token", "")).toBe(false);
    expect(verifyCsrfToken("", "token")).toBe(false);
  });
});
