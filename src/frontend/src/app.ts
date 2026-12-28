// REST-Vertrag I-1 des Frontends (rest.yaml): POST /api/calculation,
// GET /api/result und GET /api/history. Der Kern validiert vor dem
// Backend-Kontakt und bildet Fehler byte-genau auf das ErrorBody-Schema ab.
//
// TASK-26 ergänzt die optionale Auth-Abhängigkeit. Ohne sie gilt
// AUTH_MODE=off und alle bestehenden Routen verhalten sich unverändert. Mit
// mode "session" schützt eine Middleware die /api-Routen (Session-Cookie,
// CSRF-Double-Submit) und ergänzt Login, Logout, Session-Auskunft, JWKS und
// OIDC-Discovery.

import path from "node:path";
import express from "express";
import type { ErrorRequestHandler, Request } from "express";
import { createHash } from "node:crypto";
import type { KeyObject } from "node:crypto";
import type { ResultStore } from "./result-store.js";
import type { CalculationResult } from "./result-store.js";
import type { HistoryQuery, HistoryRepository } from "./history-repository.js";
import { GRPC_TIMEOUT_MS, withTimeout } from "./grpc-calculator.js";
import type { CalculationRequest, Calculator } from "./grpc-calculator.js";
import type { RateLimiter } from "./auth-rate-limit.js";
import type { SessionStore } from "./auth-session-store.js";
import { verifyPassword } from "./auth-password.js";
import { SCRYPT_N, SCRYPT_P, SCRYPT_R } from "./auth-scrypt-params.js";
import {
  CSRF_COOKIE,
  CSRF_HEADER,
  generateCsrfToken,
  verifyCsrfToken,
} from "./auth-csrf.js";
import { buildDiscoveryDocument, buildJwks } from "./auth-jwks.js";
import { createUserResultStore } from "./result-ownership.js";
import type { UserResultStore } from "./result-ownership.js";

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const HISTORY_PATH = "/api/history";
const SESSION_COOKIE = "session";
// RFC 6265bis: Der __Host-Präfix verlangt Secure, Path=/ und kein Domain.
// Nur mit secureCookies=true zulässig, sonst verwirft der Browser das Cookie.
const SECURE_SESSION_COOKIE = "__Host-session";
const SECURE_CSRF_COOKIE = "__Host-csrf";

const CALCULATION_FIELDS = new Set([
  "requestId",
  "operandA",
  "operandB",
  "operator",
]);

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "DELETE", "PATCH"]);

// Fester Dummy-Hash im echten scrypt-Format (16-Byte-Salt, 32-Byte-Digest):
// bei unbekanntem Nutzer wird trotzdem ein vollständiger scrypt-Vergleich
// gerechnet, damit die Antwortzeit die Existenz des Nutzers nicht verrät.
// Parameter kommen aus auth-scrypt-params, damit Dummy und echte Hashes immer
// denselben Aufwand haben; maxmem leitet verifyPassword selbst aus den im
// Hash gespeicherten Parametern ab. Kein scrypt-Lauf beim Start: Salt und
// Digest sind feste Nullbytes, der Vergleich schlägt ohnehin fehl.
export const DUMMY_PASSWORD_HASH = [
  "scrypt",
  SCRYPT_N,
  SCRYPT_R,
  SCRYPT_P,
  Buffer.alloc(16).toString("base64"),
  Buffer.alloc(32).toString("base64"),
].join("$");

// TASK-33: Der Username-Anteil des Rate-Limit-Schlüssels wird gehasht, damit
// ein beliebig langer Username den Limiter-Speicher nicht aufbläht. sha256
// kollidiert praktisch nicht, auch wenn sich die Namen nur am Ende unterscheiden.
export function userRateLimitKey(username: string): string {
  return `user:${createHash("sha256").update(username).digest("hex")}`;
}

export interface AuthUser {
  id: number;
  username: string;
  role: string;
}

export interface AuthUserRecord extends AuthUser {
  passwordHash: string;
}

export interface AuthUserRepository {
  findByUsername(username: string): Promise<AuthUserRecord | null>;
  findById?(id: number): Promise<AuthUser | null>;
}

export interface AuthDependencies {
  mode: "session";
  users: AuthUserRepository;
  sessions: SessionStore;
  rateLimiter: RateLimiter;
  issuer: string;
  publicKey: KeyObject | string;
  kid: string;
  secureCookies?: boolean;
  jwksUri?: string;
  signToken?: (input: { sub: string; jti: string }) => string;
}

interface AppDependencies {
  calculator: Calculator;
  history: HistoryRepository;
  store: ResultStore;
  publicDir?: string;
  auth?: AuthDependencies;
  userResults?: UserResultStore;
}

