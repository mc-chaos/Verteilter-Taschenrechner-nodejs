// TASK-65.4.1: Harness fuer die Auth-Vertragstests (docs/auth.md, ADR-013/
// ADR-014/ADR-017/ADR-018, rest.yaml). Kontrolliert ersetzte Infrastruktur
// (docs/testing.md): Nutzer- und Session-Store als Fakes, deterministische
// Uhr, RSA-Testschluessel und scrypt-Hashes mit kleinen Parametern (verify
// liest N/r/p aus dem Hash, auth.md §5). Keine echten Secrets: Schluessel
// werden zur Laufzeit per openssl erzeugt und bleiben unter tmp/ (gitignored),
// Passwoerter sind synthetisch.
import { spawnSync } from "node:child_process";
import * as crypto from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import * as http from "node:http";
import * as https from "node:https";
import type { IncomingHttpHeaders } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  AuthDeps,
  AuthUser,
  JwtOptions,
  SessionStore,
  TlsOptions,
} from "./contracts.js";
import { FIXED_NOW, REQUEST_ID } from "./fixtures.js";

export const TEST_KEY_ID = "test-key-1";
/** auth.md §9: JWT_ISSUER-Default bleibt trotz HTTPS http (Token-Identifier). */
export const DEFAULT_ISSUER = "http://localhost:8150";

const REPO_ROOT = fileURLToPath(new URL("../..", import.meta.url));

function runOpenssl(args: string[]): void {
  const result = spawnSync("openssl", args, { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`openssl fehlgeschlagen: ${result.stderr ?? ""}`);
  }
}

let keyPair: { signingPem: string; publicPem: string } | undefined;

/** RSA-Testschluessel (einmalig erzeugt, nie versioniert; Ablage tmp/). */
export function testKeyPair(): { signingPem: string; publicPem: string } {
  if (!keyPair) {
    const tmpRoot = join(REPO_ROOT, "tmp");
    mkdirSync(tmpRoot, { recursive: true });
    const dir = mkdtempSync(join(tmpRoot, "auth-keys-"));
    const signingPath = join(dir, "signing.pem");
    const publicPath = join(dir, "public.pem");
    runOpenssl([
      "genpkey",
      "-algorithm",
      "RSA",
      "-pkeyopt",
      "rsa_keygen_bits:2048",
      "-out",
      signingPath,
    ]);
    runOpenssl(["pkey", "-in", signingPath, "-pubout", "-out", publicPath]);
    keyPair = {
      signingPem: readFileSync(signingPath, "utf8"),
      publicPem: readFileSync(publicPath, "utf8"),
    };
  }
  return keyPair;
}

/**
 * Deterministischer scrypt-Hash im Format aus auth.md §5. Kleine N fuer
 * schnelle Tests; verifyPassword muss N/r/p aus dem Hash lesen (Bestand).
 */
export function makeScryptHash(
  password: string,
  N = 1024,
  salt: Buffer = Buffer.alloc(16, 7)
): string {
  const maxmem = 128 * N * 8 + 1024 * 1024;
  const digest = crypto.scryptSync(password, salt, 32, {
    N,
    r: 8,
    p: 1,
    maxmem,
  });
  return `scrypt$${N}$8$1$${salt.toString("base64")}$${digest.toString("base64")}`;
}

export const ALICE_PASS = "alice-passwort-123";
export const BOB_PASS = "bob-passwort-1234";

export function defaultUsers(): AuthUser[] {
  return [
    {
      id: 1,
      username: "alice",
      role: "admin",
      passwordHash: makeScryptHash(ALICE_PASS),
    },
    {
      id: 2,
      username: "bob",
      role: "user",
      passwordHash: makeScryptHash(BOB_PASS),
    },
  ];
}

export interface FakeClock {
  current: Date;
  advance(ms: number): void;
}

export interface AuthHarness {
  auth: AuthDeps;
  users: AuthUser[];
  /** tokenHash -> Session (roher Token wird nie gespeichert, auth.md §5). */
  sessions: Map<string, { userId: number; expiresAt: Date }>;
  created: { userId: number; tokenHash: string; expiresAt: Date }[];
  deletedTokenHashes: string[];
  deletedUserIds: number[];
  findUserCalls: string[];
  clock: FakeClock;
}

export interface AuthHarnessOptions {
  users?: AuthUser[];
  secureCookies?: boolean;
  sessionTtlMinutes?: number;
  jwt?: Partial<JwtOptions>;
}

