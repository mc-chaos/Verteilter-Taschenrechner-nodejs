// TASK-65.1.2: Auth-Vertrag des Frontend (rest.yaml, ADR-012/ADR-017).
// Geprueft wird AUTH_MODE=off: Die Auth-Routen sind nicht montiert (404),
// die API kennt weder 401 noch 403. Die Session-Faelle sind als benannte
// Contract-Faelle (it.todo) strukturiert und werden in TASK-65.4.1/65.4.2
// ausimplementiert.
// RED: src/frontend/src/app.ts und src/frontend/src/result-store.ts fehlen.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CALC_INPUT } from "../helpers/fixtures.js";
import {
  backendFake,
  createResultStore,
  historyFake,
  postJson,
  startFrontend,
  type RunningFrontend,
} from "../helpers/harness.js";

describe("Auth-Routen mit AUTH_MODE=off (rest.yaml, ADR-012)", function () {
  let frontend: RunningFrontend;

  beforeEach(async () => {
    frontend = await startFrontend({
      calculate: backendFake().calculate,
      readHistory: historyFake([]).readHistory,
      resultStore: await createResultStore(),
      authMode: "off",
    });
  });

  afterEach(async () => {
    if (frontend) {
      await frontend.close();
    }
  });

  const unmounted: [string, string][] = [
    ["POST", "/api/login"],
    ["POST", "/api/logout"],
    ["GET", "/api/session"],
    ["GET", "/auth/jwks"],
    ["GET", "/.well-known/openid-configuration"],
  ];

  it.each(unmounted)("%s %s ist nicht montiert: 404", async (method, path) => {
    const res = await fetch(`${frontend.baseUrl}${path}`, { method });
    expect(res.status).toBe(404);
  });

  it("POST /api/calculation ohne Session/CSRF: 202 statt 401/403", async () => {
    const res = await postJson(
      frontend.baseUrl,
      "/api/calculation",
      JSON.stringify(CALC_INPUT)
    );
    expect(res.status).toBe(202);
  });

  it("GET /api/result ohne Session: kein 401", async () => {
    const res = await fetch(`${frontend.baseUrl}/api/result`);
    expect([200, 204]).toContain(res.status);
  });
});

describe("Auth-Routen mit AUTH_MODE=session (rest.yaml, ADR-012)", function () {
  it.todo(
    "POST /api/login 200: setzt session (HttpOnly, SameSite=Lax) und csrf"
  );
  it.todo(
    "POST /api/login 401 INVALID_CREDENTIALS: unbekannter Nutzer und falsches Passwort ununterscheidbar"
  );
  it.todo("POST /api/login 403 ORIGIN_FORBIDDEN: Cross-Origin-Login");
  it.todo("POST /api/login 429 TOO_MANY_REQUESTS: Rate-Limit");
  it.todo("POST /api/logout 200: loescht Session, beide Cookies Max-Age=0");
  it.todo("POST /api/logout 403 CSRF_INVALID: fehlender/falscher X-CSRF-Token");
  it.todo(
    "GET /api/session 200/401: Nutzer hinter der Session bzw. UNAUTHORIZED"
  );
  it.todo(
    "GET /auth/jwks 200: nur oeffentliche RSA-Parameter (n, e), RS256, kid"
  );
  it.todo("GET /.well-known/openid-configuration 200: issuer und jwks_uri");
  it.todo(
    "API ohne Session: 401 UNAUTHORIZED; state-changing POST ohne CSRF: 403 CSRF_INVALID"
  );
});
