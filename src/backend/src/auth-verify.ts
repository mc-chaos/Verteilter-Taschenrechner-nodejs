// Prüfung eingehender Access-Tokens im Backend (TASK-26): RS256-Signatur
// gegen den öffentlichen Schlüssel, aud, iss und exp mit 2 s Toleranz.
// Jede Ablehnung wirft einen Error; es gibt keinen Rückgabewert für ungültig.
import { createVerify, type KeyObject } from "node:crypto";

export interface AccessTokenClaims {
  iss: string;
  sub: string;
  aud: string;
  iat: number;
  exp: number;
  jti: string;
}

export interface VerifyOptions {
  publicKey: KeyObject | string;
  issuer: string;
  audience: string;
  now?: () => number;
  clockToleranceSeconds?: number;
}

interface JwtHeader {
  alg?: unknown;
}

function decodeSegment(segment: string): unknown {
  return JSON.parse(Buffer.from(segment, "base64url").toString("utf8"));
}

export function verifyJwt(
  compact: string | undefined | null,
  options: VerifyOptions
): AccessTokenClaims {
  if (compact === undefined || compact === null || compact === "") {
    throw new Error("Access-Token fehlt");
  }
  const segments = compact.split(".");
  if (segments.length !== 3) {
    throw new Error("Access-Token ist kein JWT");
  }
  const [headerSegment, payloadSegment, signatureSegment] = segments;
  if (signatureSegment === "") {
    throw new Error("Access-Token ist nicht signiert");
  }

  const header = decodeSegment(headerSegment) as JwtHeader;
  if (header === null || typeof header !== "object") {
    throw new Error("JWT-Header ist ungültig");
  }
  if (header.alg !== "RS256") {
    throw new Error("JWT-Algorithmus ist nicht RS256");
  }

  const verifier = createVerify("RSA-SHA256");
  verifier.update(`${headerSegment}.${payloadSegment}`);
  const validSignature = verifier.verify(
    options.publicKey,
    Buffer.from(signatureSegment, "base64url")
  );
  if (!validSignature) {
    throw new Error("JWT-Signatur ist ungültig");
  }

  const claims = decodeSegment(payloadSegment) as Record<string, unknown>;
  if (claims === null || typeof claims !== "object") {
    throw new Error("JWT-Claims sind ungültig");
  }

  if (claims.iss !== options.issuer) {
    throw new Error("JWT-Issuer ist ungültig");
  }
  if (claims.aud !== options.audience) {
    throw new Error("JWT-Audience ist ungültig");
  }

  const exp = claims.exp;
  if (typeof exp !== "number" || !Number.isFinite(exp)) {
    throw new Error("JWT-exp fehlt");
  }
  const now = options.now ? options.now() : Math.floor(Date.now() / 1000);
  const tolerance = options.clockToleranceSeconds ?? 2;
  if (now > exp + tolerance) {
    throw new Error("Access-Token ist abgelaufen");
  }

  return claims as unknown as AccessTokenClaims;
}
