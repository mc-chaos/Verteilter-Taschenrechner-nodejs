// TASK-65.1.2: Schema-getriebener Validierer fuer docs/specs/result.schema.json.
// Er implementiert genau die JSON-Schema-2020-12-Keywords, die der Vertrag
// benutzt (type, required, additionalProperties, properties, minimum,
// maximum, enum, const, format). Kein neues npm-Paket noetig; das im Root
// vorhandene ajv@6 (eslint-Abhaengigkeit) kann 2020-12 nicht und wird bewusst
// nicht verwendet. Der Validierer liest die normative Schema-Datei zur
// Laufzeit: die Tests pruefen den Vertrag, keine kopierte Schema-Definition.
//
// format "uuid": Der Vertrag verlangt UUID v4 in Kleinbuchstaben
// (result.schema.json-Beschreibung, Muster aus rest.yaml CalculationRequest).
// format "date-time": UTC mit Millisekunden und Z (result.schema.json).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SCHEMA_PATH = fileURLToPath(
  new URL("../../docs/specs/result.schema.json", import.meta.url)
);

export interface SchemaNode {
  type?: string;
  properties?: Record<string, SchemaNode>;
  required?: string[];
  additionalProperties?: boolean;
  minimum?: number;
  maximum?: number;
  enum?: unknown[];
  const?: unknown;
  format?: string;
}

export interface ResultSchemaDocument extends SchemaNode {
  $schema: string;
  $id: string;
  title: string;
}

export function loadResultSchema(): ResultSchemaDocument {
  return JSON.parse(readFileSync(SCHEMA_PATH, "utf8")) as ResultSchemaDocument;
}

const UUID_V4_LOWER =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ISO_MS_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/** Liefert eine Fehlerliste; leer = gueltig gegen result.schema.json. */
export function validateResultPayload(value: unknown): string[] {
  return validateNode(value, loadResultSchema(), "$");
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateNode(
  value: unknown,
  node: SchemaNode,
  path: string
): string[] {
  const errors: string[] = [];
  if (node.const !== undefined && value !== node.const) {
    errors.push(`${path}: erwartet const ${JSON.stringify(node.const)}`);
  }
  if (node.enum !== undefined && !node.enum.includes(value)) {
    errors.push(`${path}: Wert nicht im enum ${JSON.stringify(node.enum)}`);
  }
  if (node.type === "object") {
    if (!isPlainObject(value)) {
      return [`${path}: kein Objekt`];
    }
    for (const key of node.required ?? []) {
      if (!(key in value)) {
        errors.push(`${path}.${key}: Pflichtfeld fehlt`);
      }
    }
    if (node.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!(key in (node.properties ?? {}))) {
          errors.push(`${path}.${key}: zusaetzliche Eigenschaft verboten`);
        }
      }
    }
    for (const [key, child] of Object.entries(node.properties ?? {})) {
      if (key in value) {
        errors.push(...validateNode(value[key], child, `${path}.${key}`));
      }
    }
    return errors;
  }
  if (node.type === "integer") {
    if (typeof value !== "number" || !Number.isInteger(value)) {
      return [`${path}: keine ganze Zahl`];
    }
    if (node.minimum !== undefined && value < node.minimum) {
      errors.push(`${path}: kleiner als Minimum ${node.minimum}`);
    }
    if (node.maximum !== undefined && value > node.maximum) {
      errors.push(`${path}: groesser als Maximum ${node.maximum}`);
    }
    return errors;
  }
  if (node.type === "string") {
    if (typeof value !== "string") {
      return [`${path}: kein String`];
    }
    if (node.format === "uuid" && !UUID_V4_LOWER.test(value)) {
      errors.push(`${path}: keine UUID v4 in Kleinbuchstaben`);
    }
    if (node.format === "date-time") {
      if (!ISO_MS_UTC.test(value) || Number.isNaN(Date.parse(value))) {
        errors.push(`${path}: kein ISO-8601-UTC-Zeitstempel mit Millisekunden`);
      }
    }
    return errors;
  }
  return errors;
}
