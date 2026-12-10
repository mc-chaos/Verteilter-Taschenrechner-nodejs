// TASK-7: Live-Harness für die echte WebUI gegen den echten Stack.
// Weg B aus TASK-9 (kein DOM-Testumfeld verfügbar, keine neue Abhängigkeit):
// src/frontend/public/app.js läuft in node:vm — aber mit ECHTEN Timern,
// ECHTEM fetch gegen den Frontend-Dienst und echtem crypto.randomUUID.
// Nur das DOM ist ein Double (FakeElement aus dem Unit-Harness). So werden
// AC-1 (Anzeige unter einer Sekunde), AC-6 (Timeout nach 10 s) und AC-8
// (kein Ergebnis bei Broker-Ausfall) über die öffentliche Schnittstelle
// geprüft: dieselbe HTTP-Last, die ein Browser erzeugen würde.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { randomUUID } from "node:crypto";
import { DOM_IDS, FakeElement } from "../unit/frontend/webui-harness.js";
import type { DomId, FakeClock } from "../unit/frontend/webui-harness.js";
import { repoRoot } from "../unit/backend/spec-source.js";
import { sleep, waitFor } from "./stack-control.js";

export interface LiveFetchCall {
  path: string;
  method: string;
  status: number;
}

export interface LiveWebUi {
  setInputs(a: string, b: string, op: string): void;
  submit(): Promise<void>;
  resultText(): string;
  historyTexts(): string[];
  historyMessage(): string;
  calls: LiveFetchCall[];
  waitForResult(
    predicate: (text: string) => boolean,
    timeoutMs: number
  ): Promise<string>;
  waitFor(predicate: () => boolean, timeoutMs: number): Promise<void>;
  dispose(): void;
}

type TimerFn = (...args: unknown[]) => unknown;

