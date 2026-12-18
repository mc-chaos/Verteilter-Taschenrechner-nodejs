// TASK-9 — Test-Harness für die WebUI ohne DOM-Testumgebung (Weg B).
// jsdom/happy-dom sind nicht verfügbar und dürfen nicht installiert werden.
// Deshalb wird src/frontend/public/app.js in node:vm ausgeführt und bekommt
// drei Doubles: ein minimales DOM, ein steuerbares fetch und eine manuelle
// Uhr (setTimeout/setInterval/Date.now/performance.now). So wird das
// Verhalten aus rest.yaml Zeilen 32–73 wirklich ausgeführt statt nur den
// Quelltext nach Textstellen abzusuchen.
//
// Schnittstellenvertrag des Doubles (dagegen implementiert der Smith):
// - Die sieben Elemente aus ADR-007 sind über document.getElementById und
//   document.querySelector("#id") erreichbar; Eingaben werden über .value
//   gelesen, Ausgaben über .textContent / .innerHTML / appendChild /
//   replaceChildren / insertAdjacentHTML geschrieben.
// - Absenden: click-Listener oder .onclick auf #submit, alternativ ein
//   submit-Listener auf dem Formular (document.querySelector("form") /
//   document.forms[0]).
// - Netz: fetch gegen /api/calculation (POST), /api/result (GET) und
//   /api/history (GET). Antworten sind pro Route steuerbar; AbortSignal
//   wird ausgewertet (rest.yaml: die UI bricht den POST an der Frist ab).
// - Initialisierung darf sofort beim Skriptlauf oder über DOMContentLoaded
//   erfolgen; beides wird ausgelöst.
// - crypto.randomUUID liefert deterministische, gültige UUID v4.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

// Das echte Asset-Verzeichnis aus TASK-9 — relativ zur Projektwurzel,
// unabhängig vom Arbeitsverzeichnis des Testläufers.
export const PUBLIC_DIR = fileURLToPath(
  new URL("../../../src/frontend/public", import.meta.url)
);

// Byte-genaue Texte aus ADR-007. Die Unicode-Escapes machen die Codepoints
// eindeutig: \u2026 = „…“ (Wartetext), \u2014 = „—“ (Timeout-Gedankenstrich).
export const TEXT_WAITING = "Rechnet \u2026";
export const TEXT_TIMEOUT =
  "Keine Antwort vom Backend \u2014 bitte erneut versuchen.";
export const TEXT_MISSING_A = "Bitte geben Sie Operand A ein.";
export const TEXT_MISSING_B = "Bitte geben Sie Operand B ein.";
export const TEXT_NOT_INTEGER_A = "Operand A muss eine ganze Zahl sein.";
export const TEXT_NOT_INTEGER_B = "Operand B muss eine ganze Zahl sein.";
export const TEXT_OUT_OF_RANGE_A = "Operand A muss zwischen 1 und 9999 liegen.";
export const TEXT_OUT_OF_RANGE_B = "Operand B muss zwischen 1 und 9999 liegen.";
export const TEXT_OPERATOR_MISSING = "Bitte wählen Sie einen Operator aus.";
export const TEXT_OPERATOR_UNKNOWN =
  "Bitte wählen Sie einen gültigen Operator aus.";
export const TEXT_GENERIC_INVALID =
  "Die Anfrage ist ungültig. Bitte versuchen Sie es erneut.";

export type DomId =
  | "operand-a"
  | "operand-b"
  | "operator"
  | "submit"
  | "result-text"
  | "history-list"
  | "history-message";

export const DOM_IDS: readonly DomId[] = [
  "operand-a",
  "operand-b",
  "operator",
  "submit",
  "result-text",
  "history-list",
  "history-message",
];

// TASK-26: Login/Logout und CSRF. Diese IDs stehen bewusst NICHT in DOM_IDS,
// damit die bestehenden WebUI-Asset-Tests (sieben ADR-007-IDs) unverändert
// bleiben. Der Auth-Vertrag: #login-username, #login-password, #login-submit,
// #logout, #auth-message; das Login-Formular ist #login-form.
export type AuthDomId =
  | "login-username"
  | "login-password"
  | "login-submit"
  | "logout"
  | "auth-message";