/** Auth-Abhaengigkeiten als Fake: buchfuehrende Stores, feste Uhr, Testschluessel. */
export function authHarness(options: AuthHarnessOptions = {}): AuthHarness {
  const users = options.users ?? defaultUsers();
  const sessions = new Map<string, { userId: number; expiresAt: Date }>();
  const created: AuthHarness["created"] = [];
  const deletedTokenHashes: string[] = [];
  const deletedUserIds: number[] = [];
  const findUserCalls: string[] = [];
  const clock: FakeClock = {
    current: new Date(FIXED_NOW),
    advance(ms: number): void {
      this.current = new Date(this.current.getTime() + ms);
    },
  };
  const store: SessionStore = {
    create: async (session) => {
      created.push({ ...session, expiresAt: new Date(session.expiresAt) });
      sessions.set(session.tokenHash, {
        userId: session.userId,
        expiresAt: new Date(session.expiresAt),
      });
    },
    findByTokenHash: async (tokenHash) => sessions.get(tokenHash) ?? null,
    deleteByTokenHash: async (tokenHash) => {
      deletedTokenHashes.push(tokenHash);
      sessions.delete(tokenHash);
    },
    deleteByUserId: async (userId) => {
      deletedUserIds.push(userId);
      for (const [hash, session] of sessions) {
        if (session.userId === userId) {
          sessions.delete(hash);
        }
      }
    },
  };
  const jwt: JwtOptions = {
    signingKeyPem: testKeyPair().signingPem,
    keyId: TEST_KEY_ID,
    ...options.jwt,
  };
  const auth: AuthDeps = {
    findUser: async (username) => {
      findUserCalls.push(username);
      return users.find((u) => u.username === username) ?? null;
    },
    sessions: store,
    jwt,
    now: () => clock.current,
    secureCookies: options.secureCookies,
    sessionTtlMinutes: options.sessionTtlMinutes,
  };
  return {
    auth,
    users,
    sessions,
    created,
    deletedTokenHashes,
    deletedUserIds,
    findUserCalls,
    clock,
  };
}

export interface ParsedCookie {
  value: string;
  attrs: Record<string, string | true>;
}

/** Set-Cookie-Zeilen in Name -> Wert/Attribute zerlegen. */
export function parseSetCookies(res: Response): Map<string, ParsedCookie> {
  const out = new Map<string, ParsedCookie>();
  for (const line of res.headers.getSetCookie()) {
    const [pair, ...attrParts] = line.split(";");
    const eq = pair.indexOf("=");
    const name = pair.slice(0, eq).trim();
    const value = pair.slice(eq + 1).trim();
    const attrs: Record<string, string | true> = {};
    for (const part of attrParts) {
      const [key, ...rest] = part.trim().split("=");
      attrs[key.toLowerCase()] = rest.length > 0 ? rest.join("=") : true;
    }
    out.set(name, { value, attrs });
  }
  return out;
}

export function cookieValues(res: Response): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, cookie] of parseSetCookies(res)) {
    out[name] = cookie.value;
  }
  return out;
}

export function cookieHeader(cookies: Record<string, string>): string {
  return Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
}

/** Header fuer authentifizierte Anfragen: Cookie + optional X-CSRF-Token. */
export function authHeaders(
  cookies: Record<string, string>,
  csrfToken?: string
): Record<string, string> {
  const headers: Record<string, string> = { cookie: cookieHeader(cookies) };
  if (csrfToken !== undefined) {
    headers["x-csrf-token"] = csrfToken;
  }
  return headers;
}

/**
 * Login mit passendem Origin-Header (rest.yaml: Cross-Origin wird 403).
 * Das Verhalten ohne Origin ist nicht gepinnt; Erfolgspfade senden immer
 * einen passenden Origin.
 */
export function login(
  baseUrl: string,
  username: string,
  password: string,
  extraHeaders: Record<string, string> = {}
): Promise<Response> {
  return fetch(`${baseUrl}/api/login`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: new URL(baseUrl).origin,
      ...extraHeaders,
    },
    body: JSON.stringify({ username, password }),
  });
}

export interface LoggedIn {
  res: Response;
  cookies: Record<string, string>;
  csrf: string;
}

/** Erfolgreicher Login; liefert Cookies und CSRF-Token fuer Folgeaufrufe. */
export async function loginSession(
  baseUrl: string,
  username: string,
  password: string
): Promise<LoggedIn> {
  const res = await login(baseUrl, username, password);
  const cookies = cookieValues(res);
  const csrf = cookies.csrf ?? cookies["__Host-csrf"] ?? "";
  return { res, cookies, csrf };
}

