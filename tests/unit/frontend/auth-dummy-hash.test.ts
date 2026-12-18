// TASK-31 F1 (Review-Auflage): Der Dummy-Hash im Login-Pfad muss dieselben
// scrypt-Parameter nutzen wie echte Hashes. Sonst unterscheidet sich die
// Rechenzeit zwischen existierendem und unbekanntem Username (bei N=16384
// gegen N=131072 rund achtmal) und verraet die Userexistenz.
//
// Parametervergleich statt Timing-Test: eine Zeitmessung waere flaky. Der
// Test prueft genau den Wert, den app.ts im Login-Pfad einsetzt, deshalb
// exportiert app.ts den Dummy-Hash.
import { describe, expect, it } from "vitest";
import { DUMMY_PASSWORD_HASH } from "../../../src/frontend/src/app.js";
import { hashPassword } from "../../../src/frontend/src/auth-password.js";

const SALT = Buffer.from("0123456789abcdef0123456789abcdef", "hex");
const DUMMY_PASSWORT = "synthetisches-testpasswort";

interface ScryptParameters {
  scheme: string;
  n: string;
  r: string;
  p: string;
}

function scryptParameters(hash: string | undefined): ScryptParameters {
  const [scheme = "", n = "", r = "", p = ""] = (hash ?? "").split("$");
  return { scheme, n, r, p };
}

describe("Dummy-Hash im Login-Pfad", () => {
  it("nutzt dieselben scrypt-Parameter wie echte Hashes", async () => {
    const real = await hashPassword(DUMMY_PASSWORT, SALT);
    expect(scryptParameters(DUMMY_PASSWORD_HASH)).toEqual(
      scryptParameters(real)
    );
    expect(DUMMY_PASSWORD_HASH).not.toContain(DUMMY_PASSWORT);
  }, 30000);
});
