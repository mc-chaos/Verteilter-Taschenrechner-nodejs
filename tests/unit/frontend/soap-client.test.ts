// TASK-15 — Rote Tests für den konkreten SOAP-Client (AC #3).
// Ein echter SOAP-Transport gegen einen lokalen HTTP-Server, der das
// Backend spricht (kein echtes Backend nötig). Geprüft wird: der Aufruf
// erreicht das Backend und reicht die Anfrage unverändert weiter; Fault und
// Transportfehler werden als Ablehnung sichtbar; die 5000-ms-Zeitüberschreitung
// greift auf dem echten Transport (nicht nur als generische withTimeout-Hülle).
// Die WSDL ist der echte Vertrag; nur der Endpoint zeigt auf den Testserver.
import http from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createSoapCalculator,
  SOAP_TIMEOUT_MS,
} from "../../../src/frontend/src/soap-calculator.js";
import type { CalculationRequest } from "../../../src/frontend/src/soap-calculator.js";
import { REQUEST_ID } from "./helpers.js";

const WSDL_PATH = fileURLToPath(
  new URL("../../../src/backend/wsdl/calculator.wsdl", import.meta.url)
);

const REQUEST: CalculationRequest = {
  requestId: REQUEST_ID,
  operandA: 3,
  operandB: 4,
  operator: "+",
};

const ACK_XML =
  '<?xml version="1.0" encoding="UTF-8"?>' +
  '<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
  "<soap:Body>" +
  '<CalculateResponse xmlns="urn:taschenrechner:calculator:v1">' +
  "<status>accepted</status>" +
  "</CalculateResponse>" +
  "</soap:Body></soap:Envelope>";

const FAULT_XML =
  '<?xml version="1.0" encoding="UTF-8"?>' +
  '<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
  "<soap:Body><soap:Fault>" +
  "<faultcode>soap:Server</faultcode>" +
  "<faultstring>Datenbank-Write fehlgeschlagen</faultstring>" +
  "</soap:Fault></soap:Body></soap:Envelope>";

type SoapMode = "ack" | "fault" | "hang" | "destroy";

interface ReceivedRequest {
  body: string;
  soapAction: string | undefined;
}

interface SoapBackend {
  endpoint: string;
  received: ReceivedRequest[];
  setMode(mode: SoapMode): void;
  close(): Promise<void>;
}

const backends: SoapBackend[] = [];

async function startSoapBackend(initial: SoapMode): Promise<SoapBackend> {
  let mode = initial;
  const received: ReceivedRequest[] = [];
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      const action = req.headers.soapaction;
      received.push({
        body,
        soapAction: typeof action === "string" ? action : undefined,
      });
      if (mode === "hang") {
        return; // Antwort bleibt aus — der Timeout muss greifen.
      }
      if (mode === "destroy") {
        req.socket.destroy();
        return;
      }
      res.writeHead(200, { "content-type": "text/xml" });
      res.end(mode === "ack" ? ACK_XML : FAULT_XML);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "localhost", resolve));
  const port = (server.address() as AddressInfo).port;
  const backend: SoapBackend = {
    endpoint: `http://localhost:${port}/soap/calculator`,
    received,
    setMode(next: SoapMode) {
      mode = next;
    },
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections();
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
  backends.push(backend);
  return backend;
}

function extractTag(body: string, tag: string): string | undefined {
  const match = body.match(
    new RegExp(`<(?:[\\w-]+:)?${tag}[^>]*>([\\s\\S]*?)</(?:[\\w-]+:)?${tag}>`)
  );
  return match ? match[1] : undefined;
}