export const AUTH_DOM_IDS: readonly AuthDomId[] = [
  "login-username",
  "login-password",
  "login-submit",
  "logout",
  "auth-message",
];

const ALL_DOM_IDS: readonly (DomId | AuthDomId)[] = [
  ...DOM_IDS,
  ...AUTH_DOM_IDS,
];

// ---------------------------------------------------------------------------
// Manuelle Uhr. Timer werden nur durch advance() ausgelöst; nach jedem
// Callback wird die Microtask-Queue geleert, damit async/await-Ketten des
// Skripts vor dem nächsten Timer fertig laufen.
// ---------------------------------------------------------------------------
type TimerFn = (...args: unknown[]) => unknown;

interface TimerEntry {
  id: number;
  at: number;
  period: number | null;
  fn: TimerFn;
  args: unknown[];
}

export class FakeClock {
  now = 0;
  errors: unknown[] = [];
  private nextId = 1;
  private timers = new Map<number, TimerEntry>();

  setTimeout = (fn: TimerFn, ms = 0, ...args: unknown[]): number => {
    const id = this.nextId++;
    this.timers.set(id, {
      id,
      at: this.now + Math.max(0, ms),
      period: null,
      fn,
      args,
    });
    return id;
  };

  setInterval = (fn: TimerFn, ms = 0, ...args: unknown[]): number => {
    const id = this.nextId++;
    this.timers.set(id, {
      id,
      at: this.now + Math.max(0, ms),
      period: Math.max(1, ms),
      fn,
      args,
    });
    return id;
  };

  clearTimeout = (id: number): void => {
    this.timers.delete(id);
  };

  clearInterval = (id: number): void => {
    this.timers.delete(id);
  };

  // Schreibgeschützte Sicht auf die aktiven Timer (Review-Befund TASK-9:
  // Ressourcen-Leck bei überholter Einsendung). Erlaubt Tests, das
  // Fortbestehen einzelner Timer zu prüfen, ohne die interne Map preiszugeben.
  // period === null bedeutet setTimeout, sonst setInterval. Die Einträge sind
  // Kopien — der Test kann den Uhrzustand darüber nicht verändern.
  activeTimers(): Array<{ id: number; period: number | null }> {
    return [...this.timers.values()].map((timer) => ({
      id: timer.id,
      period: timer.period,
    }));
  }

  // Führt einen Callback des Skripts aus und sammelt synchrone Fehler und
  // abgelehnte Promises, damit sie die Tests rot machen statt unbemerkt zu
  // verschwinden. Thenable-Ducktyping, weil VM-Promises eine andere Realm
  // haben und instanceof Promise hier nicht greift.
  run(fn: TimerFn, ...args: unknown[]): void {
    try {
      const result = fn(...args);
      if (
        result !== null &&
        typeof result === "object" &&
        typeof (result as { catch?: unknown }).catch === "function"
      ) {
        (result as Promise<unknown>).catch((err: unknown) => {
          this.errors.push(err);
        });
      }
    } catch (err) {
      this.errors.push(err);
    }
  }

  async flush(): Promise<void> {
    await new Promise<void>((resolve) => setImmediate(resolve));
  }

  throwErrors(): void {
    if (this.errors.length > 0) {
      const first = this.errors.splice(0)[0];
      throw first instanceof Error ? first : new Error(String(first));
    }
  }

  async advance(ms: number): Promise<void> {
    const target = this.now + ms;
    for (;;) {
      const due = [...this.timers.values()]
        .filter((timer) => timer.at <= target)
        .sort((a, b) => a.at - b.at || a.id - b.id)[0];
      if (due === undefined) {
        break;
      }
      this.now = due.at;
      if (due.period === null) {
        this.timers.delete(due.id);
      } else {
        due.at += due.period;
      }
      this.run(due.fn, ...due.args);
      await this.flush();
    }
    this.now = target;
    await this.flush();
    this.throwErrors();
  }
}

// ---------------------------------------------------------------------------
// DOM-Double
// ---------------------------------------------------------------------------
export interface DomEvent {
  type: string;
  target: FakeElement;
  preventDefault(): void;
  stopPropagation(): void;
}

