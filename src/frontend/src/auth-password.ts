// TASK-65.4.2: scrypt-Passwoerter (auth.md §5).
// Format scrypt$N$r$p$<salt-base64>$<hash-base64>, 16-Byte-Salt,
// 32-Byte-Digest. Neue Hashes mit OWASP N=2^17 (131072), r=8, p=1 und
// explizitem maxmem (Node-Default 32 MiB reicht fuer N=2^17 nicht).
// verifyPassword liest N/r/p aus dem gespeicherten Hash, damit Bestands-
// hashes (z. B. der fruehere Node-Default N=2^14) gueltig bleiben.
import * as crypto from "node:crypto";

const NEW_N = 131072; // OWASP: 2^17
const NEW_R = 8;
const NEW_P = 1;
const SALT_BYTES = 16;
const DIGEST_BYTES = 32;

/** maxmem waechst linear mit N und r (auth.md §11, bewusst begrenzt). */
function maxmemFor(N: number, r: number): number {
  return 128 * N * r + 1024 * 1024;
}

function scrypt(
  password: string,
  salt: Buffer,
  keylen: number,
  N: number,
  r: number,
  p: number
): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      keylen,
      { N, r, p, maxmem: maxmemFor(N, r) },
      (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(derivedKey);
      }
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(SALT_BYTES);
  const digest = await scrypt(
    password,
    salt,
    DIGEST_BYTES,
    NEW_N,
    NEW_R,
    NEW_P
  );
  return `scrypt$${NEW_N}$${NEW_R}$${NEW_P}$${salt.toString("base64")}$${digest.toString("base64")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  try {
    const parts = storedHash.split("$");
    if (parts.length !== 6 || parts[0] !== "scrypt") {
      return false;
    }
    const N = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    if (
      !Number.isInteger(N) ||
      !Number.isInteger(r) ||
      !Number.isInteger(p) ||
      N <= 0 ||
      r <= 0 ||
      p <= 0
    ) {
      return false;
    }
    const salt = Buffer.from(parts[4], "base64");
    const expected = Buffer.from(parts[5], "base64");
    if (salt.length === 0 || expected.length === 0) {
      return false;
    }
    const digest = await scrypt(password, salt, expected.length, N, r, p);
    return crypto.timingSafeEqual(digest, expected);
  } catch {
    return false;
  }
}
