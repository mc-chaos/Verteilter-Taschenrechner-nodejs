// Gemeinsame Hilfen und Testdoubles für die Unit-Tests des Frontend-Kerns
// (TASK-5). Die Tests laufen ohne Backend, Broker und Datenbank: SOAP, DB und
// MQTT werden über die unten typisierten Schnittstellen ersetzt.
//
// Die importierten Module sind der Vertrag, den der Smith implementiert:
//   src/frontend/src/result-store.ts
//   src/frontend/src/history-repository.ts
//   src/frontend/src/soap-calculator.ts
//   src/frontend/src/mqtt-subscriber.ts
//   src/frontend/src/app.ts
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { CalculationResult } from "../../../src/frontend/src/result-store.js";
import type {
  HistoryQuery,
  HistoryRepository,
} from "../../../src/frontend/src/history-repository.js";

// Deterministische UUID v4 (Kleinbuchstaben) aus rest.yaml, gültig nach
// CalculationRequest.requestId.
export const REQUEST_ID = "3f2b8c1e-9d4a-4f6b-8c2e-1a5d7e9f0b3c";
export const OTHER_REQUEST_ID = "7c1d9e2f-3a5b-4c7d-9e8f-0a1b2c3d4e5f";

export const RESULT_TOPIC = "taschenrechner/result";

// Gültiger POST-Körper nach rest.yaml CalculationRequest.
export function validRequest(
  overrides: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    requestId: REQUEST_ID,
    operandA: 3,
    operandB: 4,
    operator: "+",
    ...overrides,
  };
}

// Gültiger Ergebnis-Payload nach result.schema.json.
export function makeResult(
  seq: number,
  overrides: Partial<CalculationResult> = {}
): CalculationResult {
  return {
    seq,
    requestId: REQUEST_ID,
    operandA: 3,
    operandB: 4,
    operator: "+",
    result: 7,
    timestamp: "2026-11-30T19:40:00.123Z",
    ...overrides,
  };
}

// DB-Double für I-4: bildet die SQL-Semantik aus database.md §4 ab
// (WHERE seq < :beforeSeq, ORDER BY seq DESC, LIMIT :limit) und zeichnet
// jede Anfrage auf. Lässt der App-Code limit oder beforeSeq weg, liefert
// das Double mehr bzw. ungefilterte Zeilen — die Tests schlagen dann fehl.
export interface FakeHistory extends HistoryRepository {
  calls: HistoryQuery[];
}

export function fakeHistory(
  rows: CalculationResult[],
  failure?: Error
): FakeHistory {
  const calls: HistoryQuery[] = [];
  return {
    calls,
    fetchPage(query: HistoryQuery): Promise<CalculationResult[]> {
      calls.push(query);
      if (failure) {
        return Promise.reject(failure);
      }
      const beforeSeq = query.beforeSeq;
      const filtered =
        beforeSeq === undefined
          ? [...rows]
          : rows.filter((row) => row.seq < beforeSeq);
      filtered.sort((a, b) => b.seq - a.seq);
      return Promise.resolve(filtered.slice(0, query.limit));
    },
  };
}

export interface TestServer {
  baseUrl: string;
  close(): Promise<void>;
}

// Startet die Express-App auf einem ephemeren Port, standardmäßig am
// Loopback (NFR-06: keine Bindung an externe Schnittstellen). Tests, die
// verschiedene Quell-IPs brauchen, übergeben explizit 127.0.0.1.
export async function startServer(
  app: {
    listen(port: number, host: string): Server;
  },
  host = "localhost"
): Promise<TestServer> {
  const server = app.listen(0, host);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address() as AddressInfo;
  return {
    baseUrl: `http://${host}:${address.port}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections();
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

export async function postJson(
  baseUrl: string,
  body: unknown
): Promise<Response> {
  return fetch(`${baseUrl}/api/calculation`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}
