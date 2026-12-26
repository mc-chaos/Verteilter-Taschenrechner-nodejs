// TASK-29 (Review-Befund 9), fortgeschrieben für TASK-47 (Auth verpflichtend):
// Gegenrichtung der AUTH_MODE-Kopplung. Läuft das Backend im Session-Modus
// (Signal: Schlüsselmaterial ist konfiguriert), das Frontend aber off, würde
// das Frontend keine Tokens ausstellen und das Backend jede Rechnung ablehnen.
// Deshalb bricht das Frontend bei dieser Fehlkonfiguration ab, statt
// stillschweigend ohne Auth zu starten.
//
// Vertrag für die Implementierung: src/frontend/src/bootstrap.ts exportiert
//   resolveFrontendAuthMode(env: NodeJS.ProcessEnv): "session" | "off"
// Es liefert "session" bei AUTH_MODE=session und seit TASK-47 auch ohne
// AUTH_MODE (Default session). "off" gibt es nur noch explizit per
// AUTH_MODE=off; mit gesetztem JWT_KEY_DIR, JWT_SIGNING_KEY_PATH oder
// JWT_PUBLIC_KEY_PATH wirft es dann weiterhin.
import { describe, expect, it } from "vitest";
import { resolveFrontendAuthMode } from "../../../src/frontend/src/bootstrap.js";

describe("AUTH_MODE-Kopplung Frontend", () => {
  it("bricht ab, wenn AUTH_MODE=off ist, aber ein Schlüsselverzeichnis konfiguriert ist", () => {
    expect(typeof resolveFrontendAuthMode).toBe("function");
    expect(() =>
      resolveFrontendAuthMode({
        AUTH_MODE: "off",
        JWT_KEY_DIR: "/nicht/gelesen/jwt-keys",
      })
    ).toThrow(/AUTH_MODE/);
  });

  it("bricht ab, wenn AUTH_MODE=off ist, aber ein Signing-Key konfiguriert ist", () => {
    expect(() =>
      resolveFrontendAuthMode({
        AUTH_MODE: "off",
        JWT_SIGNING_KEY_PATH: "/nicht/gelesen/jwt-signing.key",
      })
    ).toThrow(/AUTH_MODE/);
  });

  it("bricht ab, wenn AUTH_MODE=off ist, aber ein Public Key konfiguriert ist", () => {
    expect(() =>
      resolveFrontendAuthMode({
        AUTH_MODE: "off",
        JWT_PUBLIC_KEY_PATH: "/nicht/gelesen/jwt-public.pem",
      })
    ).toThrow(/AUTH_MODE/);
  });

  it("liefert session im Session-Modus", () => {
    expect(resolveFrontendAuthMode({ AUTH_MODE: "session" })).toBe("session");
  });

  it("liefert ohne AUTH_MODE den Default session (TASK-47)", () => {
    expect(resolveFrontendAuthMode({})).toBe("session");
  });

  it("liefert ohne AUTH_MODE auch mit konfigurierten Schlüsseln session (kein Mismatch)", () => {
    expect(
      resolveFrontendAuthMode({
        JWT_KEY_DIR: "/nicht/gelesen/jwt-keys",
        JWT_SIGNING_KEY_PATH: "/nicht/gelesen/jwt-signing.key",
        JWT_PUBLIC_KEY_PATH: "/nicht/gelesen/jwt-public.pem",
      })
    ).toBe("session");
  });

  it("wertet leere Schlüsselvariablen nicht als gesetzt", () => {
    expect(
      resolveFrontendAuthMode({
        AUTH_MODE: "off",
        JWT_KEY_DIR: "",
        JWT_SIGNING_KEY_PATH: "",
        JWT_PUBLIC_KEY_PATH: "",
      })
    ).toBe("off");
  });

  it("bleibt bei explizitem AUTH_MODE=off ohne Schlüsselvariablen off", () => {
    expect(resolveFrontendAuthMode({ AUTH_MODE: "off" })).toBe("off");
  });
});
