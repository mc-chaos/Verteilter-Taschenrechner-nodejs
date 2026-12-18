// TASK-26 / Review-Befund 9 (MAJOR): AUTH_MODE-Mismatch.
// Wenn das Frontend im Session-Modus läuft (Signal: JWT_PUBLIC_KEY_PATH ist
// gesetzt), das Backend aber mit AUTH_MODE=off startet, darf das nicht
// stillschweigend passieren: es muss warnen oder den Start ablehnen.
// Vertrag für die Implementierung: bootstrap.ts exportiert
//   resolveBackendAuth(env: NodeJS.ProcessEnv): BackendAuthOptions | undefined
// Der Test akzeptiert beide Varianten (Warnung oder Ablehnung).
import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveBackendAuth } from "../../../src/backend/src/bootstrap.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AUTH_MODE-Konsistenz", () => {
  it("warnt oder lehnt ab, wenn das Frontend session nutzt, das Backend aber off ist", () => {
    expect(typeof resolveBackendAuth).toBe("function");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    let rejected = false;
    try {
      resolveBackendAuth({
        AUTH_MODE: "off",
        JWT_PUBLIC_KEY_PATH: "/nicht/gelesen/schluessel.pem",
      });
    } catch {
      rejected = true;
    }
    expect(rejected || warn.mock.calls.length > 0).toBe(true);
  });

  it("bleibt ohne Frontend-Auth-Signal lautlos und liefert undefined", () => {
    expect(typeof resolveBackendAuth).toBe("function");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveBackendAuth({})).toBeUndefined();
    expect(warn).not.toHaveBeenCalled();
  });
});
