// TASK-26 — Rote Tests für die Validierung eingehender Access-Tokens.
// Vertrag für die Implementierung (Smith):
//   src/backend/src/auth-verify.ts exportiert
//     interface AccessTokenClaims {
//       iss: string; sub: string; aud: string; iat: number; exp: number; jti: string;
//     }
//     interface VerifyOptions {
//       publicKey: KeyObject | string;
//       issuer: string;
//       audience: string;
//       now?: () => number;              // epoch-Sekunden
//       clockToleranceSeconds?: number;  // Default 2
//     }
//     verifyJwt(compact: string | undefined | null, options: VerifyOptions):
//       AccessTokenClaims
// Geprüft werden Signatur (RS256), aud, iss und exp mit 2 s Toleranz.
// Ablehnung wirft einen Error; es gibt keinen Rückgabewert für ungültig.
import { generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { verifyJwt } from "../../../src/backend/src/auth-verify.js";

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
  signingKey = pair.find((entry) => entry.type === "private") as KeyObject;
  publicKey = pair.find((entry) => entry.type === "public") as KeyObject;
  otherPublicKey = Object.values(
    generateKeyPairSync("rsa", { modulusLength: 2048 })
  ).find((entry) => entry.type === "public") as KeyObject;
});

function base64url(value: Buffer | string): string {
  return Buffer.from(value).toString("base64url");
}

function baseClaims(overrides: Record<string, unknown> = {}) {
  return {
    iss: ISSUER,
    sub: "42",
    aud: AUDIENCE,
    iat: NOW,
    exp: NOW + 60,
    jti: "request-1",
    ...overrides,
  };
}

function signToken(
  claims: Record<string, unknown>,
  options: { signingKey?: KeyObject; header?: Record<string, unknown> } = {}
): string {
  const header = {
    alg: "RS256",
    typ: "at+jwt",
    kid: "kid-1",
    ...options.header,
  };
  const signingInput = `${base64url(JSON.stringify(header))}.${base64url(
    JSON.stringify(claims)
  )}`;
  const signature = sign(
    "RSA-SHA256",
    Buffer.from(signingInput),
    options.signingKey ?? signingKey
  );
  return `${signingInput}.${base64url(signature)}`;
}

function verifyOptions(overrides: Record<string, unknown> = {}) {
  return {
    publicKey,
    issuer: ISSUER,
    audience: AUDIENCE,
    now: () => NOW,
    clockToleranceSeconds: 2,
    ...overrides,
  };
}

