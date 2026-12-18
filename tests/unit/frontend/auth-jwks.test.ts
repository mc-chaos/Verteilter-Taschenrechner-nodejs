// TASK-26 — Rote Tests für JWKS und OIDC-Discovery.
// Vertrag für die Implementierung (Smith):
//   src/frontend/src/auth-jwks.ts exportiert
//     interface JsonWebKeySet { keys: Jwk[] }
//     Jwk = { kty: "RSA"; use: "sig"; alg: "RS256"; kid: string; n: string; e: string }
//     buildJwks(publicKey: KeyObject | string, kid: string): JsonWebKeySet
//     buildDiscoveryDocument(options: { issuer: string; jwksUri: string }): {
//       issuer: string;
//       jwks_uri: string;
//       id_token_signing_alg_values_supported: string[];
//       subject_types_supported: string[];
//       response_types_supported: string[];
//     }
// Das JWKS enthält ausschließlich öffentliche Parameter (n, e) – kein d.
import { generateKeyPairSync, type KeyObject } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import {
  buildDiscoveryDocument,
  buildJwks,
} from "../../../src/frontend/src/auth-jwks.js";

const KID = "kid-2026-12";
const ISSUER = "http://localhost:3000";
const JWKS_URI = `${ISSUER}/auth/jwks`;

let publicKey: KeyObject;

beforeAll(() => {
  publicKey = Object.values(
    generateKeyPairSync("rsa", { modulusLength: 2048 })
  ).find((key) => key.type === "public") as KeyObject;
});

describe("buildJwks", () => {
  it("liefert genau einen RSA-Signaturschlüssel mit kid und RS256", () => {
    const jwks = buildJwks(publicKey, KID);
    expect(jwks.keys).toHaveLength(1);
    const key = jwks.keys[0];
    expect(key).toMatchObject({
      kty: "RSA",
      use: "sig",
      alg: "RS256",
      kid: KID,
    });
  });

  it("enthält den öffentlichen Modulus und Exponenten, aber keinen geheimen Anteil", () => {
    const jwks = buildJwks(publicKey, KID);
    const key = jwks.keys[0] as unknown as Record<string, unknown>;
    const exported = publicKey.export({ format: "jwk" }) as Record<
      string,
      unknown
    >;
    expect(key.n).toBe(exported.n);
    expect(key.e).toBe(exported.e);
    expect(key).not.toHaveProperty("d");
    expect(key).not.toHaveProperty("p");
    expect(key).not.toHaveProperty("q");
  });
});

describe("buildDiscoveryDocument", () => {
  it("nennt issuer und jwks_uri", () => {
    const document = buildDiscoveryDocument({
      issuer: ISSUER,
      jwksUri: JWKS_URI,
    });
    expect(document.issuer).toBe(ISSUER);
    expect(document.jwks_uri).toBe(JWKS_URI);
  });

  it("deklariert RS256 als Signaturverfahren und öffentliche Subjekte", () => {
    const document = buildDiscoveryDocument({
      issuer: ISSUER,
      jwksUri: JWKS_URI,
    });
    expect(document.id_token_signing_alg_values_supported).toContain("RS256");
    expect(document.subject_types_supported).toContain("public");
    expect(document.response_types_supported).toContain("id_token");
  });
});
