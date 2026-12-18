// Gemeinsame scrypt-Parameter (TASK-31): echte Passwort-Hashes und der
// Dummy-Hash im Login-Pfad müssen denselben Aufwand haben, sonst verrät die
// Antwortzeit, ob ein Username existiert. Eigene Datei, damit app.ts die Werte
// importieren kann, ohne das in Tests gemockte auth-password-Modul zu berühren.
export const SCRYPT_N = 131072;
export const SCRYPT_R = 8;
export const SCRYPT_P = 1;

// Node begrenzt scrypt standardmäßig auf 32 MiB. Der Speicherbedarf liegt bei
// etwa 128 * N * r Byte; ein MiB Puffer deckt die internen Zusatzstrukturen ab.
export function maxmemFor(n: number, r: number): number {
  return 128 * n * r + 1024 * 1024;
}
