// TASK-65.4.1: scrypt-Vertrag (docs/auth.md §5). Format
// scrypt$N$r$p$<salt-base64>$<hash-base64>, 16-Byte-Salt, 32-Byte-Digest;
// neue Hashes mit OWASP N=2^17, r=8, p=1 (explizites maxmem); verify liest
// N/r/p aus dem gespeicherten Hash, Bestandshashes bleiben gueltig.
// RED: src/frontend/src/auth-password.ts fehlt (TASK-65.4.2).
import { beforeAll, describe, expect, it } from "vitest";
import type { AuthPasswordModule } from "../helpers/contracts.js";
import { futureImport } from "../helpers/future.js";
import { makeScryptHash } from "../helpers/auth.js";

const PASS = "synthetisches-test-passwort";

describe("scrypt-Passwoerter (auth.md §5, RED)", function () {
  let mod: AuthPasswordModule;

  beforeAll(async () => {
    mod = await futureImport<AuthPasswordModule>(
      "src/frontend/src/auth-password.ts"
    );
  });

  it("hashPassword: Format scrypt$N$r$p$salt$hash mit OWASP N=131072, r=8, p=1, 16-Byte-Salt, 32-Byte-Digest", async function () {
    const stored = await mod.hashPassword(PASS);
    const parts = stored.split("$");
    expect(parts).toHaveLength(6);
    expect(parts[0]).toBe("scrypt");
    expect(parts[1]).toBe("131072");
    expect(parts[2]).toBe("8");
    expect(parts[3]).toBe("1");
    expect(Buffer.from(parts[4], "base64")).toHaveLength(16);
    expect(Buffer.from(parts[5], "base64")).toHaveLength(32);
  }, 30000);

  it("verifyPassword liefert true fuer richtiges und false fuer falsches Passwort (OWASP-Hash)", async function () {
    const stored = await mod.hashPassword(PASS);
    await expect(mod.verifyPassword(PASS, stored)).resolves.toBe(true);
    await expect(mod.verifyPassword("anderes-passwort", stored)).resolves.toBe(
      false
    );
  }, 30000);

  it("verifyPassword liest N/r/p aus dem Hash: Bestandshash mit N=16384 bleibt gueltig", async () => {
    const legacy = makeScryptHash(PASS, 16384);
    await expect(mod.verifyPassword(PASS, legacy)).resolves.toBe(true);
    await expect(mod.verifyPassword("falsch", legacy)).resolves.toBe(false);
  });

  it("verifyPassword: kleiner Test-Hash (N=1024) wird korrekt verifiziert", async () => {
    const fixture = makeScryptHash(PASS, 1024);
    await expect(mod.verifyPassword(PASS, fixture)).resolves.toBe(true);
    await expect(mod.verifyPassword("falsch", fixture)).resolves.toBe(false);
  });

  it("hashPassword erzeugt bei gleichem Text unterschiedliche Salze — zwei Hashes verschieden", async function () {
    const a = await mod.hashPassword(PASS);
    const b = await mod.hashPassword(PASS);
    expect(a).not.toBe(b);
    expect(a.split("$")[4]).not.toBe(b.split("$")[4]);
  }, 30000);

  it("verifyPassword ergibt false bei kaputtem Format (kein Durchschlupf)", async () => {
    await expect(mod.verifyPassword(PASS, "kein-hash")).resolves.toBe(false);
    await expect(mod.verifyPassword(PASS, "scrypt$1024$8$1$abc")).resolves.toBe(
      false
    );
  });
});