export async function loadLiveWebUi(baseUrl: string): Promise<LiveWebUi> {
  const appJsPath = path.join(repoRoot, "src", "frontend", "public", "app.js");
  const code = fs.readFileSync(appJsPath, "utf8");

  const elements = {} as Record<DomId, FakeElement>;
  for (const id of DOM_IDS) {
    elements[id] = new FakeElement(id, id === "history-list" ? "ul" : "div");
  }
  const form = new FakeElement("", "form");
  const errors: unknown[] = [];

  // Führt Skript-Callbacks aus und sammelt synchrone Fehler sowie
  // abgelehnte Promises, damit sie die Tests rot machen.
  const run = function (fn: TimerFn, ...args: unknown[]): void {
    try {
      const result = fn(...args);
      if (
        result !== null &&
        typeof result === "object" &&
        typeof (result as { catch?: unknown }).catch === "function"
      ) {
        (result as Promise<unknown>).catch(function (err: unknown) {
          errors.push(err);
        });
      }
    } catch (err) {
      errors.push(err);
    }
  };
  const flushErrors = function (): void {
    if (errors.length > 0) {
      const first = errors.splice(0)[0];
      throw first instanceof Error ? first : new Error(String(first));
    }
  };
  // FakeElement.emit erwartet eine Uhr mit run(); im Live-Harness laufen
  // die Callbacks synchron und sofort (echte Zeit).
  const miniClock = { run } as unknown as FakeClock;

  const documentListeners = new Map<string, TimerFn[]>();
  const documentDouble = {
    readyState: "complete",
    getElementById(id: string): FakeElement | null {
      return (DOM_IDS as readonly string[]).includes(id)
        ? elements[id as DomId]
        : null;
    },
    querySelector(selector: string): FakeElement | null {
      if (selector === "form") return form;
      if (selector.startsWith("#")) {
        return documentDouble.getElementById(selector.slice(1));
      }
      return null;
    },
    createElement(tagName: string): FakeElement {
      return new FakeElement("", tagName);
    },
    addEventListener(type: string, fn: TimerFn): void {
      const list = documentListeners.get(type) ?? [];
      list.push(fn);
      documentListeners.set(type, list);
    },
  };

  const calls: LiveFetchCall[] = [];
  const liveFetch = async function (
    url: string,
    opts?: {
      method?: string;
      headers?: Record<string, string>;
      body?: string;
      signal?: AbortSignal;
    }
  ): Promise<Response> {
    const absolute = new URL(url, baseUrl);
    const res = await fetch(absolute.toString(), opts);
    calls.push({
      path: absolute.pathname + absolute.search,
      method: (opts?.method ?? "GET").toUpperCase(),
      status: res.status,
    });
    return res;
  };

  // Echte Timer, aber registriert: dispose() räumt alles ab, damit kein
  // Polling-Intervall den Testprozess am Leben hält.
  const timeouts = new Set<ReturnType<typeof setTimeout>>();
  const intervals = new Set<ReturnType<typeof setInterval>>();
  const sandbox: Record<string, unknown> = {
    document: documentDouble,
    fetch: liveFetch,
    setTimeout: function (fn: TimerFn, ms?: number, ...args: unknown[]) {
      const handle = setTimeout(function () {
        timeouts.delete(handle);
        run(fn, ...args);
      }, ms);
      timeouts.add(handle);
      return handle;
    },
    clearTimeout: function (handle: ReturnType<typeof setTimeout>) {
      timeouts.delete(handle);
      clearTimeout(handle);
    },
    setInterval: function (fn: TimerFn, ms?: number, ...args: unknown[]) {
      const handle = setInterval(function () {
        run(fn, ...args);
      }, ms);
      intervals.add(handle);
      return handle;
    },
    clearInterval: function (handle: ReturnType<typeof setInterval>) {
      intervals.delete(handle);
      clearInterval(handle);
    },
    queueMicrotask: function (fn: TimerFn) {
      queueMicrotask(function () {
        run(fn);
      });
    },
    crypto: { randomUUID },
    AbortController,
    URL,
    URLSearchParams,
    DOMException,
    Date,
    performance,
    console: {
      log: function () {
        /* Prozessausgaben der WebUI sind für den Test ohne Bedeutung */
      },
      warn: function () {
        /* siehe log */
      },
      error: function (...args: unknown[]) {
        errors.push(args.map(String).join(" "));
      },
    },
    addEventListener: function () {
      /* Fenster-Listener registriert die WebUI nicht */
    },
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;

  const context = vm.createContext(sandbox);
  vm.runInContext(code, context, { filename: appJsPath });
  // readyState ist complete: init() läuft sofort und lädt den Verlauf.
  await waitFor(
    function () {
      return calls.some(function (call) {
        return call.path === "/api/history";
      });
    },
    5000,
    "WebUI lädt den Verlauf beim Seitenstart nicht"
  );
  await sleep(50);
  flushErrors();

  const ui: LiveWebUi = {
    setInputs(a: string, b: string, op: string): void {
      elements["operand-a"].value = a;
      elements["operand-b"].value = b;
      elements["operator"].value = op;
    },
    async submit(): Promise<void> {
      form.emit("submit", miniClock);
      elements["submit"].emit("click", miniClock);
      await sleep(20);
      flushErrors();
    },
    resultText(): string {
      return elements["result-text"].textContent;
    },
    historyTexts(): string[] {
      return elements["history-list"].children.map(function (child) {
        return child.textContent;
      });
    },
    historyMessage(): string {
      return elements["history-message"].textContent;
    },
    calls,
    async waitForResult(
      predicate: (text: string) => boolean,
      timeoutMs: number
    ): Promise<string> {
      await waitFor(
        function () {
          flushErrors();
          return predicate(elements["result-text"].textContent);
        },
        timeoutMs,
        `Ergebnisanzeige bleibt aus (aktueller Text: "${elements["result-text"].textContent}")`
      );
      return elements["result-text"].textContent;
    },
    async waitFor(predicate: () => boolean, timeoutMs: number): Promise<void> {
      await waitFor(
        function () {
          flushErrors();
          return predicate();
        },
        timeoutMs,
        "Bedingung der WebUI nicht eingetreten"
      );
    },
    dispose(): void {
      for (const handle of timeouts) clearTimeout(handle);
      for (const handle of intervals) clearInterval(handle);
      timeouts.clear();
      intervals.clear();
    },
  };
  return ui;
}