type ValidationResult =
  | { ok: true; request: CalculationRequest }
  | { ok: false; field: string; reason: string };

interface CookieOptions {
  httpOnly?: boolean;
  secure?: boolean;
  maxAge?: number;
}

function parseCookies(header: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (header === undefined) {
    return cookies;
  }
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) {
      continue;
    }
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (name !== "") {
      cookies[name] = value;
    }
  }
  return cookies;
}

function serializeCookie(
  name: string,
  value: string,
  options: CookieOptions = {}
): string {
  const parts = [`${name}=${value}`, "Path=/", "SameSite=Lax"];
  if (options.maxAge !== undefined) {
    parts.push(`Max-Age=${options.maxAge}`);
  }
  if (options.httpOnly === true) {
    parts.push("HttpOnly");
  }
  if (options.secure === true) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

// Login ist ein zustandsändernder POST: Ein fremder Origin darf keine Session
// für den Nutzer erzeugen (Login-CSRF). Fehlt Origin/Referer ganz (nicht-
// Browser-Client), wird der Request nicht blockiert.
function isSameOrigin(req: Request): boolean {
  const expected = `${req.protocol}://${req.get("host")}`;
  const origin = req.get("origin");
  if (origin !== undefined && origin !== "") {
    return origin === expected;
  }
  const referer = req.get("referer");
  if (referer !== undefined && referer !== "") {
    try {
      return new URL(referer).origin === expected;
    } catch {
      return false;
    }
  }
  return true;
}

export function createApp({
  calculator,
  history,
  store,
  publicDir,
  auth,
  userResults: injectedUserResults,
}: AppDependencies) {
  const app = express();
  app.use(express.json());

  const sessionMode = auth !== undefined && auth.mode === "session";
  const userResults = injectedUserResults ?? createUserResultStore();
  const requestUsers = new WeakMap<Request, number>();
  const userCache = new Map<number, AuthUser>();
  const secureCookies = auth?.secureCookies === true;
  const sessionCookieName = secureCookies
    ? SECURE_SESSION_COOKIE
    : SESSION_COOKIE;
  const csrfCookieName = secureCookies ? SECURE_CSRF_COOKIE : CSRF_COOKIE;

  if (sessionMode && auth !== undefined) {
    app.use((req, res, next) => {
      void (async () => {
        if (!req.path.startsWith("/api/") || req.path === "/api/login") {
          next();
          return;
        }
        const cookies = parseCookies(req.headers.cookie);
        const sessionValue = cookies[sessionCookieName];
        const session =
          sessionValue === undefined
            ? null
            : await auth.sessions.find(sessionValue);
        if (session === null) {
          res.status(401).json({ error: { code: "UNAUTHORIZED" } });
          return;
        }
        requestUsers.set(req, session.userId);
        if (STATE_CHANGING_METHODS.has(req.method)) {
          if (!verifyCsrfToken(cookies[csrfCookieName], req.get(CSRF_HEADER))) {
            res.status(403).json({ error: { code: "CSRF_INVALID" } });
            return;
          }
        }
        next();
      })().catch(next);
    });
  }

  async function resolveUser(userId: number): Promise<AuthUser | null> {
    const cached = userCache.get(userId);
    if (cached !== undefined) {
      return cached;
    }
    if (auth?.users.findById === undefined) {
      return null;
    }
    const found = await auth.users.findById(userId);
    if (found === null) {
      return null;
    }
    const user: AuthUser = {
      id: found.id,
      username: found.username,
      role: found.role,
    };
    userCache.set(userId, user);
    return user;
  }

  app.post("/api/login", async (req, res) => {
    if (!sessionMode || auth === undefined) {
      res.status(404).end();
      return;
    }
    if (!isSameOrigin(req)) {
      res.status(403).json({ error: { code: "ORIGIN_FORBIDDEN" } });
      return;
    }
    const ipKey = `ip:${req.ip ?? req.socket.remoteAddress ?? "unknown"}`;

    const body = req.body as Record<string, unknown> | undefined;
    const username =
      body !== undefined && typeof body.username === "string"
        ? body.username
        : "";
    const password =
      body !== undefined && typeof body.password === "string"
        ? body.password
        : "";
    const usernameKey = userRateLimitKey(username);

    // Username-Zähler (Konto-Sperre): vor der scrypt-Verifikation prüfen und
    // reservieren, damit parallele Anfragen nicht alle durchschlüpfen (TOCTOU).
    const usernameDecision = auth.rateLimiter.check(usernameKey);
    if (!usernameDecision.allowed) {
      res.status(429).json({ error: { code: "TOO_MANY_REQUESTS" } });
      return;
    }
    auth.rateLimiter.recordFailure(usernameKey);

    const record =
      username === "" ? null : await auth.users.findByUsername(username);
    // Auch bei unbekanntem Nutzer läuft scrypt gegen einen festen Dummy-Hash:
    // sonst verrät die Antwortzeit, ob der Nutzername existiert.
    const passwordMatches = await verifyPassword(
      password,
      record === null ? DUMMY_PASSWORD_HASH : record.passwordHash
    );
    const valid = record !== null && passwordMatches;

    if (!valid) {
      // IP-Zähler drosselt Fehlversuche, sperrt aber keinen gültigen Login:
      // Er wird nur im Fehlerpfad geprüft und nie durch einen Erfolg
      // zurückgesetzt. So bleibt eine IP-Sperre auch nach einem Login eines
      // anderen Nutzers bestehen.
      const ipDecision = auth.rateLimiter.check(ipKey);
      if (!ipDecision.allowed) {
        res.status(429).json({ error: { code: "TOO_MANY_REQUESTS" } });
        return;
      }
      auth.rateLimiter.recordFailure(ipKey);
      res.status(401).json({ error: { code: "INVALID_CREDENTIALS" } });
      return;
    }

    // Erfolg setzt nur den eigenen (Username-)Zähler zurück, nicht den IP-Zähler.
    auth.rateLimiter.recordSuccess(usernameKey);
    const sessionValue = await auth.sessions.create(record.id);
    const user: AuthUser = {
      id: record.id,
      username: record.username,
      role: record.role,
    };
    userCache.set(user.id, user);

    res.append(
      "Set-Cookie",
      serializeCookie(sessionCookieName, sessionValue, {
        httpOnly: true,
        secure: secureCookies,
      })
    );
    res.append(
      "Set-Cookie",
      serializeCookie(csrfCookieName, generateCsrfToken(), {
        secure: secureCookies,
      })
    );
    res.status(200).json(user);
  });

  app.post("/api/logout", async (req, res) => {
    if (!sessionMode || auth === undefined) {
      res.status(404).end();
      return;
    }
    const cookies = parseCookies(req.headers.cookie);
    const sessionValue = cookies[sessionCookieName];
    if (sessionValue !== undefined) {
      await auth.sessions.delete(sessionValue);
    }
    res.append(
      "Set-Cookie",
      serializeCookie(sessionCookieName, "", {
        httpOnly: true,
        secure: secureCookies,
        maxAge: 0,
      })
    );
    res.append(
      "Set-Cookie",
      serializeCookie(csrfCookieName, "", { secure: secureCookies, maxAge: 0 })
    );
    res.status(200).json({ status: "ok" });
  });

  app.get("/api/session", async (req, res) => {
    if (!sessionMode || auth === undefined) {
      res.status(404).end();
      return;
    }
    const userId = requestUsers.get(req);
    const user = userId === undefined ? null : await resolveUser(userId);
    if (user === null) {
      res.status(401).json({ error: { code: "UNAUTHORIZED" } });
      return;
    }
    res.status(200).json(user);
  });

  if (sessionMode && auth !== undefined) {
    app.get("/auth/jwks", (_req, res) => {
      res.status(200).json(buildJwks(auth.publicKey, auth.kid));
    });
    app.get("/.well-known/openid-configuration", (_req, res) => {
      res.status(200).json(
        buildDiscoveryDocument({
          issuer: auth.issuer,
          jwksUri: auth.jwksUri ?? `${auth.issuer}/auth/jwks`,
        })
      );
    });
  }

  app.post("/api/calculation", async (req, res) => {
    const validation = validateCalculationRequest(req.body);
    if (!validation.ok) {
      res.status(400).json({
        error: {
          code: "VALIDATION_FAILED",
          field: validation.field,
          reason: validation.reason,
        },
      });
      return;
    }

    const userId = requestUsers.get(req);
    if (userId !== undefined) {
      userResults.claim(validation.request.requestId, userId);
    }

    const baselineSeq = store.getLastSeq();
    const accessToken =
      userId === undefined
        ? undefined
        : auth?.signToken?.({
            sub: String(userId),
            jti: validation.request.requestId,
          });
    try {
      await withTimeout(
        accessToken === undefined
          ? calculator.calculate(validation.request)
          : calculator.calculate(validation.request, accessToken),
        GRPC_TIMEOUT_MS
      );
    } catch {
      res.status(502).json({ error: { code: "BACKEND_UNAVAILABLE" } });
      return;
    }

    res.status(202).json({
      status: "accepted",
      requestId: validation.request.requestId,
      baselineSeq,
    });
  });

  app.get("/api/result", (req, res) => {
    const userId = requestUsers.get(req);
    const latest: CalculationResult | null =
      userId === undefined ? store.getLatest() : userResults.getLatest(userId);
    if (latest === null) {
      res.status(204).end();
      return;
    }
    res.status(200).json(latest);
  });

  app.get(HISTORY_PATH, async (req, res) => {
    const beforeSeqRaw = req.query.beforeSeq;
    const userId = requestUsers.get(req);
    if (beforeSeqRaw !== undefined) {
      const beforeSeq = parseBeforeSeq(beforeSeqRaw);
      if (beforeSeq === null) {
        res.status(400).json({
          error: {
            code: "INVALID_QUERY",
            field: "beforeSeq",
            reason: "not_integer",
          },
        });
        return;
      }
      try {
        const query: HistoryQuery = {
          beforeSeq,
          limit: 10,
          // Off-Modus (keine Session) sieht nur anonyme Zeilen; im
          // Session-Modus ist userId durch die Middleware gesetzt.
          userId: userId ?? null,
        };
        const entries = await history.fetchPage(query);
        res.status(200).json({ entries });
      } catch {
        res.status(503).json({ error: { code: "HISTORY_UNAVAILABLE" } });
      }
      return;
    }

    try {
      const query: HistoryQuery = {
        limit: 10,
        userId: userId ?? null,
      };
      const entries = await history.fetchPage(query);
      res.status(200).json({ entries });
    } catch {
      res.status(503).json({ error: { code: "HISTORY_UNAVAILABLE" } });
    }
  });

  // Statische WebUI-Routen aus rest.yaml 87–123: GET / (text/html),
  // GET /app.js (application/javascript), GET /style.css (text/css).
  // Express liefert .js per Default als text/javascript; der Vertrag verlangt
  // application/javascript, deshalb wird der Content-Type hier überschrieben.
  // publicDir ist konfigurierbar, damit die Tests ihr Fixture injizieren
  // können und TASK-9 die echten Assets nachliefert.
  if (publicDir !== undefined) {
    app.use(
      express.static(path.resolve(publicDir), {
        setHeaders(res, filePath) {
          if (filePath.endsWith(".js")) {
            res.setHeader("Content-Type", "application/javascript");
          }
        },
      })
    );
  }

  const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
    if (
      err !== null &&
      typeof err === "object" &&
      "type" in err &&
      err.type === "entity.parse.failed"
    ) {
      res.status(400).json({
        error: {
          code: "VALIDATION_FAILED",
          field: "body",
          reason: "malformed_json",
        },
      });
      return;
    }
    next(err);
  };
  app.use(errorHandler);

  return app;
}

