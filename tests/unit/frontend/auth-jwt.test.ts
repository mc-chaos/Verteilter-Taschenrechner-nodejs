// TASK-26 — Rote Tests für das Ausstellen der Access-Tokens (JWT, RS256).
// Vertrag für die Implementierung (Smith):
//   src/frontend/src/auth-jwt.ts exportiert
//     createJwtSigner(options: JwtSignerOptions): (input: JwtInput) => string
//   JwtSignerOptions = { signingKey: string | Buffer | KeyObject; kid: string;
//                        issuer: string; audience: string; ttlSeconds?: number;
//                        now?: () => number }  // now liefert epoch-Sekunden
//   JwtInput = { sub: string; jti: string }
// Header: { alg: "RS256", typ: "at+jwt", kid }. Claims: iss, sub, aud, iat,
// exp (iat + ttl, Default 60 s), jti. Pro Aufruf frisch erzeugt.
import { createVerify, generateKeyPairSync, type KeyObject } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { createJwtSigner } from "../../../src/frontend/src/auth-jwt.js";

const ISSUER = "http://frontend.test";
const AUDIENCE = "backend";
const NOW = 1_700_000_000;

let signingKey: KeyObject;
let publicKey: KeyObject;
let otherPublicKey: KeyObject;

beforeAll(() => {
  const pair = Object.values(
    generateKeyPairSync("rsa", { modulusLength: 2048 })
  );
  signingKey = pair.find((key) => key.type === "private") as KeyObject;
  publicKey = pair.find((key) => key.type === "public") as KeyObject;
  otherPublicKey = Object.values(
    generateKeyPairSync("rsa", { modulusLength: 2048 })
  ).find((key) => key.type === "public") as KeyObject;
});

function pem(key: KeyObject): string {
  return key
    .export({ type: key.type === "private" ? "pkcs8" : "spki", format: "pem" })
    .toString();
}

function decode(segment: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(segment, "base64url").toString("utf8"));
}

function verifySignature(compact: string, key: KeyObject): boolean {
  const [header, payload, signature] = compact.split(".");
  const verifier = createVerify("RSA-SHA256");
  verifier.update(`${header}.${payload}`);
  return verifier.verify(key, Buffer.from(signature, "base64url"));
}

function makeSigner(overrides: Record<string, unknown> = {}) {
  return createJwtSigner({
    signingKey: pem(signingKey),
    kid: "test-kid",
    issuer: ISSUER,
    audience: AUDIENCE,
    now: () => NOW,
    ...overrides,
  });
}

describe("createJwtSigner", () => {
  it("setzt den Header auf RS256, typ at+jwt und den kid", () => {
    const jwt = makeSigner()({ sub: "42", jti: "request-1" });
    expect(decode(jwt.split(".")[0])).toEqual({
      alg: "RS256",
      typ: "at+jwt",
      kid: "test-kid",
    });
  });

  it("setzt iss, sub, aud, iat, exp und jti", () => {
    const jwt = makeSigner()({ sub: "42", jti: "request-1" });
    expect(decode(jwt.split(".")[1])).toEqual({
      iss: ISSUER,
      sub: "42",
      aud: AUDIENCE,
      iat: NOW,
      exp: NOW + 60,
      jti: "request-1",
    });
  });

  it("übernimmt eine konfigurierte TTL", () => {
    const jwt = makeSigner({ ttlSeconds: 120 })({ sub: "42", jti: "r" });
    const claims = decode(jwt.split(".")[1]);
    expect(Number(claims.exp) - Number(claims.iat)).toBe(120);
  });

  it("signiert gültig mit dem passenden öffentlichen Schlüssel", () => {
    const jwt = makeSigner()({ sub: "42", jti: "request-1" });
    expect(verifySignature(jwt, publicKey)).toBe(true);
  });

  it("ist mit einem fremden öffentlichen Schlüssel nicht verifizierbar", () => {
    const jwt = makeSigner()({ sub: "42", jti: "request-1" });
    expect(verifySignature(jwt, otherPublicKey)).toBe(false);
  });

  it("erzeugt pro Aufruf ein frisches Token mit eigener jti", () => {
    const sign = makeSigner();
    const first = sign({ sub: "42", jti: "request-1" });
    const second = sign({ sub: "42", jti: "request-2" });
    expect(first).not.toBe(second);
    expect(decode(second.split(".")[1]).jti).toBe("request-2");
  });
});
