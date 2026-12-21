// TASK-15 — Rote Tests für die statischen WebUI-Routen (AC #5).
// rest.yaml Zeilen 87–123: GET / (text/html), GET /app.js
// (application/javascript), GET /style.css (text/css). Geprüft werden die
// ausgelieferten Bytes gegen den Fixture-Inhalt, nicht nur der Statuscode.
// TASK-9 liefert src/frontend/public erst später; deshalb injizieren die
// Tests ein eigenes Fixture-Verzeichnis über publicDir. Kein echter Stack.
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createApp } from "../../../src/frontend/src/app.js";
import { createResultStore } from "../../../src/frontend/src/result-store.js";
import type { Calculator } from "../../../src/frontend/src/grpc-calculator.js";
import { fakeHistory, startServer, type TestServer } from "./helpers.js";
import {
  createStaticFixtures,
  type StaticFixtures,
} from "./runtime-doubles.js";

let fixtures: StaticFixtures;
const servers: TestServer[] = [];

beforeAll(() => {
  fixtures = createStaticFixtures();
});

afterAll(() => {
  fixtures.cleanup();
});

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()));
  vi.restoreAllMocks();
});

async function boot(): Promise<TestServer> {
  const calculator: Calculator = { calculate: vi.fn(async () => {}) };
  const store = createResultStore();
  const server = await startServer(
    createApp({
      calculator,
      history: fakeHistory([]),
      store,
      publicDir: fixtures.dir,
    })
  );
  servers.push(server);
  return server;
}

describe("Statische WebUI-Routen (rest.yaml 87–123)", () => {
  it("GET / liefert die HTML-Seite mit text/html und exakt dem Fixture-Inhalt", async () => {
    const server = await boot();
    const res = await fetch(`${server.baseUrl}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/text\/html/);
    const body = await res.text();
    expect(body.length).toBeGreaterThan(0);
    expect(body).toBe(fixtures.files["index.html"]);
  });

  it("GET /app.js liefert das Skript mit application/javascript und exakt dem Fixture-Inhalt", async () => {
    const server = await boot();
    const res = await fetch(`${server.baseUrl}/app.js`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/application\/javascript/);
    const body = await res.text();
    expect(body.length).toBeGreaterThan(0);
    expect(body).toBe(fixtures.files["app.js"]);
  });

  it("GET /style.css liefert das Stylesheet mit text/css und exakt dem Fixture-Inhalt", async () => {
    const server = await boot();
    const res = await fetch(`${server.baseUrl}/style.css`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/text\/css/);
    const body = await res.text();
    expect(body.length).toBeGreaterThan(0);
    expect(body).toBe(fixtures.files["style.css"]);
  });

  it("lässt die API-Routen neben den statischen Routen unberührt (AC #6)", async () => {
    const server = await boot();
    const res = await fetch(`${server.baseUrl}/api/result`);
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
  });
});
