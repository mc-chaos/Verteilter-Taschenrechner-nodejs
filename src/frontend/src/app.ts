// TASK-65.3.2: Frontend-Service (rest.yaml I-1, ADR-016/ADR-018).
// Express-App mit den statischen WebUI-Routen, POST /api/calculation,
// GET /api/result und dem Verlaufs-Endpunkt. Ergebnis ausschliesslich ueber
// MQTT -> Polling; die REST-Berechnung-Antwort traegt nie ein Ergebnis
// (FR-06). AUTH_MODE=off: Auth-Routen sind nicht montiert (404).
//
// TASK-65.4.2: AUTH_MODE=session montiert Login/Logout/Session, CSRF
// (Double-Submit X-CSRF-Token, Origin-Pruefung beim Login), Sessions mit
// HttpOnly/SameSite=Lax/Path=/, optional __Host-/Secure, JWKS/OpenID-
// Discovery und stellt dem Backend pro gRPC-Aufruf ein frisches RS256-JWT
// aus. Per-User-Ergebnis und -Historie (auth.md §6, database.md §4).
//
// F1 (Paladin-Review): createFrontendApp trennt den Test-HTTP-Modus
// (listen(0) -> http://localhost:<port>) sauber vom Produktionsmodus.
// createFrontendHttpsApp startet einen TLS-Server mit cert/key (zwingend,
// kein Insecure-Fallback). createFrontendApp spricht HTTPS, wenn deps.tls
// gesetzt ist (ADR-018), sonst HTTP auf ephemeralen Ports.
import { createHash, createPublicKey, randomBytes, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import {
  createServer as createHttpsServer,
  type Server as HttpsServer,
} from "node:https";
import { fileURLToPath } from "node:url";
import express, { type Express, type Request, type Response } from "express";
import { verifyPassword } from "./auth-password.js";
import { createRateLimiter } from "./auth-rate-limit.js";
import type {
  AuthDeps,
  CalculationInput,
  FrontendApp,
  FrontendDeps,
  Operator,
} from "./types.js";

const PUBLIC_DIR = fileURLToPath(new URL("../public", import.meta.url));

// UUID v4, Kleinbuchstaben (Muster aus rest.yaml CalculationRequest).
const UUID_V4_LOWER =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
// beforeSeq muss eine nicht-negative ganze Zahl sein (rest.yaml:306 + 313).
const NON_NEGATIVE_INTEGER = /^\d+$/;

const OPERATORS: ReadonlySet<string> = new Set(["+", "-", "*", "/"]);

// auth.md §9: JWT_ISSUER-Default bleibt trotz HTTPS http (Token-Identifier).
const DEFAULT_ISSUER = "http://localhost:8150";
const DEFAULT_SESSION_TTL_MINUTES = 480;
const DEFAULT_JWT_TTL_SECONDS = 60;

interface ErrorDetail {
  code: string;
  field?: string;
  reason?: string;
}

interface ValidationResult {
  ok: true;
  input: CalculationInput;
}
interface ValidationFailure {
  ok: false;
  error: ErrorDetail;
}

function errorBody(error: ErrorDetail): { error: ErrorDetail } {
  return { error };
}

function sendJsonError(
  res: Response,
  status: number,
  error: ErrorDetail
): void {
  res.status(status).json(errorBody(error));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidOperand(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 9999
  );
}

function validateCalculation(
  body: unknown
): ValidationResult | ValidationFailure {
  if (!isPlainObject(body)) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "body",
        reason: "malformed_json",
      },
    };
  }

  // additionalProperties: false (rest.yaml CalculationRequest).
  for (const key of Object.keys(body)) {
    if (!["requestId", "operandA", "operandB", "operator"].includes(key)) {
      return {
        ok: false,
        error: {
          code: "VALIDATION_FAILED",
          field: "body",
          reason: "unexpected_property",
        },
      };
    }
  }

  const requestId = body.requestId;
  if (typeof requestId !== "string" || !UUID_V4_LOWER.test(requestId)) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "requestId",
        reason: "not_uuid",
      },
    };
  }

  const operandA = body.operandA;
  if (operandA === undefined) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "operandA",
        reason: "missing",
      },
    };
  }
  if (!isValidOperand(operandA)) {
    if (typeof operandA !== "number" || !Number.isInteger(operandA)) {
      return {
        ok: false,
        error: {
          code: "VALIDATION_FAILED",
          field: "operandA",
          reason: "not_integer",
        },
      };
    }
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "operandA",
        reason: "out_of_range",
      },
    };
  }

  const operandB = body.operandB;
  if (operandB === undefined) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "operandB",
        reason: "missing",
      },
    };
  }
  if (!isValidOperand(operandB)) {
    if (typeof operandB !== "number" || !Number.isInteger(operandB)) {
      return {
        ok: false,
        error: {
          code: "VALIDATION_FAILED",
          field: "operandB",
          reason: "not_integer",
        },
      };
    }
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "operandB",
        reason: "out_of_range",
      },
    };
  }

  const operator = body.operator;
  if (operator === undefined) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "operator",
        reason: "missing",
      },
    };
  }
  if (typeof operator !== "string" || !OPERATORS.has(operator)) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "operator",
        reason: "unknown_operator",
      },
    };
  }

  return {
    ok: true,
    input: {
      requestId,
      operandA,
      operandB,
      operator: operator as Operator,
    },
  };
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

