// Öffentliche Schlüssel-Metadaten des Frontends (TASK-26): das JWKS für
// /auth/jwks und das OIDC-Discovery-Dokument. Das JWKS enthält ausschließlich
// öffentliche RSA-Parameter (n, e) und niemals den geheimen Anteil.
import { createPublicKey, type KeyObject } from "node:crypto";

export interface Jwk {
  kty: "RSA";
  use: "sig";
  alg: "RS256";
  kid: string;
  n: string;
  e: string;
}

export interface JsonWebKeySet {
  keys: Jwk[];
}

export interface DiscoveryDocument {
  issuer: string;
  jwks_uri: string;
  id_token_signing_alg_values_supported: string[];
  subject_types_supported: string[];
  response_types_supported: string[];
}

function toPublicKey(publicKey: KeyObject | string): KeyObject {
  return typeof publicKey === "string" ? createPublicKey(publicKey) : publicKey;
}

export function buildJwks(
  publicKey: KeyObject | string,
  kid: string
): JsonWebKeySet {
  const exported = toPublicKey(publicKey).export({ format: "jwk" }) as {
    n?: string;
    e?: string;
  };
  return {
    keys: [
      {
        kty: "RSA",
        use: "sig",
        alg: "RS256",
        kid,
        n: exported.n ?? "",
        e: exported.e ?? "",
      },
    ],
  };
}

export function buildDiscoveryDocument(options: {
  issuer: string;
  jwksUri: string;
}): DiscoveryDocument {
  return {
    issuer: options.issuer,
    jwks_uri: options.jwksUri,
    id_token_signing_alg_values_supported: ["RS256"],
    subject_types_supported: ["public"],
    response_types_supported: ["id_token"],
  };
}
