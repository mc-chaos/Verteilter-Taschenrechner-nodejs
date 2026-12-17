// TASK-26 / Review-Befund 1 (MAJOR): WebUI im Session-Modus benutzbar machen.
// Geprüft wird ausgeführtes Verhalten über das bestehende Harness (ADR-010):
// Login-Formular (#login-username, #login-password, #login-submit,
// #login-form), Logout (#logout), CSRF-Header aus dem csrf-Cookie und
// 401-Behandlung (Polling abbrechen, Hinweis in #auth-message).
// Ohne Session-Route (Off-Modus) bleibt die bisherige WebUI unverändert.
import { describe, expect, it } from "vitest";
import { loadWebUi, type WebUiHarness } from "./webui-harness.js";

const USER = { id: 1, username: "alice", role: "user" };

function fill(h: WebUiHarness): void {
  h.dom.elements["operand-a"].value = "3";
  h.dom.elements["operand-b"].value = "4";
  h.dom.elements.operator.value = "+";
}

describe("WebUI im Session-Modus", () => {
  it("zeigt bei 401 einen Anmeldehinweis und lädt keine geschützten Daten", async () => {
    const h = await loadWebUi({ session: () => ({ status: 401 }) });
    expect(h.fd.callsTo("/api/history")).toHaveLength(0);
    expect(h.textOf("auth-message").trim()).not.toBe("");
  });

  it("sendet die Zugangsdaten beim Login und lädt den Verlauf erst nach Erfolg", async () => {
    const h = await loadWebUi({
      session: () => ({ status: 401 }),
      login: () => ({ status: 200, body: USER }),
    });
    expect(h.fd.callsTo("/api/history")).toHaveLength(0);
    h.dom.elements["login-username"].value = "alice";
    h.dom.elements["login-password"].value = "geheim";
    await h.dom.clickLogin();
    const calls = h.fd.callsTo("/api/login", "POST");
    expect(calls).toHaveLength(1);
    expect(calls[0].body).toEqual({ username: "alice", password: "geheim" });
    expect(h.fd.callsTo("/api/history").length).toBeGreaterThan(0);
  });

  it("sendet das CSRF-Token aus dem Cookie als X-CSRF-Token-Header", async () => {
    const h = await loadWebUi({ session: () => ({ status: 200, body: USER }) });
    h.dom.document.cookie = "csrf=csrf-wert";
    fill(h);
    await h.dom.clickSubmit();
    const post = h.fd.callsTo("/api/calculation", "POST")[0];
    expect(post).toBeDefined();
    expect(post.headers["x-csrf-token"]).toBe("csrf-wert");
  });

  it("bricht das Polling bei 401 ab und zeigt einen Hinweis", async () => {
    const h = await loadWebUi({
      session: () => ({ status: 200, body: USER }),
      result: () => ({
        status: 401,
        body: { error: { code: "UNAUTHORIZED" } },
      }),
    });
    fill(h);
    await h.dom.clickSubmit();
    await h.advance(1000);
    const polls = h.fd.callsTo("/api/result").length;
    expect(polls).toBeGreaterThan(0);
    await h.advance(2000);
    expect(h.fd.callsTo("/api/result")).toHaveLength(polls);
    expect(h.textOf("auth-message").trim()).not.toBe("");
  });

  it("meldet sich über #logout ab und schickt dabei das CSRF-Token", async () => {
    const h = await loadWebUi({
      session: () => ({ status: 200, body: USER }),
      logout: () => ({ status: 200, body: { status: "ok" } }),
    });
    h.dom.document.cookie = "csrf=csrf-wert";
    await h.dom.clickLogout();
    const calls = h.fd.callsTo("/api/logout", "POST");
    expect(calls).toHaveLength(1);
    expect(calls[0].headers["x-csrf-token"]).toBe("csrf-wert");
  });
});
