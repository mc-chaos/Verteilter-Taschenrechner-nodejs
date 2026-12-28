// TASK-65.4.1: HTTPS/TLS-Vertrag der WebUI (ADR-018, ADR-016, rest.yaml
// servers https://localhost:8150). Produktionsmodus mit TLS-Material spricht
// ausschliesslich HTTPS (Plain-HTTP wird nicht akzeptiert); der Testmodus
// ohne TLS erlaubt HTTP auf ephemeralen Ports (ADR-010-Harness). Der feste
// Port 8150 wird in den Betriebstests (tests/ops) gegen run.sh gepinnt.
// RED: src/frontend/src/app.ts und src/frontend/src/result-store.ts fehlen
// (TASK-65.3.2); TLS-Verdrahtung folgt in TASK-65.4.2.
import { mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type { TlsOptions } from "../helpers/contracts.js";
import { CALC_INPUT, REQUEST_ID } from "../helpers/fixtures.js";
import {
  backendFake,
  createResultStore,
  historyFake,
  startFrontend,
  type RunningFrontend,
} from "../helpers/harness.js";
import {
  authHarness,
  generateTlsCert,
  httpsJson,
  plainHttpProbe,
} from "../helpers/auth.js";

const REPO_ROOT = fileURLToPath(new URL("../..", import.meta.url));

describe("HTTPS/TLS der WebUI (ADR-018, RED)", function () {
  let tls: TlsOptions;
  let frontend: RunningFrontend | undefined;

  beforeAll(async () => {
    const dir = mkdtempSync(join(REPO_ROOT, "tmp", "rest-tls-"));
    tls = generateTlsCert(dir);
  }, 30000);

  afterEach(async () => {
    if (frontend) {
      await frontend.close();
      frontend = undefined;
    }
  });

  async function startTls(): Promise<RunningFrontend> {
    frontend = await startFrontend({
      calculate: backendFake().calculate,
      readHistory: historyFake([]).readHistory,
      resultStore: await createResultStore(),
      authMode: "off",
      tls,
    });
    return frontend;
  }

  it("mit TLS-Material: REST laeuft ueber HTTPS (GET /api/result)", async () => {
    const f = await startTls();
    expect(f.baseUrl.startsWith("https://")).toBe(true);
    const res = await httpsJson(`${f.baseUrl}/api/result`, { ca: tls.certPem });
    expect([200, 204]).toContain(res.status);
  });

  it("mit TLS-Material: POST /api/calculation ueber HTTPS liefert 202", async () => {
    const f = await startTls();
    const res = await httpsJson(`${f.baseUrl}/api/calculation`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(CALC_INPUT),
      ca: tls.certPem,
    });
    expect(res.status).toBe(202);
    expect(JSON.parse(res.body)).toEqual({
      status: "accepted",
      requestId: REQUEST_ID,
      baselineSeq: 0,
    });
  });

  it("ADR-018: Plain-HTTP auf dem TLS-Port wird nicht akzeptiert", async () => {
    const f = await startTls();
    const httpUrl = f.baseUrl.replace(/^https:/, "http:");
    const probe = await plainHttpProbe(`${httpUrl}/api/result`);
    expect(probe.responded).toBe(false);
  });

  it("Testmodus ohne TLS: HTTP auf ephemeralen Port bleibt moeglich", async () => {
    frontend = await startFrontend({
      calculate: backendFake().calculate,
      readHistory: historyFake([]).readHistory,
      resultStore: await createResultStore(),
      authMode: "off",
    });
    expect(frontend.baseUrl.startsWith("http://")).toBe(true);
    const port = Number(new URL(frontend.baseUrl).port);
    expect(port).toBeGreaterThan(0);
    const res = await fetch(`${frontend.baseUrl}/api/result`);
    expect([200, 204]).toContain(res.status);
  });

  it("Auth-Pflicht gilt auch ueber HTTPS: ohne Session 401 UNAUTHORIZED", async () => {
    const harness = authHarness();
    frontend = await startFrontend({
      calculate: backendFake().calculate,
      readHistory: historyFake([]).readHistory,
      resultStore: await createResultStore(),
      authMode: "session",
      auth: harness.auth,
      tls,
    });
    const res = await httpsJson(`${frontend.baseUrl}/api/session`, {
      ca: tls.certPem,
    });
    expect(res.status).toBe(401);
    expect(JSON.parse(res.body)).toEqual({ error: { code: "UNAUTHORIZED" } });
  });
});
