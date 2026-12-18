// TASK-26 — Rote Tests für das Passwort-Hashing (scrypt).
// Vertrag für die Implementierung (Smith):
//   src/frontend/src/auth-password.ts exportiert
//     hashPassword(pw: string, salt?: Buffer): Promise<string>
//     verifyPassword(pw: string, storedHash: string): Promise<boolean>
// Der zurückgegebene Hash ist selbsttragend (Salt + Digest), niemals das
// Klartext-Passwort. Ein explizit übergebenes Salt macht das Ergebnis
// deterministisch; ohne Salt wird ein zufälliges erzeugt.
import { scryptSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  hashPassword,
  verifyPassword,
} from "../../../src/frontend/src/auth-password.js";

const SALT = Buffer.from("0123456789abcdef0123456789abcdef", "hex");
const PASSWORT = "synthetisches-testpasswort";

// TASK-31 N1: OWASP-Parameter für neue Hashes (N=2^17, r=8, p=1).
const OWASP_N = 131072;

// Alte Hashes tragen ihre Parameter selbst; N=16384 muss weiter prüfbar sein.
// Bewusst mit node:crypto direkt gebaut, unabhängig von der Implementierung.
function legacyScryptHash(password: string, salt: Buffer = SALT): string {
  const digest = scryptSync(password, salt, 32, { N: 16384, r: 8, p: 1 });
  return [
    "scrypt",
    16384,
    8,
    1,
    salt.toString("base64"),
    digest.toString("base64"),
  ].join("$");
}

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

// TASK-31 N1: Neue Hashes mit den aktuellen OWASP-Werten erzeugen; alte
// Hashes (Parameter stehen im gespeicherten String) bleiben verifizierbar.
describe("auth-password scrypt-Parameter (OWASP)", () => {
  it("erzeugt neue Hashes mit N=131072, r=8, p=1", async () => {
    const hash = await hashPassword(PASSWORT, SALT);
    const [scheme, n, r, p] = hash.split("$");
    expect(scheme).toBe("scrypt");
    expect(n).toBe(String(OWASP_N));
    expect(r).toBe("8");
    expect(p).toBe("1");
  }, 30000);

  it("verifiziert einen neuen Hash mit den OWASP-Parametern", async () => {
    const hash = await hashPassword(PASSWORT, SALT);
    expect(await verifyPassword(PASSWORT, hash)).toBe(true);
    expect(await verifyPassword("falsches-passwort", hash)).toBe(false);
  }, 30000);

  it("verifiziert weiterhin einen Legacy-Hash mit N=16384", async () => {
    const legacy = legacyScryptHash(PASSWORT);
    expect(legacy.startsWith("scrypt$16384$8$1$")).toBe(true);
    expect(await verifyPassword(PASSWORT, legacy)).toBe(true);
    expect(await verifyPassword("falsches-passwort", legacy)).toBe(false);
  }, 30000);
});