export function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

/** RS256-JWT mit Testheader (typ at+jwt, kid) und beliebigen Claims. */
export function signTestJwt(
  claims: Record<string, unknown>,
  signingPem: string = testKeyPair().signingPem,
  headerOverrides: Record<string, unknown> = {}
): string {
  const header = {
    alg: "RS256",
    typ: "at+jwt",
    kid: TEST_KEY_ID,
    ...headerOverrides,
  };
  const signingInput = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(claims))}`;
  const signature = crypto.sign(
    "sha256",
    Buffer.from(signingInput),
    signingPem
  );
  return `${signingInput}.${signature.toString("base64url")}`;
}

export interface DecodedJwt {
  header: Record<string, unknown>;
  claims: Record<string, unknown>;
  signingInput: string;
  signature: Buffer;
}

export function decodeTestJwt(jwt: string): DecodedJwt {
  const [h, p, s] = jwt.split(".");
  return {
    header: JSON.parse(Buffer.from(h, "base64url").toString("utf8")) as Record<
      string,
      unknown
    >,
    claims: JSON.parse(Buffer.from(p, "base64url").toString("utf8")) as Record<
      string,
      unknown
    >,
    signingInput: `${h}.${p}`,
    signature: Buffer.from(s, "base64url"),
  };
}

export function verifyTestJwt(
  token: string,
  publicPem: string = testKeyPair().publicPem
): boolean {
  const { signingInput, signature } = decodeTestJwt(token);
  return crypto.verify(
    "sha256",
    Buffer.from(signingInput),
    publicPem,
    signature
  );
}

/** Gueltige Standard-Claims (auth.md §4, ADR-013) zur FIXED_NOW-Zeit. */
export function testClaims(
  overrides: Record<string, unknown> = {}
): Record<string, unknown> {
  const nowSec = Math.floor(FIXED_NOW.getTime() / 1000);
  return {
    iss: DEFAULT_ISSUER,
    sub: "1",
    aud: "backend",
    iat: nowSec,
    exp: nowSec + 60,
    jti: REQUEST_ID,
    ...overrides,
  };
}

export interface HttpResponse {
  status: number;
  headers: IncomingHttpHeaders;
  body: string;
}

/** HTTPS-Anfrage mit eigener CA (selbstsigniertes Entwicklungszertifikat). */
export function httpsJson(
  url: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    ca: string;
  }
): Promise<HttpResponse> {
  return new Promise<HttpResponse>((resolve, reject) => {
    const target = new URL(url);
    const req = https.request(
      {
        hostname: target.hostname,
        port: target.port,
        path: `${target.pathname}${target.search}`,
        method: options.method ?? "GET",
        headers: options.headers,
        ca: options.ca,
        servername: "localhost",
      },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk: string) => {
          body += chunk;
        });
        res.on("end", () => {
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body,
          });
        });
      }
    );
    req.on("error", reject);
    if (options.body !== undefined) {
      req.write(options.body);
    }
    req.end();
  });
}

/**
 * Plain-HTTP-Probe gegen einen TLS-Port (ADR-018: HTTP wird nicht akzeptiert).
 * responded=false heisst: keine brauchbare HTTP-Antwort (Fehler/Abbruch).
 */
export function plainHttpProbe(
  url: string
): Promise<{ responded: boolean; status?: number; error?: string }> {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve({ responded: true, status: res.statusCode });
    });
    req.on("error", (error) => {
      resolve({ responded: false, error: error.message });
    });
    req.setTimeout(3000, () => {
      req.destroy(new Error("timeout"));
    });
  });
}

/** Selbstsigniertes Entwicklungszertifikat (openssl) unter dir (tmp/). */
export function generateTlsCert(dir: string): TlsOptions {
  const keyPath = join(dir, "tls-key.pem");
  const certPath = join(dir, "tls-cert.pem");
  runOpenssl([
    "req",
    "-x509",
    "-newkey",
    "rsa:2048",
    "-keyout",
    keyPath,
    "-out",
    certPath,
    "-days",
    "2",
    "-nodes",
    "-subj",
    "/CN=localhost",
    "-addext",
    "subjectAltName=DNS:localhost,IP:127.0.0.1",
  ]);
  return {
    certPem: readFileSync(certPath, "utf8"),
    keyPem: readFileSync(keyPath, "utf8"),
  };
}