describe("verifyJwt", () => {
  it("akzeptiert ein gültiges Token und liefert die Claims", () => {
    const claims = verifyJwt(signToken(baseClaims()), verifyOptions());
    expect(claims).toMatchObject({
      iss: ISSUER,
      sub: "42",
      aud: AUDIENCE,
      jti: "request-1",
    });
  });

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["leer", ""],
  ])("lehnt ein fehlendes Token ab: %s", (_label, token) => {
    expect(() => verifyJwt(token, verifyOptions())).toThrow();
  });

  it.each([
    ["kein JWT", "kein-jwt"],
    ["zwei Segmente", "abc.def"],
    ["kein JSON", `${base64url("x")}.${base64url("y")}.${base64url("z")}`],
  ])("lehnt ein malformiertes Token ab: %s", (_label, token) => {
    expect(() => verifyJwt(token, verifyOptions())).toThrow();
  });

  it("lehnt eine falsche Signatur ab", () => {
    const compact = signToken(baseClaims(), {
      signingKey: Object.values(
        generateKeyPairSync("rsa", { modulusLength: 2048 })
      ).find((entry) => entry.type === "private") as KeyObject,
    });
    expect(() => verifyJwt(compact, verifyOptions())).toThrow();
  });

  it("lehnt ein manipuliertes Payload ab (Signatur passt nicht mehr)", () => {
    const compact = signToken(baseClaims());
    const [header, , signature] = compact.split(".");
    const tampered = `${header}.${base64url(
      JSON.stringify(baseClaims({ sub: "99" }))
    )}.${signature}`;
    expect(() => verifyJwt(tampered, verifyOptions())).toThrow();
  });

  it("lehnt ein abgelaufenes Token ab (exp älter als Toleranz)", () => {
    expect(() =>
      verifyJwt(signToken(baseClaims({ exp: NOW - 3 })), verifyOptions())
    ).toThrow();
  });

  it("akzeptiert ein gerade abgelaufenes Token innerhalb der 2-s-Toleranz", () => {
    expect(() =>
      verifyJwt(signToken(baseClaims({ exp: NOW - 1 })), verifyOptions())
    ).not.toThrow();
  });

  it("lehnt ein fehlendes exp ab", () => {
    const claims = baseClaims();
    delete (claims as Record<string, unknown>).exp;
    expect(() => verifyJwt(signToken(claims), verifyOptions())).toThrow();
  });

  it("lehnt eine falsche Audience ab", () => {
    expect(() =>
      verifyJwt(signToken(baseClaims({ aud: "frontend" })), verifyOptions())
    ).toThrow();
  });

  it("lehnt einen falschen Issuer ab", () => {
    expect(() =>
      verifyJwt(
        signToken(baseClaims({ iss: "http://evil.test" })),
        verifyOptions()
      )
    ).toThrow();
  });

  it("lehnt einen fremden öffentlichen Schlüssel ab", () => {
    expect(() =>
      verifyJwt(
        signToken(baseClaims()),
        verifyOptions({ publicKey: otherPublicKey })
      )
    ).toThrow();
  });

  it("lehnt alg none ab", () => {
    const header = base64url(JSON.stringify({ alg: "none", typ: "at+jwt" }));
    const payload = base64url(JSON.stringify(baseClaims()));
    expect(() => verifyJwt(`${header}.${payload}.`, verifyOptions())).toThrow();
  });

  it("lehnt einen anderen Algorithmus-Header (HS256) ab", () => {
    const compact = signToken(baseClaims(), { header: { alg: "HS256" } });
    expect(() => verifyJwt(compact, verifyOptions())).toThrow();
  });

  // Review-Befund 5: kid, typ, iat/nbf und Lebensdauer-Obergrenze.
  it("akzeptiert den bekannten kid und typ at+jwt", () => {
    expect(() =>
      verifyJwt(signToken(baseClaims()), verifyOptions({ kid: "kid-1" }))
    ).not.toThrow();
  });

  it("lehnt einen unbekannten kid ab", () => {
    const compact = signToken(baseClaims(), { header: { kid: "fremd" } });
    expect(() => verifyJwt(compact, verifyOptions({ kid: "kid-1" }))).toThrow();
  });

  it("lehnt einen falschen typ ab", () => {
    const compact = signToken(baseClaims(), { header: { typ: "JWT" } });
    expect(() => verifyJwt(compact, verifyOptions())).toThrow();
  });

  it("lehnt ein fehlendes iat ab", () => {
    const claims = baseClaims();
    delete (claims as Record<string, unknown>).iat;
    expect(() => verifyJwt(signToken(claims), verifyOptions())).toThrow();
  });

  it("lehnt ein iat in der Zukunft außerhalb der Toleranz ab", () => {
    expect(() =>
      verifyJwt(signToken(baseClaims({ iat: NOW + 3 })), verifyOptions())
    ).toThrow();
  });

  it("akzeptiert ein iat in der Zukunft innerhalb der Toleranz", () => {
    expect(() =>
      verifyJwt(signToken(baseClaims({ iat: NOW + 1 })), verifyOptions())
    ).not.toThrow();
  });

  it("lehnt ein nbf in der Zukunft außerhalb der Toleranz ab", () => {
    expect(() =>
      verifyJwt(signToken(baseClaims({ nbf: NOW + 3 })), verifyOptions())
    ).toThrow();
  });

  it("akzeptiert ein nbf in der Zukunft innerhalb der Toleranz", () => {
    expect(() =>
      verifyJwt(signToken(baseClaims({ nbf: NOW + 1 })), verifyOptions())
    ).not.toThrow();
  });

  it("lehnt eine Lebensdauer über der Obergrenze ab", () => {
    expect(() =>
      verifyJwt(
        signToken(baseClaims({ exp: NOW + 3600 })),
        verifyOptions({ maxLifetimeSeconds: 300 })
      )
    ).toThrow();
  });

  it("akzeptiert eine Lebensdauer innerhalb der Obergrenze", () => {
    expect(() =>
      verifyJwt(
        signToken(baseClaims({ exp: NOW + 120 })),
        verifyOptions({ maxLifetimeSeconds: 300 })
      )
    ).not.toThrow();
  });
});
