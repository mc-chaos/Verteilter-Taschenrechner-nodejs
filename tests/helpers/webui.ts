// TASK-65.3.1: WebUI-Testgeruest nach ADR-010 (Node-VM + minimales
// projektspezifisches DOM-Double; KEIN jsdom, keine neue npm-Abhaengigkeit).
// app.js wird als Plain-Script aus src/frontend/public/app.js gelesen und in
// einer VM mit den unten dokumentierten Globals ausgefuehrt. Der Vertrag
// (Globals, DOM-API, Timing-Pins) ist bindend in tests/helpers/README.md
// beschrieben; smith implementiert dagegen (TASK-65.3.2).
// RED: src/frontend/public/app.js fehlt noch; readFile scheitert mit ENOENT.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { REQUEST_ID, REQUEST_ID_2, REQUEST_ID_3 } from "./fixtures.js";

const REPO_ROOT = fileURLToPath(new URL("../..", import.meta.url));

/** Pfad des WebUI-Assets relativ zur Projektwurzel (bindend fuer smith). */
export const APP_JS_PATH = "src/frontend/public/app.js";

/** Byte-genaue Vertragstexte (ADR-007; rest.yaml Zeilen 66-67). */
export const WAITING_TEXT = "Rechnet …";
export const TIMEOUT_TEXT =
  "Keine Antwort vom Backend — bitte erneut versuchen.";

/** Die acht DOM-IDs aus ADR-007 (inkl. Nachtrag TASK-50: project-name). */
export const WEBUI_IDS = [
  "operand-a",
  "operand-b",
  "operator",
  "submit",
  "result-text",
  "history-list",
  "history-message",
  "project-name",
] as const;
export type WebUiId = (typeof WEBUI_IDS)[number];

const ELEMENT_TAGS: Record<WebUiId, string> = {
  "operand-a": "input",
  "operand-b": "input",
  operator: "select",
  submit: "button",
  "result-text": "div",
  "history-list": "ul",
  "history-message": "div",
  "project-name": "p",
};

/**
 * Minimales DOM-Double: genau die Schnittstellen, die die geprueften Ablaeufe
 * brauchen. Eingaben ueber .value (string), Ausgaben ueber .textContent,
 * Verlauf ueber .replaceChildren() + .appendChild(li). Klick auf ein
 * deaktiviertes Element loest keine Handler aus (Browser-Verhalten).
 */
export class DomElement {
  value = "";
  textContent = "";
  disabled = false;
  children: DomElement[] = [];
  private readonly listeners = new Map<string, (() => void)[]>();

  constructor(
    public readonly tagName: string,
    public readonly id: string = ""
  ) {}

  appendChild(child: DomElement): DomElement {
    this.children.push(child);
    return child;
  }

  replaceChildren(...nodes: DomElement[]): void {
    this.children = [...nodes];
  }

  addEventListener(type: string, handler: () => void): void {
    const list = this.listeners.get(type) ?? [];
    list.push(handler);
    this.listeners.set(type, list);
  }

  click(): void {
    if (this.disabled) {
      return;
    }
    for (const handler of this.listeners.get("click") ?? []) {
      handler();
    }
  }

  /** Deterministische Serialisierung fuer "bleibt unveraendert"-Pins. */
  snapshot(): string {
    return JSON.stringify({
      text: this.textContent,
      children: this.children.map((c) => ({
        tag: c.tagName,
        text: c.textContent,
      })),
    });
  }
}

/** Ein abgezeichneter fetch-Aufruf der WebUI. */
export interface FetchCall {
  url: string;
  method: string;
  body: string | null;
  signal: AbortSignal | null;
}

/** Response-Double: genau die Oberflaeche, die app.js nutzen darf. */
export interface FetchResponse {
  status: number;
  ok: boolean;
  json(): Promise<unknown>;
  text(): Promise<string>;
}

export type FetchHandler = (
  call: FetchCall
) => FetchResponse | Promise<FetchResponse>;

export function jsonResponse(status: number, body: unknown): FetchResponse {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
  };
}

export function noContent(): FetchResponse {
  return {
    status: 204,
    ok: true,
    json: () => Promise.reject(new Error("204 traegt keinen Body")),
    text: () => Promise.resolve(""),
  };
}

export interface Deferred<T> {
  promise: Promise<T>;
  resolve(value: T): void;
  reject(error: unknown): void;
}

/** Manuell aufgeloestes Versprechen fuer Latenz-/Timeout-Faelle. */
export function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

export function fetchFake(handler: FetchHandler): {
  calls: FetchCall[];
  fetch: (url: unknown, init?: unknown) => Promise<FetchResponse>;
} {
  const calls: FetchCall[] = [];
  const fetch = async (
    url: unknown,
    init?: unknown
  ): Promise<FetchResponse> => {
    const opts = (init ?? {}) as {
      method?: string;
      body?: string;
      signal?: AbortSignal;
    };
    const call: FetchCall = {
      url: String(url),
      method: opts.method ?? "GET",
      body: typeof opts.body === "string" ? opts.body : null,
      signal: opts.signal ?? null,
    };
    calls.push(call);
    return handler(call);
  };
  return { calls, fetch };
}

export interface UiRouteOverrides {
  calculation?: FetchHandler;
  result?: FetchHandler;
  history?: FetchHandler;
}

/**
 * Standard-Routen der WebUI: POST /api/calculation → 202 (Echo der requestId,
 * baselineSeq 0), GET /api/result → 204, GET /api/history → { entries: [] }.
 * Jeder andere Fetch ist ein Vertragsverstoss und wirft.
 */
