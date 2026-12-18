// Passwort-Hashing für die Anmeldung (TASK-26): scrypt mit 16-Byte-Salt und
// 32-Byte-Digest. Neue Hashes nutzen die OWASP-Parameter (TASK-31: N=2^17,
// r=8, p=1); die Parameter stehen im Hash selbst, damit alte Hashes mit
// kleinerem N weiter verifizierbar bleiben. Der gespeicherte Hash ist
// selbsttragend und enthält niemals das Klartext-Passwort:
// scrypt$N$r$p$<salt-base64>$<hash-base64>.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const SCRYPT_N = 131072;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 32;
const SALT_LENGTH = 16;

// Node begrenzt scrypt standardmäßig auf 32 MiB. Der Speicherbedarf liegt bei
// etwa 128 * N * r Byte; ein MiB Puffer deckt die internen Zusatzstrukturen ab.
function maxmemFor(n: number, r: number): number {
  return 128 * n * r + 1024 * 1024;
}

function deriveKey(
  password: string,
  salt: Buffer,
  n: number,
  r: number,
  p: number,
  keyLength: number
): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      salt,
      keyLength,
      { N: n, r, p, maxmem: maxmemFor(n, r) },
      (error, derivedKey) => {
        if (error) {
          reject(error);
        } else {
          resolve(derivedKey);
        }
      }
    );
  });
}

export async function hashPassword(
  password: string,
  salt: Buffer = randomBytes(SALT_LENGTH)
): Promise<string> {
  const digest = await deriveKey(
    password,
    salt,
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    KEY_LENGTH
  );
  return [
    "scrypt",
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString("base64"),
    digest.toString("base64"),
  ].join("$");
}

interface ParsedHash {
  n: number;
  r: number;
  p: number;
  salt: Buffer;
  digest: Buffer;
}

function parseHash(storedHash: string): ParsedHash | null {
  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") {
    return null;
  }
  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  if (
    !Number.isInteger(n) ||
    !Number.isInteger(r) ||
    !Number.isInteger(p) ||
    n <= 0 ||
    r <= 0 ||
    p <= 0
  ) {
    return null;
  }
  try {
    return {
      n,
      r,
      p,
      salt: Buffer.from(parts[4], "base64"),
      digest: Buffer.from(parts[5], "base64"),
    };
  } catch {
    return null;
  }
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const parsed = parseHash(storedHash);
  if (parsed === null || parsed.digest.length === 0) {
    return false;
  }
  try {
    const digest = await deriveKey(
      password,
      parsed.salt,
      parsed.n,
      parsed.r,
      parsed.p,
      parsed.digest.length
    );
    return (
      digest.length === parsed.digest.length &&
      timingSafeEqual(digest, parsed.digest)
    );
  } catch {
    return false;
  }
}
