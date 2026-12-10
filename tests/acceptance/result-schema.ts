// TASK-7 (AC #1): Schema-Prüfung der Ergebnis-Payload ohne JSON-Schema-
// Validator-Abhängigkeit (package.json ist für den Prover gesperrt).
//
// Technik: ein expliziter Mini-Interpreter für genau die Schlüsselwörter,
// die docs/specs/result.schema.json benutzt (type, required,
// additionalProperties, properties, enum, minimum, maximum, format).
// Das Schema wird zur Laufzeit aus der Vertragsdatei gelesen — nicht
// nachgebaut. Unbekannte Schlüsselwörter werfen einen Fehler, damit eine
// Schema-Erweiterung nicht stillschweigend ungeprüft bleibt.
// Die Gegenproben (negative controls) in contract.test.ts beweisen, dass
// der Interpreter jede Verletzung wirklich meldet.
import { readSpec } from "../unit/backend/spec-source.js";

export interface SchemaNode {
  type?: string;
  required?: string[];
  additionalProperties?: boolean;
  properties?: Record<string, SchemaNode>;
  enum?: unknown[];
  minimum?: number;
  maximum?: number;
  format?: string;
}

const SUPPORTED_KEYWORDS = new Set([
  "$schema",
  "$id",
  "title",
  "description",
  "type",
  "required",
  "additionalProperties",
  "properties",
  "enum",
  "minimum",
  "maximum",
  "format",
]);

// UUID v4 in Kleinbuchstaben — identisch zum Muster in rest.yaml
// (CalculationRequest.requestId) und calculator.wsdl (RequestIdType).
const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// UTC, ISO 8601 / RFC 3339 mit Millisekunden-Präzision (result.schema.json
// timestamp.description, z. B. 2026-11-30T19:40:00.123Z).
const DATE_TIME_MS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

export function loadResultSchema(): SchemaNode {
  const parsed: unknown = JSON.parse(
    readSpec("result.schema.json").toString("utf8")
  );
  return parsed as SchemaNode;
}

// Liefert eine Liste von Verletzungen (leer = gültig). Jeder Fund benennt
// den Pfad und den Grund, damit der Test nicht nur "irgendwas falsch" sagt.
export function schemaViolations(
  input: unknown,
  schema: SchemaNode,
  at = "$"
): string[] {
  for (const keyword of Object.keys(schema)) {
    if (!SUPPORTED_KEYWORDS.has(keyword)) {
      throw new Error(
        `Schema-Schlüsselwort "${keyword}" wird vom Mini-Interpreter nicht ` +
          `unterstützt — Prüfung wäre unvollständig (${at}).`
      );
    }
  }

  const errors: string[] = [];

  if (schema.type === "object") {
    if (typeof input !== "object" || input === null || Array.isArray(input)) {
      return [`${at}: kein Objekt`];
    }
    const record = input as Record<string, unknown>;
    for (const key of schema.required ?? []) {
      if (!(key in record)) {
        errors.push(`${at}.${key}: Pflichtfeld fehlt`);
      }
    }
    if (schema.additionalProperties === false) {
      const allowed = new Set(Object.keys(schema.properties ?? {}));
      for (const key of Object.keys(record)) {
        if (!allowed.has(key)) {
          errors.push(`${at}.${key}: unerlaubte zusätzliche Eigenschaft`);
        }
      }
    }
    for (const [key, child] of Object.entries(schema.properties ?? {})) {
      if (key in record) {
        errors.push(...schemaViolations(record[key], child, `${at}.${key}`));
      }
    }
    return errors;
  }

  if (schema.type === "integer") {
    if (typeof input !== "number" || !Number.isInteger(input)) {
      return [`${at}: keine ganze Zahl`];
    }
    if (schema.minimum !== undefined && input < schema.minimum) {
      errors.push(`${at}: ${input} < Minimum ${schema.minimum}`);
    }
    if (schema.maximum !== undefined && input > schema.maximum) {
      errors.push(`${at}: ${input} > Maximum ${schema.maximum}`);
    }
    return errors;
  }

  if (schema.type === "string") {
    if (typeof input !== "string") {
      return [`${at}: kein String`];
    }
    if (schema.enum !== undefined && !schema.enum.includes(input)) {
      errors.push(`${at}: "${input}" nicht in enum`);
    }
    if (schema.format === "uuid" && !UUID_V4.test(input)) {
      errors.push(`${at}: keine UUID v4 (Kleinbuchstaben)`);
    }
    if (schema.format === "date-time") {
      if (!DATE_TIME_MS.test(input) || Number.isNaN(Date.parse(input))) {
        errors.push(`${at}: kein UTC-Zeitstempel mit Millisekunden`);
      }
    }
    return errors;
  }

  if (schema.type !== undefined) {
    throw new Error(`Schema-Typ "${schema.type}" wird nicht unterstützt.`);
  }
  return errors;
}

// Bequeme Assertion für Tests: wirft mit allen Verletzungen, wenn die
// Payload nicht zum Vertrag passt.
export function expectSchemaValid(input: unknown, schema: SchemaNode): void {
  const errors = schemaViolations(input, schema);
  if (errors.length > 0) {
    throw new Error(
      `Payload verletzt result.schema.json:\n${errors.join("\n")}\n` +
        `Payload: ${JSON.stringify(input)}`
    );
  }
}
