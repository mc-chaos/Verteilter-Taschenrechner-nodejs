// SOAP-Endpoint über echten Transport (TASK-13, AC 2/3/4).
//
// Strategie: Integrationstest gegen einen echten SOAP-Server auf einem
// ephemeren Loopback-Port (NFR-06). DB und MQTT bleiben Testdoubles an der
// Systemgrenze; es läuft kein echter Stack (kein Broker, keine Datenbank).
// Der SOAP-Client ist die Library `soap` 1.14.2 (ADR-005) gegen die
// byte-identische Vertrags-WSDL src/backend/wsdl/calculator.wsdl.
//
// Vertrag für die Implementierung (Smith), definiert durch diese Tests:
// src/backend/src/index.ts exportiert eine Fabrik
//   createSoapServer({ port, deps }): Promise<SoapEndpointHandle>
// mit deps = CalculateHandlerDeps aus service.ts (db, mqtt, now werden
// injiziert und an createCalculateHandler durchgereicht). port = 0 wählt
// einen ephemeren Port. Der Server bindet ausschließlich an 127.0.0.1
// (NFR-06) und bedient die Operation Calculate der Vertrags-WSDL unter
// dem Pfad /soap/calculator (SOAP 1.1, document/literal wrapped,
// Namespace urn:taschenrechner:calculator:v1, ADR-005).
// Der Handle meldet { url, host, port } und close() gibt den Port frei.
//
// Geprüft wird Verhalten auf dem Draht, nicht die Library: Ack-only ohne
// jedes Ergebnisfeld (auch im rohen XML), soap:Client bei Schema-/Range-
// Verstößen, soap:Server bei DB-Write-Fehler ohne MQTT-Publish, Reihenfolge
// Write → Publish → Ack über den echten Transport und Erreichbarkeit per
// rohem HTTP-POST. Die 5000-ms-Zeitüberschreitung gehört zur Frontend-Seite
// (TASK-15) und wird hier nicht geprüft.
import { describe, it, expect, beforeAll, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import * as soap from "soap";
import type { CalculateHandlerDeps } from "../../../src/backend/src/service";
import {
  validRequest,
  recordingDb,
  recordingMqtt,
  fixedNow,
  REQUEST_ID,
  TIMESTAMP,
} from "./doubles";
import { repoRoot } from "./spec-source";

// --- Vertragstypen der Server-Fabrik (die Schnittstelle, die der Smith baut)

interface SoapEndpointHandle {
  url: string;
  host: string;
  port: number;
  close: () => Promise<void>;
}

type SoapServerFactory = (options: {
  port: number;
  deps: CalculateHandlerDeps;
}) => Promise<SoapEndpointHandle>;

type SoapClient = Awaited<ReturnType<typeof soap.createClientAsync>>;

interface WireFault {
  faultcode?: unknown;
  faultstring?: unknown;
}

interface WireFaultError {
  message?: unknown;
  body?: unknown;
  root?: { Envelope?: { Body?: { Fault?: WireFault } } };
}

// --- Konstanten aus dem Vertrag (calculator.wsdl, mqtt.md, ADR-005)

const WSDL_PATH = path.join(
  repoRoot,
  "src",
  "backend",
  "wsdl",
  "calculator.wsdl"
);
const SOAP_11_ENVELOPE_NS = "http://schemas.xmlsoap.org/soap/envelope/";
const ENDPOINT_PATH = "/soap/calculator";
const LOOPBACK_HOST = "127.0.0.1";
// 0100007F ist die Hex-Form der Loopback-Adresse in /proc/net/tcp.
const LOOPBACK_HEX = "0100007F";

let client: SoapClient;

beforeAll(async () => {
  client = await soap.createClientAsync(WSDL_PATH);
});

// --- Hilfsfunktionen

async function startEndpoint(
  deps: CalculateHandlerDeps
): Promise<SoapEndpointHandle> {
  const mod = (await import("../../../src/backend/src/index")) as Record<
    string,
    unknown
  >;
  expect(
    typeof mod.createSoapServer,
    "src/backend/src/index.ts muss die Fabrik createSoapServer exportieren (TASK-13)"
  ).toBe("function");
  const factory = mod.createSoapServer as SoapServerFactory;
  const handle = await factory({ port: 0, deps });
  expect(handle.host).toBe(LOOPBACK_HOST);
  expect(Number.isInteger(handle.port)).toBe(true);
  expect(handle.port).toBeGreaterThan(0);
  expect(handle.url).toBe(
    `http://${handle.host}:${handle.port}${ENDPOINT_PATH}`
  );
  return handle;
}

async function withEndpoint<T>(
  deps: CalculateHandlerDeps,
  run: (handle: SoapEndpointHandle) => Promise<T>
): Promise<T> {
  const handle = await startEndpoint(deps);
  client.setEndpoint(handle.url);
  try {
    return await run(handle);
  } finally {
    await handle.close();
  }
}

// Ruft Calculate auf und erwartet eine Ablehnung mit SOAP-Fault.
async function callForFault(
  args: Record<string, unknown>
): Promise<WireFaultError> {
  let faultError: WireFaultError | undefined;
  let unexpectedResult: unknown;
  await client.CalculateAsync(args).then(
    (result) => {
      unexpectedResult = result;
    },
    (error: unknown) => {
      faultError = error as WireFaultError;
    }
  );
  expect(
    unexpectedResult,
    "Der Aufruf muss mit einem SOAP-Fault abgelehnt werden, nicht mit einer Antwort"
  ).toBeUndefined();
  expect(faultError).toBeDefined();
  return faultError as WireFaultError;
}

// Tatsächliche Listener-Adressen eines Ports aus den Kernel-Tabellen.
// Beweist die Bindung unabhängig von den Angaben des Server-Handles:
// nur 0100007F (Loopback) ist zulässig, nicht 00000000 (Wildcard) und
// nicht ::/::1. Zustand 0A = LISTEN.
// Die Spalten werden über die Kopfzeile nach Namen aufgelöst (sl,
// local_address, rem_address bzw. remote_address, st, …), nicht nach
// fester Position: cols[0] ist die Slot-Nummer, nicht die Adresse.
function listenersOnPort(port: number): string[] {
  const hexPort = port.toString(16).toUpperCase().padStart(4, "0");
  const found: string[] = [];
  for (const table of ["/proc/net/tcp", "/proc/net/tcp6"]) {
    const lines = readFileSync(table, "utf8").split("\n");
    const header = lines[0].trim().split(/\s+/);
    const localIdx = header.indexOf("local_address");
    const stateIdx = header.indexOf("st");
    expect(
      localIdx,
      `Spalte local_address fehlt in der Kopfzeile von ${table}`
    ).toBeGreaterThanOrEqual(0);
    expect(
      stateIdx,
      `Spalte st fehlt in der Kopfzeile von ${table}`
    ).toBeGreaterThanOrEqual(0);
    for (const line of lines.slice(1)) {
      const cols = line.trim().split(/\s+/);
      if (cols.length <= Math.max(localIdx, stateIdx)) continue;
      const [addr, localPort] = cols[localIdx].split(":");
      if (localPort === hexPort && cols[stateIdx] === "0A") found.push(addr);
    }
  }
  return found;
}

// --- Tests

describe(
  "SOAP-Endpoint über echten Transport (TASK-13, AC 2/3/4)",
  { timeout: 20000 },
  () => {
    it("bindet nur an Loopback, meldet den ephemeren Port und gibt ihn beim Schließen frei (NFR-06)", async () => {
      const deps: CalculateHandlerDeps = {
        db: recordingDb(),
        mqtt: recordingMqtt(),
        now: fixedNow,
      };
      const handle = await startEndpoint(deps);
      try {
        // Genau ein Listener, und zwar auf Loopback — kein Wildcard, kein IPv6.
        expect(listenersOnPort(handle.port)).toEqual([LOOPBACK_HEX]);
      } finally {
        await handle.close();
      }
      expect(listenersOnPort(handle.port)).toEqual([]);
    });

    it("gültiger Calculate-Aufruf über den SOAP-Client: Antwort ausschließlich accepted, ohne Ergebnisfelder (AC 2)", async () => {
      const db = recordingDb(42);
      const mqtt = recordingMqtt();
      await withEndpoint({ db, mqtt, now: fixedNow }, async () => {
        const [result, rawResponse] =
          await client.CalculateAsync(validRequest());

        // Ack-only auf der parsed Ebene: exakt ein Feld, keine Ergebnisfelder.
        expect(result).toEqual({ status: "accepted" });
        expect(Object.keys(result)).toEqual(["status"]);
        expect(result).not.toHaveProperty("result");
        expect(result).not.toHaveProperty("seq");
        expect(result).not.toHaveProperty("timestamp");
        expect(result).not.toHaveProperty("requestId");

        // Ack-only auf dem Draht: SOAP 1.1, genau ein status-Element,
        // kein Ergebnis-, seq-, Zeitstempel- oder requestId-Element.
        expect(rawResponse).toContain(SOAP_11_ENVELOPE_NS);
        expect(rawResponse).not.toMatch(
          /<(?:[\w.-]+:)?(?:result|seq|timestamp|requestId)\b/i
        );
        const body = rawResponse.match(
          /<(?:[\w.-]+:)?Body[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?Body>/
        );
        expect(body?.[1]).toMatch(
          /^\s*<(?:[\w.-]+:)?CalculateResponse\b[^>]*>\s*<(?:[\w.-]+:)?status\b[^>]*>accepted<\/(?:[\w.-]+:)?status>\s*<\/(?:[\w.-]+:)?CalculateResponse>\s*$/
        );

        // Der Aufruf hat die gesamte Pipeline durchlaufen: DB-Record und
        // MQTT-Payload mit den Werten des Requests und seq aus dem DB-Double.
        expect(db.records).toEqual([
          {
            requestId: REQUEST_ID,
            operandA: 3,
            operandB: 4,
            operator: "+",
            result: 7,
            timestamp: TIMESTAMP,
          },
        ]);
        expect(mqtt.messages).toHaveLength(1);
        expect(mqtt.messages[0].topic).toBe("taschenrechner/result");
        expect(mqtt.messages[0].options).toEqual({ qos: 1, retain: false });
        expect(JSON.parse(mqtt.messages[0].payload)).toEqual({
          seq: 42,
          requestId: REQUEST_ID,
          operandA: 3,
          operandB: 4,
          operator: "+",
          result: 7,
          timestamp: TIMESTAMP,
        });
      });
    });

    it.each([
      ["operandA = 0", { operandA: 0 }],
      ["operandA = 10000", { operandA: 10000 }],
      ["operandB = 0", { operandB: 0 }],
      ["operandB = 1.5 (nicht ganzzahlig)", { operandB: 1.5 }],
      ['operandB = "abc"', { operandB: "abc" }],
      ['operator = "%"', { operator: "%" }],
      ["requestId ungültig", { requestId: "not-a-uuid" }],
      [
        "requestId UUIDv1",
        { requestId: "3f2b8c1e-9d4a-1f6b-8c2e-1a5d7e9f0b3c" },
      ],
      ["requestId fehlt", { requestId: undefined }],
    ])(
      "ungültiger Request über den Draht: %s → soap:Client, kein Write, kein Publish (AC 3)",
      async (_label, overrides) => {
        const db = recordingDb();
        const mqtt = recordingMqtt();
        await withEndpoint({ db, mqtt, now: fixedNow }, async () => {
          const error = await callForFault(validRequest(overrides));
          const fault = error.root?.Envelope?.Body?.Fault;
          expect(fault?.faultcode).toBe("soap:Client");
          expect(typeof fault?.faultstring).toBe("string");
          // Echter SOAP-1.1-Fault auf dem Draht, nicht nur ein Client-Fehler.
          expect(String(error.body)).toContain(SOAP_11_ENVELOPE_NS);
          expect(String(error.body)).toMatch(/<(?:[\w.-]+:)?Fault\b/);
          expect(db.insert).not.toHaveBeenCalled();
          expect(mqtt.publish).not.toHaveBeenCalled();
          expect(mqtt.messages).toHaveLength(0);
        });
      }
    );

    it("DB-Write-Fehler über den Draht: soap:Server und kein MQTT-Publish (AC 3)", async () => {
      const db = {
        insert: vi.fn(async () => {
          throw new Error("DB nicht erreichbar");
        }),
      };
      const mqtt = recordingMqtt();
      await withEndpoint({ db, mqtt, now: fixedNow }, async () => {
        const error = await callForFault(validRequest());
        const fault = error.root?.Envelope?.Body?.Fault;
        expect(fault?.faultcode).toBe("soap:Server");
        expect(typeof fault?.faultstring).toBe("string");
        expect(String(error.message)).toContain("soap:Server");
        expect(String(error.body)).toContain(SOAP_11_ENVELOPE_NS);
        expect(String(error.body)).toMatch(/<(?:[\w.-]+:)?Fault\b/);
        // Schärfste Prüfung: der interne Fehler darf keinen Publish auslösen.
        expect(db.insert).toHaveBeenCalledTimes(1);
        expect(mqtt.publish).not.toHaveBeenCalled();
        expect(mqtt.messages).toHaveLength(0);
      });
    });

    it("Reihenfolge über den echten Transport: DB-Write → MQTT-Publish → Ack (AC 3/4)", async () => {
      const events: string[] = [];
      const db = {
        insert: vi.fn(async () => {
          events.push("db:write");
          return { seq: 7 };
        }),
      };
      const mqtt = {
        publish: vi.fn(async () => {
          events.push("mqtt:publish");
        }),
      };
      await withEndpoint({ db, mqtt, now: fixedNow }, async () => {
        const [result] = await client.CalculateAsync(validRequest());
        // Das Ack-Ereignis wird erst nach Empfang der Antwort über den
        // echten Transport protokolliert.
        events.push("soap:ack");
        expect(result).toEqual({ status: "accepted" });
        expect(events).toEqual(["db:write", "mqtt:publish", "soap:ack"]);
      });
    });

    it("roher SOAP-1.1-HTTP-POST an /soap/calculator erreicht das Backend und erhält Ack (AC 2/4)", async () => {
      const db = recordingDb(42);
      const mqtt = recordingMqtt();
      await withEndpoint({ db, mqtt, now: fixedNow }, async (handle) => {
        // Handgebauter SOAP-1.1-Request ohne die soap-Library: beweist,
        // dass der Endpoint über echten HTTP-Transport erreichbar ist.
        const envelope = [
          '<?xml version="1.0" encoding="utf-8"?>',
          `<soap:Envelope xmlns:soap="${SOAP_11_ENVELOPE_NS}" xmlns:tns="urn:taschenrechner:calculator:v1">`,
          "<soap:Body><tns:CalculateRequest>",
          `<tns:requestId>${REQUEST_ID}</tns:requestId>`,
          "<tns:operandA>3</tns:operandA><tns:operandB>4</tns:operandB><tns:operator>+</tns:operator>",
          "</tns:CalculateRequest></soap:Body></soap:Envelope>",
        ].join("");
        const response = await fetch(handle.url, {
          method: "POST",
          headers: {
            "Content-Type": "text/xml; charset=utf-8",
            SOAPAction: '"urn:taschenrechner:calculator:v1#Calculate"',
          },
          body: envelope,
        });
        expect(response.status).toBe(200);
        expect(response.headers.get("content-type")).toContain("text/xml");
        const text = await response.text();
        expect(text).toContain(SOAP_11_ENVELOPE_NS);
        expect(text).toMatch(/<(?:[\w.-]+:)?status\b[^>]*>accepted</);
        expect(text).not.toMatch(
          /<(?:[\w.-]+:)?(?:result|seq|timestamp|requestId)\b/i
        );
        expect(db.records).toHaveLength(1);
        expect(db.records[0].requestId).toBe(REQUEST_ID);
        expect(mqtt.messages).toHaveLength(1);
        expect(JSON.parse(mqtt.messages[0].payload).result).toBe(7);
      });
    });
  }
);
