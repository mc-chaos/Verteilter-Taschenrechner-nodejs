// TASK-65.1.2: Dynamischer Import kuenftiger Implementierungsmodule.
// Der Specifier ist eine Variable, damit TypeScript das noch nicht
// existierende Modul nicht statisch aufloest: Lint/Typecheck bleiben gruen,
// der Import scheitert erst zur Laufzeit (RED-Grund der Vertragstests).
// Sobald smith das Modul anlegt, laedt Vitest es ueber seinen Vite-Runner
// (auch .ts-Dateien) und die Tests koennen gruen werden.
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO_ROOT = fileURLToPath(new URL("../..", import.meta.url));

export function futureImport<T>(relFromRepoRoot: string): Promise<T> {
  const specifier = pathToFileURL(join(REPO_ROOT, relFromRepoRoot)).href;
  return import(/* @vite-ignore */ specifier) as Promise<T>;
}
