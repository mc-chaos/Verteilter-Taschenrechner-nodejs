// TASK-65.4.2: Bearer-JWT-Pruefung des Backend (auth.md §4, ADR-013,
// database.md §6). RS256 mit Header typ at+jwt; Claims iss, sub, aud
// (Default "backend"), iat, exp, jti. Geprueft werden Signatur, alg (nur
// RS256), kid, typ, aud, iss, iat/nbf mit einer Toleranz von 2 s, exp sowie
// eine Lebensdauer-Obergrenze (< 24 h). Reject bei fehlendem/ungueltigem
// Token; der gRPC-Server mappt das auf UNAUTHENTICATED (401).
import * as crypto from "node:crypto";

export interface TokenVerifierOptions {
  publicKeyPem: string;
  keyId: string;
  issuer: string;
  audience?: string;
  now?: () => Date;
}

export interface VerifiedClaims {
  userId: number;
  requestId: string;
}

/** iat/nbf-Toleranz in Sekunden (ADR-013: < 2 s). */
const CLOCK_SKEW_SECONDS = 2;
/** Lebensdauer-Obergrenze in Sekunden (auth.md §4: unter 24 h). */
const MAX_LIFETIME_SECONDS = 24 * 60 * 60;

interface JwtHeader {
  alg?: unknown;
  typ?: unknown;
  kid?: unknown;
}

interface JwtClaims {
  iss?: unknown;
  sub?: unknown;
  aud?: unknown;
  iat?: unknown;
  exp?: unknown;
  jti?: unknown;
  nbf?: unknown;
}

function decodePart(part: string): Buffer {
  return Buffer.from(part, "base64url");
}

export async function verifyBearerToken(
  authorization: string | undefined,
  options: TokenVerifierOptions
): Promise<VerifiedClaims> {
  if (typeof authorization !== "string") {
    throw new Error("missing authorization header");
  }
  const match = /^Bearer\s+(\S+)$/.exec(authorization.trim());
  if (!match) {
    throw new Error("malformed authorization header");
  }
  const jwt = match[1];
  const parts = jwt.split(".");
  if (parts.length !== 3) {
    throw new Error("malformed token");
  }
  const [headerPart, payloadPart, signaturePart] = parts;

  let header: JwtHeader;
  let claims: JwtClaims;
  try {
    header = JSON.parse(decodePart(headerPart).toString("utf8")) as JwtHeader;
    claims = JSON.parse(decodePart(payloadPart).toString("utf8")) as JwtClaims;
  } catch {
    throw new Error("malformed token");
  }

  if (header.alg !== "RS256") {
    throw new Error("unsupported algorithm");
  }
  if (header.typ !== "at+jwt") {
    throw new Error("unexpected token type");
  }
  if (header.kid !== options.keyId) {
    throw new Error("unknown key id");
  }

  const signingInput = `${headerPart}.${payloadPart}`;
  const valid = crypto.verify(
    "sha256",
    Buffer.from(signingInput),
    options.publicKeyPem,
    decodePart(signaturePart)
  );
  if (!valid) {
    throw new Error("invalid signature");
  }

  if (claims.iss !== options.issuer) {
    throw new Error("unexpected issuer");
  }
  if (claims.aud !== (options.audience ?? "backend")) {
    throw new Error("unexpected audience");
  }

  const iat = claims.iat;
  const exp = claims.exp;
  if (typeof iat !== "number" || typeof exp !== "number") {
    throw new Error("missing iat/exp");
  }
  const now = (options.now ?? (() => new Date()))().getTime() / 1000;
  if (exp <= now) {
    throw new Error("token expired");
  }
  if (exp - iat >= MAX_LIFETIME_SECONDS) {
    throw new Error("token lifetime exceeds limit");
  }
  if (iat > now + CLOCK_SKEW_SECONDS) {
    throw new Error("token not yet valid");
  }
  if (typeof claims.nbf === "number" && claims.nbf > now + CLOCK_SKEW_SECONDS) {
    throw new Error("token not yet valid");
  }

  const sub = claims.sub;
  if (typeof sub !== "string" && typeof sub !== "number") {
    throw new Error("missing subject");
  }
  const userId = Number(sub);
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new Error("invalid subject");
  }
  const requestId = claims.jti;
  if (typeof requestId !== "string" || requestId.length === 0) {
    throw new Error("missing request id");
  }
  return { userId, requestId };
}