function sha256Hex(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

function parseCookies(header: string | undefined): Map<string, string> {
  const out = new Map<string, string>();
  if (typeof header !== "string") {
    return out;
  }
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) {
      continue;
    }
    const name = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (name.length > 0) {
      out.set(name, value);
    }
  }
  return out;
}

/** RS256-JWT pro gRPC-Aufruf (auth.md §4, ADR-013). */
function signBearerJwt(
  auth: AuthDeps,
  userId: number,
  requestId: string
): string {
  const ttlSeconds = auth.jwt.ttlSeconds ?? DEFAULT_JWT_TTL_SECONDS;
  const iat = Math.floor(auth.now().getTime() / 1000);
  const header = { alg: "RS256", typ: "at+jwt", kid: auth.jwt.keyId };
  const claims = {
    iss: auth.jwt.issuer ?? DEFAULT_ISSUER,
    sub: String(userId),
    aud: "backend",
    iat,
    exp: iat + ttlSeconds,
    jti: requestId,
  };
  const signingInput = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(claims))}`;
  const signature = sign(
    "sha256",
    Buffer.from(signingInput),
    auth.jwt.signingKeyPem
  );
  return `${signingInput}.${signature.toString("base64url")}`;
}

function buildApp(deps: FrontendDeps): Express {
  const app = express();

  // Roh-Body als Text, damit malformed_json kontrolliert gemeldet wird
  // (statt des Express-Default-Fehlers).
  app.use(express.text({ type: "application/json" }));

  const indexHtml = readFileSync(`${PUBLIC_DIR}/index.html`, "utf8");
  const appJs = readFileSync(`${PUBLIC_DIR}/app.js`, "utf8");
  const styleCss = readFileSync(`${PUBLIC_DIR}/style.css`, "utf8");

  app.get("/", (_req, res) => {
    res.type("html").send(indexHtml);
  });
  app.get("/app.js", (_req, res) => {
    res.type("application/javascript").send(appJs);
  });
  app.get("/style.css", (_req, res) => {
    res.type("css").send(styleCss);
  });

  const sessionMode = deps.authMode === "session";
  const auth = sessionMode ? deps.auth : undefined;
  const scheme = deps.tls ? "https" : "http";
  // requestId -> userId im Session-Modus (auth.md §6: Ergebniszuordnung).
  const resultOwners = new Map<string, number>();

  async function handleCalculationSubmission(
    req: Request,
    res: Response,
    userId: number | undefined
  ): Promise<void> {
    const raw = typeof req.body === "string" ? req.body : "";
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      sendJsonError(res, 400, {
        code: "VALIDATION_FAILED",
        field: "body",
        reason: "malformed_json",
      });
      return;
    }

    const validated = validateCalculation(parsed);
    if (!validated.ok) {
      sendJsonError(res, 400, validated.error);
      return;
    }

    // baselineSeq wird VOR dem Dispatch erfasst (Devil D-01 case A).
    const baselineSeq = deps.resultStore.lastSeq();
    try {
      if (userId !== undefined && auth) {
        resultOwners.set(validated.input.requestId, userId);
        const jwt = signBearerJwt(auth, userId, validated.input.requestId);
        await deps.calculate(validated.input, { bearerToken: jwt });
      } else {
        await deps.calculate(validated.input);
      }
    } catch {
      sendJsonError(res, 502, { code: "BACKEND_UNAVAILABLE" });
      return;
    }
    res.status(202).json({
      status: "accepted",
      requestId: validated.input.requestId,
      baselineSeq,
    });
  }

  async function handleHistoryGet(
    req: Request,
    res: Response,
    userId: number | undefined
  ): Promise<void> {
    const raw = req.query.beforeSeq;
    let beforeSeq: number | undefined;
    if (raw !== undefined) {
      if (typeof raw !== "string" || !NON_NEGATIVE_INTEGER.test(raw)) {
        sendJsonError(res, 400, {
          code: "INVALID_QUERY",
          field: "beforeSeq",
          reason: "not_integer",
        });
        return;
      }
      beforeSeq = Number(raw);
    }
    try {
      const entries =
        userId !== undefined
          ? await deps.readHistory(beforeSeq, userId)
          : await deps.readHistory(beforeSeq);
      res.status(200).json({ entries });
    } catch {
      sendJsonError(res, 503, { code: "HISTORY_UNAVAILABLE" });
    }
  }

  if (sessionMode && auth) {
    const secureCookies = auth.secureCookies ?? false;
    const sessionTtlMinutes =
      auth.sessionTtlMinutes ?? DEFAULT_SESSION_TTL_MINUTES;
    const jwtIssuer = auth.jwt.issuer ?? DEFAULT_ISSUER;

    const rateLimiter = createRateLimiter({ now: () => auth.now() });
    const usersById = new Map<
      number,
      { id: number; username: string; role: "user" | "admin" }
    >();

    const cookieNames = (): { session: string; csrf: string } => ({
      session: secureCookies ? "__Host-session" : "session",
      csrf: secureCookies ? "__Host-csrf" : "csrf",
    });

    function sessionTokenFrom(req: Request): string | undefined {
      const sessionWert = parseCookies(req.headers.cookie).get(
        cookieNames().session
      );
      return typeof sessionWert === "string" && sessionWert.length > 0
        ? sessionWert
        : undefined;
    }

    async function authenticate(req: Request): Promise<number | null> {
      const sessionWert = sessionTokenFrom(req);
      if (sessionWert === undefined || !auth) {
        return null;
      }
      const session = await auth.sessions.findByTokenHash(
        sha256Hex(sessionWert)
      );
      if (!session || session.expiresAt.getTime() <= auth.now().getTime()) {
        return null;
      }
      return session.userId;
    }

    function csrfValid(req: Request): boolean {
      const cookie = parseCookies(req.headers.cookie).get(cookieNames().csrf);
      const header = req.headers["x-csrf-token"];
      return (
        typeof cookie === "string" &&
        cookie.length > 0 &&
        typeof header === "string" &&
        header.length > 0 &&
        header === cookie
      );
    }

    function clientIp(req: Request): string {
      return req.ip || req.socket.remoteAddress || "unknown";
    }

    function originAllowed(origin: string, host: string | undefined): boolean {
      try {
        return new URL(origin).host === host;
      } catch {
        return false;
      }
    }

    function setAuthCookies(
      res: Response,
      sessionWert: string,
      csrf: string
    ): void {
      const names = cookieNames();
      const sessionAttrs = [
        `${names.session}=${sessionWert}`,
        "Path=/",
        "HttpOnly",
        "SameSite=Lax",
      ];
      if (secureCookies) {
        sessionAttrs.push("Secure");
      }
      res.append("Set-Cookie", sessionAttrs.join("; "));
      const csrfAttrs = [`${names.csrf}=${csrf}`, "Path=/"];
      if (secureCookies) {
        csrfAttrs.push("Secure");
      }
      res.append("Set-Cookie", csrfAttrs.join("; "));
    }

    function clearCookies(res: Response): void {
      const names = cookieNames();
      const sessionAttrs = [
        `${names.session}=`,
        "Max-Age=0",
        "Path=/",
        "HttpOnly",
        "SameSite=Lax",
      ];
      if (secureCookies) {
        sessionAttrs.push("Secure");
      }
      res.append("Set-Cookie", sessionAttrs.join("; "));
      const csrfAttrs = [`${names.csrf}=`, "Max-Age=0", "Path=/"];
      if (secureCookies) {
        csrfAttrs.push("Secure");
      }
      res.append("Set-Cookie", csrfAttrs.join("; "));
    }

    app.get("/auth/jwks", function (_req, res) {
      const jwk = createPublicKey(auth.jwt.signingKeyPem).export({
        format: "jwk",
      });
      res.status(200).json({
        keys: [
          {
            kty: "RSA",
            use: "sig",
            alg: "RS256",
            kid: auth.jwt.keyId,
            n: jwk.n,
            e: jwk.e,
          },
        ],
      });
    });

    app.get("/.well-known/openid-configuration", function (req, res) {
      const jwksUri = `${scheme}://${req.headers.host}/auth/jwks`;
      res.status(200).json({ issuer: jwtIssuer, jwks_uri: jwksUri });
    });

    app.post("/api/login", async (req, res) => {
      const origin = req.headers.origin;
      if (origin !== undefined && !originAllowed(origin, req.headers.host)) {
        sendJsonError(res, 403, { code: "ORIGIN_FORBIDDEN" });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(typeof req.body === "string" ? req.body : "");
      } catch {
        parsed = {};
      }
      const username =
        isPlainObject(parsed) && typeof parsed.username === "string"
          ? parsed.username
          : "";
      const password =
        isPlainObject(parsed) && typeof parsed.password === "string"
          ? parsed.password
          : "";

      const userKey = `user:${sha256Hex(username)}`;
      if (rateLimiter.isBlocked(userKey)) {
        sendJsonError(res, 429, { code: "TOO_MANY_REQUESTS" });
        return;
      }
      rateLimiter.recordFailure(userKey);

      const user = await auth.findUser(username);
      if (!user || !(await verifyPassword(password, user.passwordHash))) {
        const ipKey = `ip:${clientIp(req)}`;
        if (rateLimiter.isBlocked(ipKey)) {
          sendJsonError(res, 429, { code: "TOO_MANY_REQUESTS" });
          return;
        }
        rateLimiter.recordFailure(ipKey);
        sendJsonError(res, 401, { code: "INVALID_CREDENTIALS" });
        return;
      }
      rateLimiter.reset(userKey);

      await auth.sessions.deleteByUserId(user.id);
      const sessionWert = randomBytes(32).toString("base64url");
      const csrf = randomBytes(32).toString("base64url");
      const tokenHash = sha256Hex(sessionWert);
      const expiresAt = new Date(
        auth.now().getTime() + sessionTtlMinutes * 60 * 1000
      );
      await auth.sessions.create({ userId: user.id, tokenHash, expiresAt });
      usersById.set(user.id, {
        id: user.id,
        username: user.username,
        role: user.role,
      });
      setAuthCookies(res, sessionWert, csrf);
      res
        .status(200)
        .json({ id: user.id, username: user.username, role: user.role });
    });

    app.post("/api/logout", async (req, res) => {
      const sessionWert = sessionTokenFrom(req);
      if (sessionWert === undefined) {
        sendJsonError(res, 401, { code: "UNAUTHORIZED" });
        return;
      }
      const tokenHash = sha256Hex(sessionWert);
      const session = await auth.sessions.findByTokenHash(tokenHash);
      if (!session || session.expiresAt.getTime() <= auth.now().getTime()) {
        sendJsonError(res, 401, { code: "UNAUTHORIZED" });
        return;
      }
      if (!csrfValid(req)) {
        sendJsonError(res, 403, { code: "CSRF_INVALID" });
        return;
      }
      await auth.sessions.deleteByTokenHash(tokenHash);
      clearCookies(res);
      res.status(200).json({ status: "ok" });
    });

    app.get("/api/session", async (req, res) => {
      const userId = await authenticate(req);
      if (userId === null) {
        sendJsonError(res, 401, { code: "UNAUTHORIZED" });
        return;
      }
      const user = usersById.get(userId);
      if (!user) {
        sendJsonError(res, 401, { code: "UNAUTHORIZED" });
        return;
      }
      res.status(200).json(user);
    });

    app.post("/api/calculation", async (req, res) => {
      const userId = await authenticate(req);
      if (userId === null) {
        sendJsonError(res, 401, { code: "UNAUTHORIZED" });
        return;
      }
      if (!csrfValid(req)) {
        sendJsonError(res, 403, { code: "CSRF_INVALID" });
        return;
      }
      await handleCalculationSubmission(req, res, userId);
    });

    app.get("/api/result", async (req, res) => {
      const userId = await authenticate(req);
      if (userId === null) {
        sendJsonError(res, 401, { code: "UNAUTHORIZED" });
        return;
      }
      const latest = deps.resultStore.latest();
      if (latest !== null && resultOwners.get(latest.requestId) === userId) {
        res.status(200).json(latest);
      } else {
        res.status(204).end();
      }
    });

    app.get("/api/history", async function (req, res) {
      const userId = await authenticate(req);
      if (userId === null) {
        sendJsonError(res, 401, { code: "UNAUTHORIZED" });
        return;
      }
      await handleHistoryGet(req, res, userId);
    });
  } else {
    app.post("/api/calculation", async (req, res) => {
      await handleCalculationSubmission(req, res, undefined);
    });

    app.get("/api/result", function (_req, res) {
      const latest = deps.resultStore.latest();
      if (latest === null) {
        res.status(204).end();
        return;
      }
      res.status(200).json(latest);
    });

    app.get("/api/history", async function (req, res) {
      await handleHistoryGet(req, res, undefined);
    });
  }

  // AUTH_MODE=off: Auth-Routen sind nicht montiert. Express antwortet 404.
  return app;
}