function validateCalculationRequest(body: unknown): ValidationResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, field: "body", reason: "malformed_json" };
  }
  const record = body as Record<string, unknown>;

  for (const key of Object.keys(record)) {
    if (!CALCULATION_FIELDS.has(key)) {
      return { ok: false, field: "body", reason: "unexpected_property" };
    }
  }

  const requestId = record.requestId;
  if (typeof requestId !== "string" || !UUID_V4_PATTERN.test(requestId)) {
    return { ok: false, field: "requestId", reason: "not_uuid" };
  }

  const operandA = record.operandA;
  if (operandA === undefined || operandA === "") {
    return { ok: false, field: "operandA", reason: "missing" };
  }
  if (typeof operandA !== "number" || !Number.isInteger(operandA)) {
    return { ok: false, field: "operandA", reason: "not_integer" };
  }
  if (operandA < 1 || operandA > 9999) {
    return { ok: false, field: "operandA", reason: "out_of_range" };
  }

  const operandB = record.operandB;
  if (operandB === undefined || operandB === "") {
    return { ok: false, field: "operandB", reason: "missing" };
  }
  if (typeof operandB !== "number" || !Number.isInteger(operandB)) {
    return { ok: false, field: "operandB", reason: "not_integer" };
  }
  if (operandB < 1 || operandB > 9999) {
    return { ok: false, field: "operandB", reason: "out_of_range" };
  }

  const operator = record.operator;
  if (operator === undefined || operator === "") {
    return { ok: false, field: "operator", reason: "missing" };
  }
  if (typeof operator !== "string") {
    return { ok: false, field: "operator", reason: "unknown_operator" };
  }
  if (
    operator !== "+" &&
    operator !== "-" &&
    operator !== "*" &&
    operator !== "/"
  ) {
    return { ok: false, field: "operator", reason: "unknown_operator" };
  }

  return { ok: true, request: { requestId, operandA, operandB, operator } };
}

function parseBeforeSeq(value: unknown): number | null {
  if (typeof value !== "string") {
    return null;
  }
  if (!/^\d+$/.test(value)) {
    return null;
  }
  return Number(value);
}
