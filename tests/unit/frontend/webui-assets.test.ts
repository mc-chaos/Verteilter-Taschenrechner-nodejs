// TASK-9 — Rote Tests für die echten WebUI-Assets (Weg A, AC #3 und #4).
// createApp aus TASK-15 wird mit publicDir auf das echte Verzeichnis
// src/frontend/public gemountet — nicht auf ein Fixture. Die Tests prüfen
// die ausgelieferten Antworten: Status, Content-Type, die sieben DOM-IDs
// aus ADR-007 und die byte-genauen Texte aus ADR-007. Solange TASK-9 die
// Assets nicht liefert, scheitern diese Tests an 404-Antworten.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../../src/frontend/src/app.js";
import { createResultStore } from "../../../src/frontend/src/result-store.js";
import type { Calculator } from "../../../src/frontend/src/grpc-calculator.js";
import { fakeHistory, startServer, type TestServer } from "./helpers.js";
import {
  DOM_IDS,
  PUBLIC_DIR,
  TEXT_GENERIC_INVALID,
  TEXT_MISSING_A,
  TEXT_MISSING_B,
  TEXT_NOT_INTEGER_A,
  TEXT_NOT_INTEGER_B,
  TEXT_OPERATOR_MISSING,
  TEXT_OPERATOR_UNKNOWN,
  TEXT_OUT_OF_RANGE_A,
  TEXT_OUT_OF_RANGE_B,
  TEXT_TIMEOUT,
  TEXT_WAITING,
} from "./webui-harness.js";

const servers: TestServer[] = [];

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()));
  vi.restoreAllMocks();
});

async function boot(): Promise<TestServer> {
  const calculator: Calculator = { calculate: vi.fn(async () => {}) };
  const server = await startServer(
    createApp({
      calculator,
      history: fakeHistory([]),
      store: createResultStore(),
      publicDir: PUBLIC_DIR,
    })
  );
  servers.push(server);
  return server;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

describe("WebUI-Assets über die statischen Routen (AC #3)", () => {
  it("GET / liefert text/html und enthält alle sieben DOM-IDs aus ADR-007", async () => {
    const server = await boot();
    const res = await fetch(`${server.baseUrl}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/text\/html/);
    const body = await res.text();
    for (const id of DOM_IDS) {
      expect(body).toMatch(new RegExp(`id=["']${escapeRegExp(id)}["']`));
    }
  });

  it("GET /app.js liefert application/javascript mit Inhalt", async () => {
    const server = await boot();
    const res = await fetch(`${server.baseUrl}/app.js`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/application\/javascript/);
    const body = await res.text();
    expect(body.length).toBeGreaterThan(0);
  });

  it("GET /style.css liefert text/css mit Inhalt", async () => {
    const server = await boot();
    const res = await fetch(`${server.baseUrl}/style.css`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/text\/css/);
    const body = await res.text();
    expect(body.length).toBeGreaterThan(0);
  });

  it("zeigt die vier ASCII-Operatoren unverändert an (ADR-007)", async () => {
    const server = await boot();
    const res = await fetch(`${server.baseUrl}/`);
    expect(res.status).toBe(200);
    const body = await res.text();
    for (const op of ["+", "-", "*", "/"]) {
      expect(body).toMatch(new RegExp(`value=["']${escapeRegExp(op)}["']`));
    }
  });
});

describe("Byte-genaue WebUI-Texte in den Assets (AC #4, ADR-007)", () => {
  // Die Texte müssen als zusammenhängende, byte-genaue Zeichenfolge in
  // index.html oder app.js stehen. Die Konstanten im Harness schreiben den
  // Gedankenstrich als \u2014 und die Auslassungspunkte als \u2026; ein
  // ASCII-Bindestrich oder drei Punkte bestehen diesen Vergleich nicht.
  const requiredTexts: Array<[string, string]> = [
    ["Wartetext", TEXT_WAITING],
    ["Timeout-Text", TEXT_TIMEOUT],
    ["operandA missing", TEXT_MISSING_A],
    ["operandB missing", TEXT_MISSING_B],
    ["operandA not_integer", TEXT_NOT_INTEGER_A],
    ["operandB not_integer", TEXT_NOT_INTEGER_B],
    ["operandA out_of_range", TEXT_OUT_OF_RANGE_A],
    ["operandB out_of_range", TEXT_OUT_OF_RANGE_B],
    ["operator missing", TEXT_OPERATOR_MISSING],
    ["operator unknown_operator", TEXT_OPERATOR_UNKNOWN],
    ["allgemeiner VALIDATION_FAILED-Text", TEXT_GENERIC_INVALID],
  ];

  it.each(requiredTexts)(
    "%s steht byte-genau in den Assets",
    async (_name, text) => {
      const server = await boot();
      const htmlRes = await fetch(`${server.baseUrl}/`);
      const jsRes = await fetch(`${server.baseUrl}/app.js`);
      expect(htmlRes.status).toBe(200);
      expect(jsRes.status).toBe(200);
      const combined = (await htmlRes.text()) + "\n" + (await jsRes.text());
      expect(combined.includes(text)).toBe(true);
    }
  );
});

// TASK-50 — AC #1: Der WebUI-Kopf (<header>) zeigt den Projektnamen.
// Geprüft wird die ausgelieferte Antwort von GET /, nicht die Quelldatei:
// Ein Element mit id="project-name" muss den sichtbaren Text exakt "nodejs"
// tragen und innerhalb des <header> stehen. Tag-Wahl, weitere Attribute und
// Whitespace bleiben tolerant; der Text selbst ist byte-genau (kein "NodeJS",
// keine verschachtelten Elemente, kein zusätzlicher Text im Element).
describe("WebUI-Kopf zeigt den Projektnamen (TASK-50, AC #1)", () => {
  // \s vor id verhindert Treffer auf data-id="project-name"; die Rückreferenz
  // \1 erzwingt denselben Tag für Öffnen und Schließen.
  const projectNameElement =
    /<([a-z][a-z0-9]*)\b[^>]*\sid=["']project-name["'][^>]*>\s*nodejs\s*<\/\1\s*>/;
  const headerBlock = /<header\b[^>]*>([\s\S]*?)<\/header\s*>/;

  it("GET / liefert 200 text/html; #project-name mit Text nodejs steht im <header>", async () => {
    const server = await boot();
    const res = await fetch(`${server.baseUrl}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/text\/html/);
    const body = await res.text();
    expect(body).toMatch(projectNameElement);
    const header = headerBlock.exec(body);
    expect(
      header,
      "kein <header>-Block in der Antwort von GET /"
    ).not.toBeNull();
    expect(header?.[1] ?? "").toMatch(projectNameElement);
  });
});