type Listener = (event: DomEvent) => unknown;

function stripTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

export class FakeElement {
  readonly id: string;
  readonly tagName: string;
  value = "";
  disabled = false;
  children: FakeElement[] = [];
  onclick: Listener | null = null;
  readonly classList = {
    add: (...names: string[]): void => {
      void names; // rein visuell, für die Verhaltenstests ohne Bedeutung
    },
    remove: (...names: string[]): void => {
      void names; // rein visuell, für die Verhaltenstests ohne Bedeutung
    },
    toggle: (...names: string[]): void => {
      void names; // rein visuell, für die Verhaltenstests ohne Bedeutung
    },
    contains: (name: string): boolean => {
      void name; // rein visuell, für die Verhaltenstests ohne Bedeutung
      return false;
    },
  };
  private ownText: string | null = null;
  private rawHtml: string | null = null;
  private attributes = new Map<string, string>();
  private listeners = new Map<string, Listener[]>();

  constructor(id: string, tagName = "div") {
    this.id = id;
    this.tagName = tagName;
  }

  get textContent(): string {
    if (this.ownText !== null) {
      return this.ownText;
    }
    const fromHtml = this.rawHtml === null ? "" : stripTags(this.rawHtml);
    return fromHtml + this.children.map((child) => child.textContent).join("");
  }

  set textContent(value: string) {
    this.ownText = String(value);
    this.rawHtml = null;
    this.children = [];
  }

  get innerHTML(): string {
    const fromChildren = this.children
      .map(
        (child) => `<${child.tagName}>${child.textContent}</${child.tagName}>`
      )
      .join("");
    return (this.rawHtml ?? "") + fromChildren;
  }

  set innerHTML(value: string) {
    this.rawHtml = String(value);
    this.ownText = null;
    this.children = [];
  }

  addEventListener(type: string, fn: Listener): void {
    const list = this.listeners.get(type) ?? [];
    list.push(fn);
    this.listeners.set(type, list);
  }

  removeEventListener(type: string, fn: Listener): void {
    const list = this.listeners.get(type) ?? [];
    this.listeners.set(
      type,
      list.filter((entry) => entry !== fn)
    );
  }

  listenerCount(type: string): number {
    return (this.listeners.get(type) ?? []).length;
  }

  emit(type: string, clock: FakeClock): void {
    const event: DomEvent = {
      type,
      target: this,
      preventDefault: () => {
        /* kein Default-Verhalten im Double */
      },
      stopPropagation: () => {
        /* kein Bubbling im Double */
      },
    };
    if (type === "click" && this.onclick !== null) {
      clock.run(this.onclick, event);
    }
    for (const fn of this.listeners.get(type) ?? []) {
      clock.run(fn, event);
    }
  }

  appendChild(child: FakeElement): FakeElement {
    this.children.push(child);
    this.ownText = null;
    return child;
  }

  append(...children: FakeElement[]): void {
    for (const child of children) {
      this.appendChild(child);
    }
  }

  replaceChildren(...children: FakeElement[]): void {
    this.children = [...children];
    this.ownText = null;
    this.rawHtml = null;
  }

  insertAdjacentHTML(_position: string, html: string): void {
    this.rawHtml = (this.rawHtml ?? "") + html;
    this.ownText = null;
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, String(value));
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  focus(): void {
    /* Fokus ist für die Verhaltenstests ohne Bedeutung */
  }
}

export interface WebUiDom {
  elements: Record<DomId | AuthDomId, FakeElement>;
  form: FakeElement;
  loginForm: FakeElement;
  body: FakeElement;
  document: {
    readyState: string;
    body: FakeElement;
    forms: FakeElement[];
    cookie: string;
    getElementById(id: string): FakeElement | null;
    querySelector(selector: string): FakeElement | null;
    querySelectorAll(selector: string): FakeElement[];
    createElement(tagName: string): FakeElement;
    addEventListener(type: string, fn: Listener): void;
    removeEventListener(type: string, fn: Listener): void;
  };
  addWindowListener(type: string, fn: Listener): void;
  fireReady(): void;
  clickSubmit(): Promise<void>;
  clickLogin(): Promise<void>;
  clickLogout(): Promise<void>;
  textOf(id: DomId | AuthDomId): string;
  anyText(): string;
}

