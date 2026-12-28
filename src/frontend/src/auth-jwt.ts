// Ausstellen der Access-Tokens (TASK-26): RS256-signierte JWTs mit dem
// Header {alg, typ: "at+jwt", kid} und den Claims iss, sub, aud, iat, exp
// und jti. Pro Backend-Aufruf wird ein frisches Token erzeugt.
import { sign, type KeyObject } from "node:crypto";

export interface JwtSignerOptions {
  signingKey: string | Buffer | KeyObject;
  kid: string;
  issuer: string;
  audience: string;
  ttlSeconds?: number;
  now?: () => number;
}

export interface JwtInput {
  sub: string;
  jti: string;
}

export type JwtSigner = (input: JwtInput) => string;

function base64url(value: string | Buffer): string {
  return Buffer.from(value).toString("base64url");
}

export function createJwtSigner(options: JwtSignerOptions): JwtSigner {
  const {
    signingKey,
    kid,
    issuer,
    audience,
    ttlSeconds = 60,
    now = () => Math.floor(Date.now() / 1000),
  } = options;

  return ({ sub, jti }: JwtInput): string => {
    const iat = now();
    const header = base64url(
      JSON.stringify({ alg: "RS256", typ: "at+jwt", kid })
    );
    const payload = base64url(
      JSON.stringify({
        iss: issuer,
        sub,
        aud: audience,
        iat,
        exp: iat + ttlSeconds,
        jti,
      })
    );
    const signingInput = `${header}.${payload}`;
    const signature = sign("RSA-SHA256", Buffer.from(signingInput), signingKey);
    return `${signingInput}.${base64url(signature)}`;
  };
}
