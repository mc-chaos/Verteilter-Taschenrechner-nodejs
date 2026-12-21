// Einstiegspunkt des Backends: startet die Verdrahtung nur, wenn dieses Modul
// direkt ausgeführt wird (npx tsx src/backend/src/index.ts). Der gRPC-Endpoint
// (Port 8151) läuft im gRPC-Server (grpc-server.ts). Beim Import aus Tests
// bleibt das Modul ohne Nebenwirkung.
import path from "node:path";
import { fileURLToPath } from "node:url";

// Der sub-Claim ist eine positive Nutzer-ID. Number() allein würde "1e3",
// " 42 " und "0" akzeptieren; deshalb strikt Ziffern und > 0.
export function parseUserId(sub: unknown): number {
  if (typeof sub !== "string" || !/^\d+$/.test(sub)) {
    throw new Error("sub ist keine Nutzer-ID");
  }
  const userId = Number(sub);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new Error("sub ist keine Nutzer-ID");
  }
  return userId;
}

const isMainModule =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) ===
    path.resolve(fileURLToPath(import.meta.url));

if (isMainModule) {
  import("./bootstrap.js").then(({ bootstrap }) =>
    bootstrap().catch((error: unknown) => {
      console.error("Backend-Start fehlgeschlagen:", error);
      process.exit(1);
    })
  );
}