function tagNameFor(id: DomId | AuthDomId): string {
  if (id === "submit" || id === "login-submit" || id === "logout") {
    return "button";
  }
  if (id === "operator") return "select";
  if (id === "history-list") return "ul";
  if (id === "login-username" || id === "login-password") return "input";
  return "div";
}

function createDom(clock: FakeClock): WebUiDom {
  const elements = Object.fromEntries(
    ALL_DOM_IDS.map((id) => [id, new FakeElement(id, tagNameFor(id))])
  ) as Record<DomId | AuthDomId, FakeElement>;
  const form = new FakeElement("", "form");
  const loginForm = new FakeElement("login-form", "form");
  const body = new FakeElement("", "body");
  const documentListeners = new Map<string, Listener[]>();
  const windowListeners = new Map<string, Listener[]>();
  const cookieJar = new Map<string, string>();

  function byId(id: string): FakeElement | null {
    return (ALL_DOM_IDS as readonly string[]).includes(id)
      ? elements[id as DomId | AuthDomId]
      : null;
  }

  function bySelector(selector: string): FakeElement | null {
    if (selector === "#login-form") {
      return loginForm;
    }
    if (selector.startsWith("#")) {
      return byId(selector.slice(1));
    }
    if (selector === "form") {
      return form;
    }
    if (selector === "#calculator-form") {
      return form;
    }
    return null;
  }

  function addTo(map: Map<string, Listener[]>, type: string, fn: Listener) {
    const list = map.get(type) ?? [];
    list.push(fn);
    map.set(type, list);
  }

  const dom: WebUiDom = {
    elements,
    form,
    body,
    document: {
      readyState: "loading",
      body,
      forms: [form, loginForm],
      get cookie(): string {
        return [...cookieJar.entries()]
          .map(([name, value]) => `${name}=${value}`)
          .join("; ");
      },
      set cookie(value: string) {
        const [pair] = String(value).split(";");
        const index = pair.indexOf("=");
        if (index < 0) return;
        const name = pair.slice(0, index).trim();
        const cookieValue = pair.slice(index + 1).trim();
        const expired = /max-age=0/i.test(value) || cookieValue === "";
        if (expired) {
          cookieJar.delete(name);
        } else {
          cookieJar.set(name, cookieValue);
        }
      },
      getElementById: byId,
      querySelector: bySelector,
      querySelectorAll(selector: string): FakeElement[] {
        const found = bySelector(selector);
        return found === null ? [] : [found];
      },
      createElement(tagName: string): FakeElement {
        return new FakeElement("", tagName);
      },
      addEventListener(type: string, fn: Listener): void {
        addTo(documentListeners, type, fn);
      },
      removeEventListener(type: string, fn: Listener): void {
        const list = documentListeners.get(type) ?? [];
        documentListeners.set(
          type,
          list.filter((entry) => entry !== fn)
        );
      },
    },
    addWindowListener(type: string, fn: Listener): void {
      addTo(windowListeners, type, fn);
    },
    fireReady(): void {
      dom.document.readyState = "complete";
      const event = (target: FakeElement): DomEvent => ({
        type: "DOMContentLoaded",
        target,
        preventDefault: () => {
          /* kein Default-Verhalten im Double */
        },
        stopPropagation: () => {
          /* kein Bubbling im Double */
        },
      });
      for (const fn of documentListeners.get("DOMContentLoaded") ?? []) {
        clock.run(fn, event(body));
      }
      for (const fn of windowListeners.get("DOMContentLoaded") ?? []) {
        clock.run(fn, event(body));
      }
    },
    async clickSubmit(): Promise<void> {
      elements.submit.emit("click", clock);
      form.emit("submit", clock);
      await clock.flush();
      clock.throwErrors();
    },
    async clickLogin(): Promise<void> {
      elements["login-submit"].emit("click", clock);
      loginForm.emit("submit", clock);
      await clock.flush();
      clock.throwErrors();
    },
    async clickLogout(): Promise<void> {
      elements.logout.emit("click", clock);
      await clock.flush();
      clock.throwErrors();
    },
    textOf(id: DomId | AuthDomId): string {
      return elements[id].textContent;
    },
    anyText(): string {
      const parts = ALL_DOM_IDS.map((id) => elements[id].textContent);
      parts.push(form.textContent);
      parts.push(loginForm.textContent);
      return parts.join("\n");
    },
  };
  return dom;
}

