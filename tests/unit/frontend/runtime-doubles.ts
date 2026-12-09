// TASK-15 — Testdoubles für die Frontend-Laufzeit-Bausteine.
// Die Tests laufen ohne Backend, Broker und Datenbank. Statt eines echten
// PostgreSQL wird ein pg-Client-Double eingesetzt, das die vom Repository
// erzeugte SQL treu ausführt (WHERE seq < :beforeSeq, ORDER BY seq DESC,
// LIMIT :limit aus database.md §4). Das Double hartkodiert die Semantik
// NICHT: es interpretiert die SQL des Produktcodes. Lässt der Code eine
// Klausel weg, liefert das Double entsprechend mehr/ungefilterte/unsortierte
// Zeilen und die Tests schlagen fehl. Die Zeilenform spiegelt die pg-Defaults
// (BIGINT als String, INTEGER als Zahl, TIMESTAMPTZ als Date).
import fs from "node:fs";
import path from "node:path";
import type { MqttClientLike } from "../../../src/frontend/src/mqtt-subscriber.js";
import { OTHER_REQUEST_ID, REQUEST_ID } from "./helpers.js";

// Physische Zeilenform nach ADR-006 / database.md §2, wie pg sie mit
// Standard-Type-Parsers liefert: int8 (seq, result) als String, int4
// (operand_a, operand_b) als Zahl, timestamptz (created_at) als Date.
export interface DbRow {
  seq: string;
  request_id: string;
  operand_a: number;
  operand_b: number;
  operator: string;
  result: string;
  created_at: Date;
}

export function makeDbRow(seq: number, overrides: Partial<DbRow> = {}): DbRow {
  return {
    seq: String(seq),
    request_id: REQUEST_ID,
    operand_a: 3,
    operand_b: 4,
    operator: "+",
    result: "7",
    created_at: new Date("2026-11-30T19:40:00.123Z"),
    ...overrides,
  };
}

// Zwölf deterministische Zeilen seq 31..42 in AUFSTEIGENDER Tabellenordnung.
// Fehlt ORDER BY seq DESC, liefert das Double sie aufsteigend — der Test fällt.
export function twelveDbRows(): DbRow[] {
  return Array.from({ length: 12 }, (_, i) =>
    makeDbRow(31 + i, { request_id: OTHER_REQUEST_ID })
  );
}

export interface SqlShape {
  isSelect: boolean;
  table: string | undefined;
  hasWhereSeqLess: boolean;
  whereSeqLessThan: number | undefined;
  orderDir: "desc" | "asc" | undefined;
  limit: number | undefined;
}

// Zerlegt die History-SQL in ihre Klauseln. Wird sowohl vom ausführenden
// Double als auch von den strukturellen Zusicherungen benutzt.
export function analyzeHistorySql(
  text: string,
  values: unknown[] = []
): SqlShape {
  const lower = text.replace(/\s+/g, " ").trim().toLowerCase();
  const tableMatch = lower.match(/from\s+([a-z_][a-z0-9_]*)/);
  const whereMatch = lower.match(/where\s+(?:calculation\.)?seq\s*<\s*\$(\d+)/);
  const orderMatch = lower.match(
    /order\s+by\s+(?:calculation\.)?seq\s+(desc|asc)/
  );
  const limitParam = lower.match(/limit\s+\$(\d+)/);
  const limitLiteral = lower.match(/limit\s+(\d+)/);
  let limit: number | undefined;
  if (limitParam) {
    limit = Number(values[Number(limitParam[1]) - 1]);
  } else if (limitLiteral) {
    limit = Number(limitLiteral[1]);
  }
  return {
    isSelect: lower.startsWith("select"),
    table: tableMatch ? tableMatch[1] : undefined,
    hasWhereSeqLess: whereMatch !== null,
    whereSeqLessThan: whereMatch
      ? Number(values[Number(whereMatch[1]) - 1])
      : undefined,
    orderDir: orderMatch ? (orderMatch[1] as "desc" | "asc") : undefined,
    limit,
  };
}

export interface PgQueryCall {
  text: string;
  values: unknown[];
}

