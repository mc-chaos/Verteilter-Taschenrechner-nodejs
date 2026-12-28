// TASK-65.3.1: Statische WebUI-Routen und HTML-Pins (rest.yaml Zeilen 86-123,
// ADR-007 inkl. Nachtrag TASK-50). GET /, /app.js, /style.css liefern die
// Assets byte-identisch aus src/frontend/public/; das HTML traegt alle acht
// DOM-IDs, den Projektname-Text und die ASCII-Operator-Symbole.
// RED: src/frontend/src/app.ts und src/frontend/public/ fehlen (TASK-65.3.2).
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  backendFake,
  createResultStore,
  historyFake,
  startFrontend,
  type RunningFrontend,
} from "../helpers/harness.js";
import { WEBUI_IDS } from "../helpers/webui.js";

const REPO_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const PUBLIC_DIR = "src/frontend/public";

async function asset(name: string): Promise<string> {
  return readFile(join(REPO_ROOT, PUBLIC_DIR, name), "utf8");
}

describe("Statische WebUI-Routen (rest.yaml, ADR-007, RED)", () => {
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

  it("GET /: 200 text/html, byte-identisch mit public/index.html", async () => {
    const res = await fetch(`${frontend.baseUrl}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/text\/html/);
    expect(await res.text()).toBe(await asset("index.html"));
  });

  it("GET /app.js: 200 application/javascript, byte-identisch mit public/app.js", async () => {
    const res = await fetch(`${frontend.baseUrl}/app.js`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/application\/javascript/);
    const body = await res.text();
    expect(body.length).toBeGreaterThan(0);
    expect(body).toBe(await asset("app.js"));
  });

  it("GET /style.css: 200 text/css, byte-identisch mit public/style.css", async () => {
    const res = await fetch(`${frontend.baseUrl}/style.css`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/text\/css/);
    const body = await res.text();
    expect(body.length).toBeGreaterThan(0);
    expect(body).toBe(await asset("style.css"));
  });

  it("HTML: alle acht DOM-IDs aus ADR-007 (inkl. project-name)", async () => {
    const html = await (await fetch(`${frontend.baseUrl}/`)).text();
    for (const id of WEBUI_IDS) {
      expect(html).toContain(`id="${id}"`);
    }
  });

  it("HTML: project-name ist ein p-Element mit byte-genauem Text nodejs (TASK-50)", async () => {
    const html = await (await fetch(`${frontend.baseUrl}/`)).text();
    expect(html).toContain('<p id="project-name">nodejs</p>');
  });

  it("HTML: bindet app.js und style.css ein", async () => {
    const html = await (await fetch(`${frontend.baseUrl}/`)).text();
    expect(html).toMatch(/src="\/?app\.js"/);
    expect(html).toMatch(/href="\/?style\.css"/);
  });

  const operatorOptions: [string, RegExp][] = [
    ["+", /<option[^>]*value="\+"[^>]*>\s*\+\s*<\/option>/],
    ["-", /<option[^>]*value="-"[^>]*>\s*-\s*<\/option>/],
    ["*", /<option[^>]*value="\*"[^>]*>\s*\*\s*<\/option>/],
    ["/", /<option[^>]*value="\/"[^>]*>\s*\/\s*<\/option>/],
  ];

  it.each(operatorOptions)(
    "HTML: Operator %s wird als ASCII-Symbol angezeigt (ADR-007)",
    async (_symbol, pattern) => {
      const html = await (await fetch(`${frontend.baseUrl}/`)).text();
      expect(html).toMatch(pattern);
    }
  );

  it("HTML: keine typografischen Operatorzeichen (ADR-007 Alternativen)", async () => {
    const html = await (await fetch(`${frontend.baseUrl}/`)).text();
    expect(html).not.toContain("×");
    expect(html).not.toContain("÷");
    expect(html).not.toContain("\u2212");
  });
});
