// TASK-29 (Review-Befund 9): harte AUTH_MODE-Kopplung zwischen Frontend und
// Backend. Ein Mismatch darf nicht mehr nur warnen, sondern muss den Start mit
// einer eindeutigen Fehlkonfiguration abbrechen.
//
// Abgedeckte Richtungen (Backend):
//  1. Frontend session (Signal: JWT_PUBLIC_KEY_PATH gesetzt), Backend off
//     -> Backend bricht ab (vorher: nur console.warn).
//  2. Backend session, aber kein JWT_PUBLIC_KEY_PATH
//     -> Backend bricht ab (bestehendes Verhalten, Regression).
//
// Vertrag für die Implementierung: src/backend/src/bootstrap.ts exportiert
// resolveBackendAuth(env) und wirft bei AUTH_MODE!=session mit gesetztem
// JWT_PUBLIC_KEY_PATH.
import { describe, expect, it } from "vitest";
import { resolveBackendAuth } from "../../../src/backend/src/bootstrap.js";

describe("AUTH_MODE-Kopplung Backend", () => {
  it("bricht ab, wenn das Frontend session nutzt (Public Key gesetzt), das Backend aber off ist", () => {
    expect(() =>
      resolveBackendAuth({
        AUTH_MODE: "off",
        JWT_PUBLIC_KEY_PATH: "/nicht/gelesen/schluessel.pem",
      })
    ).toThrow(/AUTH_MODE/);
  });

  it("bricht auch bei ungesetztem AUTH_MODE ab, wenn ein Public Key gesetzt ist", () => {
    expect(() =>
      resolveBackendAuth({
        JWT_PUBLIC_KEY_PATH: "/nicht/gelesen/schluessel.pem",
      })
    ).toThrow(/AUTH_MODE/);
  });

  it("bricht ab, wenn AUTH_MODE=session ohne JWT_PUBLIC_KEY_PATH läuft", () => {
    expect(() => resolveBackendAuth({ AUTH_MODE: "session" })).toThrow(
      /JWT_PUBLIC_KEY_PATH/
    );
  });

  it("bleibt ohne Frontend-Auth-Signal lautlos und liefert undefined", () => {
    expect(resolveBackendAuth({})).toBeUndefined();
  });

  it("wertet einen leeren JWT_PUBLIC_KEY_PATH nicht als gesetzt", () => {
    expect(
      resolveBackendAuth({ AUTH_MODE: "off", JWT_PUBLIC_KEY_PATH: "" })
    ).toBeUndefined();
  });

  it("bricht bei explizitem AUTH_MODE=off ohne Schlüsselvariablen nicht ab", () => {
    expect(resolveBackendAuth({ AUTH_MODE: "off" })).toBeUndefined();
  });
});
