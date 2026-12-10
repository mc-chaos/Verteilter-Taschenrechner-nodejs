// TASK-9 — Roter Test für den Review-Befund (paladin): Timer-Leck bei
// überholter Einsendung. Wird während eines laufenden Vorgangs erneut
// abgesendet, markiert der Epochen-Zähler die erste Einsendung als stale.
// Deren Deadline-Callback muss dann auch die Timer aufräumen — sonst läuft
// ein bereits gestartetes setInterval(poll, 500) dauerhaft weiter und bei
// wiederholtem Doppel-Absenden summieren sich die Intervalle unbegrenzt.
//
// Geprüft wird die beobachtbare Konsequenz am Harness-Interface: Nach der
// absoluten Frist der ersten Einsendung (t0 + 10 s) darf keiner ihrer Timer
// mehr aktiv sein. Der Test ist unabhängig von der Fix-Variante: Räumt der
// Deadline-Callback die stale Timer auf, oder startet onSubmit bei
// deaktiviertem Button gar keine neue Einsendung — in beiden Fällen
// überlebt kein Timer der ersten Einsendung deren Frist.
import { describe, expect, it } from "vitest";
import { loadWebUi, type WebUiHarness } from "./webui-harness.js";

function fill(h: WebUiHarness): void {
  h.dom.elements["operand-a"].value = "3";
  h.dom.elements["operand-b"].value = "4";
  h.dom.elements.operator.value = "+";
}

describe("Timer-Aufräumen bei überholter Einsendung (Review-Befund)", () => {
  it("lässt nach der Frist der ersten Einsendung keinen ihrer Timer aktiv", async () => {
    const h = await loadWebUi();
    fill(h);
    await h.dom.clickSubmit();
    // Wartezustand: die 202 ist angekommen, das Polling-Intervall läuft.
    await h.advance(1000);

    const firstTimers = h.clock.activeTimers();
    // Vorbedingung: genau ein Polling-Intervall und ein Deadline-Timer der
    // ersten Einsendung — sonst wäre die Leck-Aussage unten gegenstandslos.
    expect(firstTimers.filter((timer) => timer.period !== null)).toHaveLength(
      1
    );
    expect(firstTimers.filter((timer) => timer.period === null)).toHaveLength(
      1
    );

    // Erneut absenden während des laufenden Vorgangs: Die erste Einsendung
    // ist damit überholt (Epoch 1 < Epoch 2).
    await h.dom.clickSubmit();
    await h.advance(500);

    // Uhr über die absolute Frist der ersten Einsendung hinaus (t0 = 0,
    // Frist 10000). Der Deadline-Callback der ersten Einsendung läuft hier.
    await h.advance(9000);
    expect(h.clock.now).toBe(10500);

    const firstIds = new Set(firstTimers.map((timer) => timer.id));
    const survivors = h.clock
      .activeTimers()
      .filter((timer) => firstIds.has(timer.id));
    expect(
      survivors,
      "Timer-Leck: Timer der überholten Einsendung sind noch aktiv — ein " +
        "Polling-Intervall (period 500) läuft dauerhaft weiter"
    ).toEqual([]);
  });
});