/** Test-/Entwicklungsmodus: bindet einen HTTP- (oder TLS-) Server an 127.0.0.1. */
export function createFrontendApp(deps: FrontendDeps): FrontendApp {
  const app = buildApp(deps);
  let server: Server | HttpsServer | undefined;

  function listen(port: number): Promise<number> {
    return new Promise<number>((resolve, reject) => {
      const srv = deps.tls
        ? createHttpsServer(
            { cert: deps.tls.certPem, key: deps.tls.keyPem },
            app
          )
        : createServer(app);
      server = srv;
      srv.once("error", reject);
      srv.listen(port, "127.0.0.1", () => {
        const address = srv.address();
        resolve(address && typeof address === "object" ? address.port : port);
      });
    });
  }

  return {
    listen,
    close(): Promise<void> {
      return new Promise<void>((resolve) => {
        if (!server) {
          resolve();
          return;
        }
        const srv = server;
        server = undefined;
        srv.close(() => resolve());
        srv.closeAllConnections();
      });
    },
  };
}

export interface FrontendTlsOptions {
  cert: string | Buffer;
  key: string | Buffer;
}

/**
 * Produktionsmodus (ADR-016/ADR-018): Express-HTTPS. Der Aufrufer uebergibt
 * Zertifikat und privaten Schluessel (im Betrieb aus den TLS-Pfadvariablen
 * gelesen). Nutzt denselben Routen-Baum wie createFrontendApp, startet aber
 * einen TLS-Server — kein HTTP-Testpfad, kein Insecure-Fallback.
 */
export function createFrontendHttpsApp(
  deps: FrontendDeps,
  tls: FrontendTlsOptions
): FrontendApp {
  const app = buildApp(deps);
  const { cert, key } = tls;
  let server: HttpsServer | undefined;

  function listen(port: number): Promise<number> {
    return new Promise<number>((resolve, reject) => {
      const srv = createHttpsServer({ cert, key }, app);
      server = srv;
      srv.once("error", reject);
      srv.listen(port, "127.0.0.1", () => {
        const address = srv.address();
        resolve(address && typeof address === "object" ? address.port : port);
      });
    });
  }

  return {
    listen,
    close(): Promise<void> {
      return new Promise<void>((resolve) => {
        if (!server) {
          resolve();
          return;
        }
        const srv = server;
        server = undefined;
        srv.close(() => resolve());
        srv.closeAllConnections();
      });
    },
  };
}