afterEach(async () => {
  await Promise.all(backends.splice(0).map((backend) => backend.close()));
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("createSoapCalculator — echter Transport zum Backend", () => {
  it("ruft das Backend per SOAP auf und reicht die Anfrage unverändert weiter", async () => {
    const backend = await startSoapBackend("ack");
    const calculator = await createSoapCalculator({
      wsdl: WSDL_PATH,
      endpoint: backend.endpoint,
    });
    await expect(calculator.calculate(REQUEST)).resolves.toBeUndefined();
    expect(backend.received.length).toBe(1);
    const sent = backend.received[0];
    // SOAP 1.1 schreibt den SOAPAction-Header quoted vor; node-soap sendet
    // den WSDL-Wert deshalb in Anführungszeichen. Wir strippen genau die
    // umschließenden Quotes und vergleichen gegen den WSDL-Wert
    // (soap:operation soapAction). Ein fehlender oder falscher Wert fällt
    // weiterhin auf: die strikte Gleichheit gegen die WSDL-Referenz bleibt.
    expect(sent.soapAction).toBeDefined();
    const unquotedAction = sent.soapAction?.replace(/^"(.*)"$/, "$1");
    expect(unquotedAction).toBe("urn:taschenrechner:calculator:v1#Calculate");
    expect(sent.body).toContain("CalculateRequest");
    expect(extractTag(sent.body, "requestId")).toBe(REQUEST_ID);
    expect(extractTag(sent.body, "operandA")).toBe("3");
    expect(extractTag(sent.body, "operandB")).toBe("4");
    expect(extractTag(sent.body, "operator")).toBe("+");
  });

  it("reicht einen SOAP-Fault als Ablehnung weiter", async () => {
    const backend = await startSoapBackend("fault");
    const calculator = await createSoapCalculator({
      wsdl: WSDL_PATH,
      endpoint: backend.endpoint,
    });
    await expect(calculator.calculate(REQUEST)).rejects.toThrow(
      "Datenbank-Write fehlgeschlagen"
    );
    expect(backend.received.length).toBe(1);
  });

  it("reicht einen Transportfehler als Ablehnung weiter", async () => {
    const backend = await startSoapBackend("destroy");
    const calculator = await createSoapCalculator({
      wsdl: WSDL_PATH,
      endpoint: backend.endpoint,
    });
    await expect(calculator.calculate(REQUEST)).rejects.toThrow();
    expect(backend.received.length).toBe(1);
  });
});

describe("createSoapCalculator — 5000-ms-Zeitüberschreitung auf echtem Transport", () => {
  it("lehnt nach 5000 ms ab, wenn das Backend die SOAP-Antwort ausbleiben lässt", async () => {
    const backend = await startSoapBackend("hang");
    // Client mit echten Timern erzeugen (WSDL-Datei laden), dann nur die
    // Timeout-Uhr fälschen: der HTTP-Transport bleibt echte I/O.
    const calculator = await createSoapCalculator({
      wsdl: WSDL_PATH,
      endpoint: backend.endpoint,
    });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let outcome: "pending" | "resolved" | "rejected" = "pending";
    let reason: unknown;
    const pending = calculator.calculate(REQUEST);
    pending.then(
      () => {
        outcome = "resolved";
      },
      (error: unknown) => {
        outcome = "rejected";
        reason = error;
      }
    );
    // Warten, bis die Anfrage den Testserver wirklich erreicht hat (echtes
    // setImmediate ist nicht gefälscht).
    for (let i = 0; i < 1000 && backend.received.length === 0; i++) {
      await new Promise<void>((resolve) => setImmediate(resolve));
    }
    expect(backend.received.length).toBe(1);
    // Vor Ablauf der 5000 ms darf keine Ablehnung kommen.
    await vi.advanceTimersByTimeAsync(SOAP_TIMEOUT_MS - 1);
    expect(outcome).toBe("pending");
    await vi.advanceTimersByTimeAsync(1);
    expect(outcome).toBe("rejected");
    expect(reason).toBeInstanceOf(Error);
    expect((reason as Error).message).toBe(
      "SOAP-Zeitüberschreitung nach 5000 ms"
    );
  });
});