export interface FakePgClient {
  calls: PgQueryCall[];
  query(text: string, values?: unknown[]): Promise<{ rows: DbRow[] }>;
}

// Führt die SELECT-SQL des Repositorys gegen die In-Memory-Tabelle aus.
// Ein Nicht-SELECT (Schreibzugriff) wirft — der Frontend-Service darf nur
// lesen (database.md §4, read-only).
function executeSelect(
  table: DbRow[],
  text: string,
  values: unknown[]
): DbRow[] {
  const shape = analyzeHistorySql(text, values);
  if (!shape.isSelect) {
    throw new Error(
      `History-Repository darf nur lesen (SELECT), erhielt: ${text}`
    );
  }
  let rows = table.map((row) => ({ ...row }));
  if (shape.hasWhereSeqLess && shape.whereSeqLessThan !== undefined) {
    const bound = shape.whereSeqLessThan;
    rows = rows.filter((row) => Number(row.seq) < bound);
  }
  if (shape.orderDir) {
    const dir = shape.orderDir === "desc" ? -1 : 1;
    rows.sort((a, b) => dir * (Number(a.seq) - Number(b.seq)));
  }
  if (shape.limit !== undefined) {
    rows = rows.slice(0, shape.limit);
  }
  return rows;
}

export function createFakePg(table: DbRow[], failure?: Error): FakePgClient {
  const calls: PgQueryCall[] = [];
  return {
    calls,
    query(text: string, values: unknown[] = []) {
      calls.push({ text, values });
      if (failure) {
        return Promise.reject(failure);
      }
      return Promise.resolve({ rows: executeSelect(table, text, values) });
    },
  };
}

// MQTT-Double wie in mqtt-subscriber.test.ts: zeichnet Abonnements auf und
// erlaubt das Emitieren einer Nachricht an den registrierten Handler.
export interface FakeMqttClient extends MqttClientLike {
  subscriptions: Array<{ topic: string; opts: { qos: 1 } }>;
  hasHandler(): boolean;
  emit(topic: string, payload: string | Buffer): void;
}

export function createFakeMqtt(): FakeMqttClient {
  const subscriptions: Array<{ topic: string; opts: { qos: 1 } }> = [];
  let handler: ((topic: string, payload: Buffer) => void) | undefined;
  return {
    subscriptions,
    subscribe(topic: string, opts: { qos: 1 }) {
      subscriptions.push({ topic, opts });
    },
    on(_event: "message", listener: (topic: string, payload: Buffer) => void) {
      handler = listener;
    },
    hasHandler() {
      return handler !== undefined;
    },
    emit(topic: string, payload: string | Buffer) {
      if (!handler) {
        throw new Error("kein Message-Handler registriert");
      }
      handler(
        topic,
        typeof payload === "string" ? Buffer.from(payload, "utf8") : payload
      );
    },
  };
}

// Statische WebUI-Fixtures. TASK-9 liefert src/frontend/public erst später;
// die Routen-Tests injizieren deshalb ein eigenes Verzeichnis unter tmp/
// (gitignored) mit deterministischem Inhalt und prüfen die ausgelieferten
// Bytes gegen genau diesen Inhalt.
export interface StaticFixtures {
  dir: string;
  files: Record<string, string>;
  cleanup(): void;
}

export function createStaticFixtures(): StaticFixtures {
  const tmpRoot = path.join(process.cwd(), "tmp");
  fs.mkdirSync(tmpRoot, { recursive: true });
  const dir = fs.mkdtempSync(path.join(tmpRoot, "frontend-static-"));
  const files: Record<string, string> = {
    "index.html":
      '<!doctype html>\n<html lang="de">\n<head><title>Taschenrechner</title></head>\n<body><h1>Taschenrechner-Fixture</h1></body>\n</html>\n',
    "app.js":
      '// WebUI-Skript (Fixture)\nconsole.log("taschenrechner-static-fixture");\n',
    "style.css":
      "/* WebUI-Stil (Fixture) */\nbody { font-family: sans-serif; }\n",
  };
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), content);
  }
  return {
    dir,
    files,
    cleanup: () => fs.rmSync(dir, { recursive: true, force: true }),
  };
}
