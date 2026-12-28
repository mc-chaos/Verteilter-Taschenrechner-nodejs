// TASK-43 — Konfiguration für die gRPC-Vertrags- und Integrationstests.
// Der Proto-Pfad und der Backend-gRPC-Port sind wie in den übrigen Tests
// über Umgebungsvariablen überschreibbar; Standard sind der Vertrag aus
// docs/specs (PROTO_PATH) und Port 8151 (ADR-015).
import { specFile } from "./spec-source.js";

export const DEFAULT_GRPC_PORT = 8151;

export const GRPC_PORT = Number(
  process.env["BACKEND_GRPC_PORT"] ??
    process.env["GRPC_PORT"] ??
    DEFAULT_GRPC_PORT
);

export const GRPC_PROTO_PATH =
  process.env["PROTO_PATH"] ?? specFile("calculator.proto");