// ---------------------------------------------------------------------------
// fetch-Double
// ---------------------------------------------------------------------------
export interface FetchCall {
  url: string;
  path: string;
  method: string;
  headers: Record<string, string>;
  query: Record<string, string>;
  body: Record<string, unknown> | null;
  time: number;
  signal: AbortSignal | null;
}

export interface Reply {
  status: number;
  body?: unknown;
}

export type RouteHandler = (call: FetchCall) => Reply | Promise<Reply>;

export interface FetchRoutes {
  post?: RouteHandler;
  result?: RouteHandler;
  history?: RouteHandler;
  login?: RouteHandler;
  logout?: RouteHandler;
  session?: RouteHandler;
}

export interface ResponseLike {
  status: number;
  ok: boolean;
  json(): Promise<unknown>;
  text(): Promise<string>;
}

export interface FetchDouble {
  (url: string, opts?: FetchOptions): Promise<ResponseLike>;
  calls: FetchCall[];
  callsTo(path: string, method?: string): FetchCall[];
}

interface FetchOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  signal?: AbortSignal | null;
}

export function deferred<T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (err: unknown) => void;
} {
  let resolve!: (value: T) => void;
  let reject!: (err: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function abortError(): Error {
  return new DOMException("The operation was aborted.", "AbortError");
}

function defaultHistoryReply(): Reply {
  return { status: 200, body: { entries: [] } };
}

export function createFetchDouble(
  clock: FakeClock,
  routes: FetchRoutes,
  baselineSeq = 41
): FetchDouble {
  const calls: FetchCall[] = [];
  const post: RouteHandler =
    routes.post ??
    ((call) => ({
      status: 202,
      body: {
        status: "accepted",
        requestId: call.body?.requestId ?? "",
        baselineSeq,
      },
    }));
  const result: RouteHandler = routes.result ?? (() => ({ status: 204 }));
  const historyHandler: RouteHandler = routes.history ?? defaultHistoryReply;
  // Ohne Session-Route antwortet das Double wie ein Frontend im Off-Modus
  // (Route existiert nicht): bestehende WebUI-Tests bleiben unverändert.
  const sessionHandler: RouteHandler =
    routes.session ?? (() => ({ status: 404 }));
  const loginHandler: RouteHandler = routes.login ?? (() => ({ status: 401 }));
  const logoutHandler: RouteHandler =
    routes.logout ?? (() => ({ status: 200, body: { status: "ok" } }));

  function toResponse(reply: Reply): ResponseLike {
    return {
      status: reply.status,
      ok: reply.status >= 200 && reply.status < 300,
      json: () =>
        reply.body === undefined
          ? Promise.reject(new SyntaxError("Unexpected end of JSON input"))
          : Promise.resolve(reply.body),
      text: () =>
        Promise.resolve(
          reply.body === undefined ? "" : JSON.stringify(reply.body)
        ),
    };
  }

  const fd = ((url: string, opts: FetchOptions = {}) => {
    const parsed = new URL(url, "http://webui.test");
    const method = (opts.method ?? "GET").toUpperCase();
    let body: Record<string, unknown> | null = null;
    if (typeof opts.body === "string") {
      try {
        body = JSON.parse(opts.body) as Record<string, unknown>;
      } catch {
        body = null;
      }
    }
    const call: FetchCall = {
      url,
      path: parsed.pathname,
      method,
      headers: opts.headers ?? {},
      query: Object.fromEntries(parsed.searchParams.entries()),
      body,
      time: clock.now,
      signal: opts.signal ?? null,
    };
    calls.push(call);

    let handler: RouteHandler;
    if (method === "POST" && parsed.pathname === "/api/calculation") {
      handler = post;
    } else if (method === "GET" && parsed.pathname === "/api/result") {
      handler = result;
    } else if (method === "GET" && parsed.pathname === "/api/history") {
      handler = historyHandler;
    } else if (method === "GET" && parsed.pathname === "/api/session") {
      handler = sessionHandler;
    } else if (method === "POST" && parsed.pathname === "/api/login") {
      handler = loginHandler;
    } else if (method === "POST" && parsed.pathname === "/api/logout") {
      handler = logoutHandler;
    } else {
      handler = () => ({ status: 404 });
    }

    const signal = opts.signal ?? null;
    if (signal !== null && signal.aborted) {
      return Promise.reject(abortError());
    }
    const pending = Promise.resolve().then(() => handler(call));
    if (signal === null) {
      return pending.then(toResponse);
    }
    return new Promise<ResponseLike>((resolve, reject) => {
      const onAbort = () => reject(abortError());
      signal.addEventListener("abort", onAbort, { once: true });
      pending.then(
        (reply) => {
          signal.removeEventListener("abort", onAbort);
          resolve(toResponse(reply));
        },
        (err: unknown) => {
          signal.removeEventListener("abort", onAbort);
          reject(err);
        }
      );
    });
  }) as FetchDouble;

  fd.calls = calls;
  fd.callsTo = (p: string, method?: string) =>
    calls.filter(
      (call) =>
        call.path === p &&
        (method === undefined || call.method === method.toUpperCase())
    );
  return fd;
}

// ---------------------------------------------------------------------------
// Laden und Ausführen von app.js
// ---------------------------------------------------------------------------
export interface WebUiOptions extends FetchRoutes {
  baselineSeq?: number;
}

export interface WebUiHarness {
  clock: FakeClock;
  dom: WebUiDom;
  fd: FetchDouble;
  advance(ms: number): Promise<void>;
  textOf(id: DomId): string;
  resultText(): string;
  anyText(): string;
}

export async function loadWebUi(
  options: WebUiOptions = {}
): Promise<WebUiHarness> {
  const appJsPath = path.join(PUBLIC_DIR, "app.js");
  if (!fs.existsSync(appJsPath)) {
    throw new Error(
      `WebUI-Asset fehlt: ${appJsPath} — TASK-9 hat src/frontend/public ` +
        "noch nicht geliefert (roter Test erwartet)."
    );
  }
  const code = fs.readFileSync(appJsPath, "utf8");
  const clock = new FakeClock();
  const dom = createDom(clock);
  const fd = createFetchDouble(clock, options, options.baselineSeq ?? 41);

  let uuidCounter = 0;
  const randomUUID = (): string => {
    uuidCounter += 1;
    return `00000000-0000-4000-8000-${String(uuidCounter).padStart(12, "0")}`;
  };

  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(value?: number | string) {
      super(value ?? clock.now);
    }
    static now(): number {
      return clock.now;
    }
  }

  const consoleCalls: string[] = [];
  const capture =
    (level: string) =>
    (...args: unknown[]): void => {
      consoleCalls.push(`[${level}] ${args.map(String).join(" ")}`);
    };

  const sandbox: Record<string, unknown> = {
    document: dom.document,
    fetch: fd,
    setTimeout: clock.setTimeout,
    setInterval: clock.setInterval,
    clearTimeout: clock.clearTimeout,
    clearInterval: clock.clearInterval,
    requestAnimationFrame: (fn: TimerFn): number => clock.setTimeout(fn, 16),
    cancelAnimationFrame: clock.clearTimeout,
    queueMicrotask: (fn: TimerFn): void => clock.run(fn),
    crypto: { randomUUID },
    AbortController,
    URL,
    URLSearchParams,
    DOMException,
    Date: FakeDate,
    performance: { now: (): number => clock.now },
    console: {
      log: capture("log"),
      info: capture("info"),
      warn: capture("warn"),
      error: capture("error"),
      debug: capture("debug"),
    },
    addEventListener: dom.addWindowListener,
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;

  const context = vm.createContext(sandbox);
  vm.runInContext(code, context, { filename: appJsPath });
  dom.fireReady();
  await clock.flush();
  clock.throwErrors();

  return {
    clock,
    dom,
    fd,
    advance: (ms: number) => clock.advance(ms),
    textOf: (id: DomId) => dom.textOf(id),
    resultText: () => dom.textOf("result-text"),
    anyText: () => dom.anyText(),
  };
}
