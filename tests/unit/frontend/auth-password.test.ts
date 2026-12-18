// TASK-26 — Rote Tests für das Passwort-Hashing (scrypt).
// Vertrag für die Implementierung (Smith):
//   src/frontend/src/auth-password.ts exportiert
//     hashPassword(pw: string, salt?: Buffer): Promise<string>
//     verifyPassword(pw: string, storedHash: string): Promise<boolean>
// Der zurückgegebene Hash ist selbsttragend (Salt + Digest), niemals das
// Klartext-Passwort. Ein explizit übergebenes Salt macht das Ergebnis
// deterministisch; ohne Salt wird ein zufälliges erzeugt.
import { describe, expect, it } from "vitest";
import {
  hashPassword,
  verifyPassword,
} from "../../../src/frontend/src/auth-password.js";

const SALT = Buffer.from("0123456789abcdef0123456789abcdef", "hex");
const PASSWORT = "synthetisches-testpasswort";

describe("auth-password", () => {
  it("erzeugt bei gleichem Salt und gleichem Passwort denselben Hash", async () => {
    const first = await hashPassword(PASSWORT, SALT);
    const second = await hashPassword(PASSWORT, SALT);
    expect(first).toBe(second);
  });

  it("erzeugt bei anderem Salt einen anderen Hash", async () => {
    const otherSalt = Buffer.from("fedcba9876543210fedcba9876543210", "hex");
    const first = await hashPassword(PASSWORT, SALT);
    const second = await hashPassword(PASSWORT, otherSalt);
    expect(first).not.toBe(second);
  });

  it("enthält das Passwort nicht im Klartext", async () => {
    const hash = await hashPassword(PASSWORT);
    expect(hash).not.toContain(PASSWORT);
  });

  it("erzeugt ohne Salt zwei unterschiedliche Hashes (zufälliges Salt)", async () => {
    const first = await hashPassword(PASSWORT);
    const second = await hashPassword(PASSWORT);
    expect(first).not.toBe(second);
    expect(await verifyPassword(PASSWORT, first)).toBe(true);
    expect(await verifyPassword(PASSWORT, second)).toBe(true);
  });

  it("verifiziert das richtige Passwort", async () => {
    const hash = await hashPassword(PASSWORT, SALT);
    expect(await verifyPassword(PASSWORT, hash)).toBe(true);
  });

  it("lehnt ein falsches Passwort ab", async () => {
    const hash = await hashPassword(PASSWORT, SALT);
    expect(await verifyPassword("falsches-passwort", hash)).toBe(false);
  });

  it("lehnt einen manipulierten Hash ab, statt zu werfen", async () => {
    const hash = await hashPassword(PASSWORT, SALT);
    const tampered = `${hash.slice(0, -2)}00`;
    expect(await verifyPassword(PASSWORT, tampered)).toBe(false);
  });
});