export function uiRoutes(overrides: UiRouteOverrides = {}): FetchHandler {
  return (call) => {
    const path = call.url.split("?")[0];
    if (call.method === "POST" && path === "/api/calculation") {
      if (overrides.calculation) {
        return overrides.calculation(call);
      }
      const input = JSON.parse(call.body ?? "{}") as { requestId?: string };
      return jsonResponse(202, {
        status: "accepted",
        requestId: input.requestId,
        baselineSeq: 0,
      });
    }
    if (call.method === "GET" && path === "/api/result") {
      return overrides.result ? overrides.result(call) : noContent();
    }
    if (call.method === "GET" && path === "/api/history") {
      return overrides.history
        ? overrides.history(call)
        : jsonResponse(200, { entries: [] });
    }
    throw new Error(`unerwarteter Fetch der WebUI: ${call.method} ${call.url}`);
  };
}

async function flushMicrotasks(): Promise<void> {
  await new Promise<void>((resolve) => {
    setImmediate(resolve);
  });
}

/**
 * Deterministische Fake-Uhr: setTimeout/clearTimeout mit manueller Zeit.
 * advance(ms) fuehrt faellige Timer in (Zeit, Id)-Reihenfolge aus und flushet
 * dazwischen die Microtasks, damit fetch-Versprechen deterministisch settle.
 */
export class FakeClock {
  private time = 0;
  private nextId = 1;
  private readonly timers = new Map<number, { at: number; fn: () => void }>();

  now(): number {
    return this.time;
  }

  setTimeout = (fn: () => void, ms?: number): number => {
    const id = this.nextId++;
    this.timers.set(id, { at: this.time + Math.max(0, ms ?? 0), fn });
    return id;
  };

  clearTimeout = (id: number): void => {
    this.timers.delete(id);
  };

  pending(): number {
    return this.timers.size;
  }

  async advance(ms: number): Promise<void> {
    const target = this.time + ms;
    for (;;) {
      let dueId: number | undefined;
      let dueAt = Infinity;
      for (const [id, timer] of this.timers) {
        if (
          timer.at <= target &&
          (timer.at < dueAt ||
            (timer.at === dueAt && (dueId === undefined || id < dueId)))
        ) {
          dueId = id;
          dueAt = timer.at;
        }
      }
      if (dueId === undefined) {
        break;
      }
      const timer = this.timers.get(dueId);
      this.timers.delete(dueId);
      this.time = dueAt;
      timer?.fn();
      await flushMicrotasks();
    }
    this.time = target;
    await flushMicrotasks();
  }
}

export interface WebUiOptions {
  routes?: UiRouteOverrides;
  /** Voller Ersatz fuer uiRoutes (z. B. unerwartete Routen pruefen). */
  handler?: FetchHandler;
  /** Deterministische crypto.randomUUID-Queue (Standard: drei Fixture-IDs). */
  requestIds?: string[];
}

export interface WebUi {
  el(id: WebUiId): DomElement;
  calls: FetchCall[];
  clock: FakeClock;
  clickSubmit(): Promise<void>;
  fill(operandA: string, operandB: string, operator: string): void;
}

/**
 * Laedt app.js in die Node-VM. Vertrag (bindend, siehe README):
 * - Plain-Script, Initialisierung sofort bei Auswertung (kein DOMContentLoaded).
 * - Globals: document, fetch, crypto.randomUUID, setTimeout, clearTimeout,
 *   AbortController, URL, URLSearchParams, Date (now() = Fake-Uhr), console.
 *   Kein setInterval; Polling-Raster und Frist laufen ueber setTimeout.
 * - Der POST traegt ein AbortSignal; an der Frist wird er abgebrochen.
 */
export async function loadWebUi(options: WebUiOptions = {}): Promise<WebUi> {
  const source = await readFile(join(REPO_ROOT, APP_JS_PATH), "utf8");
  const elements = new Map<WebUiId, DomElement>();
  for (const id of WEBUI_IDS) {
    elements.set(id, new DomElement(ELEMENT_TAGS[id], id));
  }
  const el = (id: WebUiId): DomElement => {
    const element = elements.get(id);
    if (!element) {
      throw new Error(`DOM-Double kennt die ID nicht: ${id}`);
    }
    return element;
  };
  // Das HTML-Dokument traegt den Projektname-Text (ADR-007, Nachtrag TASK-50).
  el("project-name").textContent = "nodejs";

  const documentDouble = {
    getElementById: (id: string): DomElement | null =>
      elements.get(id as WebUiId) ?? null,
    createElement: (tagName: string): DomElement => new DomElement(tagName),
  };
  const clock = new FakeClock();
  const ids = [
    ...(options.requestIds ?? [REQUEST_ID, REQUEST_ID_2, REQUEST_ID_3]),
  ];
  const cryptoDouble = {
    randomUUID: (): string => {
      const id = ids.shift();
      if (id === undefined) {
        throw new Error("crypto.randomUUID-Fake: keine requestId mehr frei");
      }
      return id;
    },
  };
  const { calls, fetch } = fetchFake(
    options.handler ?? uiRoutes(options.routes)
  );
  class ClockDate extends Date {
    static now(): number {
      return clock.now();
    }
  }
  const sandbox: Record<string, unknown> = {
    document: documentDouble,
    fetch,
    crypto: cryptoDouble,
    setTimeout: clock.setTimeout,
    clearTimeout: clock.clearTimeout,
    AbortController,
    URL,
    URLSearchParams,
    Date: ClockDate,
    console,
  };
  vm.runInContext(source, vm.createContext(sandbox), { filename: APP_JS_PATH });
  await flushMicrotasks();
  return {
    el,
    calls,
    clock,
    clickSubmit: async () => {
      el("submit").click();
      await flushMicrotasks();
    },
    fill: (operandA, operandB, operator) => {
      el("operand-a").value = operandA;
      el("operand-b").value = operandB;
      el("operator").value = operator;
    },
  };
}
