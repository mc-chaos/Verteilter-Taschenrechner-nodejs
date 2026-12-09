// Hilfsmittel: Auflösung der Vertragsquelle (docs/specs), nur lesend.
// Die Spezifikation wird nicht in diesen Worktree kopiert. In einem Worktree
// liegt sie im Haupt-Checkout (Projektwurzel); nach dem Merge liegt sie lokal.
// Wir suchen sie ab der Worktree-Wurzel aufwärts im nächsten docs/specs.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)); // tests/unit/backend
export const repoRoot = path.resolve(here, '../../..'); // Worktree-Wurzel

function findSpecDir(name: string): string {
  let dir = repoRoot;
  for (let i = 0; i < 8; i++) {
    const candidate = path.join(dir, 'docs', 'specs', name);
    if (existsSync(candidate)) return path.join(dir, 'docs', 'specs');
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(
    `Spezifikationsdatei "${name}" nicht gefunden (aufwärts ab ${repoRoot}).`,
  );
}

export function specFile(name: string): string {
  return path.join(findSpecDir(name), name);
}

export function readSpec(name: string): Buffer {
  return readFileSync(specFile(name));
}
