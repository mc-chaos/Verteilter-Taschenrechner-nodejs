/* global AbortController, clearInterval, clearTimeout, crypto, document, fetch, setInterval, setTimeout */

(function () {
  "use strict";

  const TEXT_WAITING = "Rechnet …";
  const TEXT_TIMEOUT = "Keine Antwort vom Backend — bitte erneut versuchen.";
  const TEXT_MISSING_A = "Bitte geben Sie Operand A ein.";
  const TEXT_MISSING_B = "Bitte geben Sie Operand B ein.";
  const TEXT_NOT_INTEGER_A = "Operand A muss eine ganze Zahl sein.";
  const TEXT_NOT_INTEGER_B = "Operand B muss eine ganze Zahl sein.";
  const TEXT_OUT_OF_RANGE_A = "Operand A muss zwischen 1 und 9999 liegen.";
  const TEXT_OUT_OF_RANGE_B = "Operand B muss zwischen 1 und 9999 liegen.";
  const TEXT_OPERATOR_MISSING = "Bitte wählen Sie einen Operator aus.";
  const TEXT_OPERATOR_UNKNOWN = "Bitte wählen Sie einen gültigen Operator aus.";
  const TEXT_GENERIC_INVALID =
    "Die Anfrage ist ungültig. Bitte versuchen Sie es erneut.";

  const DEADLINE_MS = 10000;
  const POLL_MS = 500;
  const OPERATORS = ["+", "-", "*", "/"];

  const operandA = document.getElementById("operand-a");
  const operandB = document.getElementById("operand-b");
  const operatorSelect = document.getElementById("operator");
  const submitButton = document.getElementById("submit");
  const resultText = document.getElementById("result-text");
  const historyList = document.getElementById("history-list");
  const historyMessage = document.getElementById("history-message");

  function setResultText(text) {
    resultText.textContent = text;
  }

  function setHistoryMessage(text) {
    historyMessage.textContent = text;
  }

  function formatResult(payload) {
    return (
      payload.operandA +
      " " +
      payload.operator +
      " " +
      payload.operandB +
      " = " +
      payload.result
    );
  }

  function messageFor(field, reason) {
    if (field === "operandA") {
      if (reason === "missing") return TEXT_MISSING_A;
      if (reason === "not_integer") return TEXT_NOT_INTEGER_A;
      if (reason === "out_of_range") return TEXT_OUT_OF_RANGE_A;
    }
    if (field === "operandB") {
      if (reason === "missing") return TEXT_MISSING_B;
      if (reason === "not_integer") return TEXT_NOT_INTEGER_B;
      if (reason === "out_of_range") return TEXT_OUT_OF_RANGE_B;
    }
    if (field === "operator") {
      if (reason === "missing") return TEXT_OPERATOR_MISSING;
      if (reason === "unknown_operator") return TEXT_OPERATOR_UNKNOWN;
    }
    return TEXT_GENERIC_INVALID;
  }

  function validateOperand(value) {
    if (value === "") return { ok: false, reason: "missing" };
    const number = Number(value);
    if (!Number.isInteger(number)) {
      return { ok: false, reason: "not_integer" };
    }
    if (number < 1 || number > 9999) {
      return { ok: false, reason: "out_of_range" };
    }
    return { ok: true, value: number };
  }

  function validateInputs() {
    const a = validateOperand(operandA.value);
    if (!a.ok) return { ok: false, text: messageFor("operandA", a.reason) };
    const b = validateOperand(operandB.value);
    if (!b.ok) return { ok: false, text: messageFor("operandB", b.reason) };
    const operator = operatorSelect.value;
    if (operator === "") return { ok: false, text: TEXT_OPERATOR_MISSING };
    if (OPERATORS.indexOf(operator) === -1) {
      return { ok: false, text: TEXT_OPERATOR_UNKNOWN };
    }
    return { ok: true, operandA: a.value, operandB: b.value, operator };
  }

  function renderHistory(entries) {
    historyList.replaceChildren();
    entries.forEach((entry) => {
      const item = document.createElement("li");
      item.textContent = formatResult(entry);
      historyList.appendChild(item);
    });
  }

  function loadHistory() {
    fetch("/api/history")
      .then((response) => {
        if (response.status !== 200) {
          setHistoryMessage("Verlauf derzeit nicht verfügbar.");
          return;
        }
        return response.json().then((body) => {
          renderHistory(body.entries);
        });
      })
      .catch(() => {
        setHistoryMessage("Verlauf derzeit nicht verfügbar.");
      });
  }

  let submissionEpoch = 0;

  function beginSubmission(validation) {
    const epoch = ++submissionEpoch;
    const requestId = crypto.randomUUID();
    const controller = new AbortController();
    let hasAcceptance = false;
    let acceptedRequestId = null;
    let baselineSeq = 0;
    let pollTimer = null;
    let deadlineTimer = null;
    let finished = false;

    const isCurrent = () => epoch === submissionEpoch;

    const clearTimers = () => {
      if (pollTimer !== null) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
      if (deadlineTimer !== null) {
        clearTimeout(deadlineTimer);
        deadlineTimer = null;
      }
    };

    const finish = () => {
      finished = true;
      clearTimers();
      submitButton.disabled = false;
    };

    const refreshHistory = (seq) => {
      fetch("/api/history?beforeSeq=" + seq)
        .then((response) => {
          if (!isCurrent()) return;
          if (response.status !== 200) {
            setHistoryMessage("Verlauf derzeit nicht verfügbar.");
            return;
          }
          return response.json().then((body) => {
            if (!isCurrent()) return;
            renderHistory(body.entries);
          });
        })
        .catch(() => {
          if (!isCurrent()) return;
          setHistoryMessage("Verlauf derzeit nicht verfügbar.");
        });
    };

    const acceptResult = (payload) => {
      finish();
      setResultText(formatResult(payload));
      refreshHistory(payload.seq);
    };

    const poll = () => {
      if (!isCurrent() || finished) return;
      fetch("/api/result")
        .then((response) => {
          if (!isCurrent() || finished) return;
          if (response.status !== 200) return;
          return response.json().then((payload) => {
            if (!isCurrent() || finished) return;
            const matches =
              hasAcceptance &&
              acceptedRequestId !== null &&
              payload.requestId === acceptedRequestId &&
              payload.seq > baselineSeq;
            if (matches) acceptResult(payload);
          });
        })
        .catch(() => {
          // Transportfehler beim Polling: bis zur Frist weiter versuchen.
        });
    };

    const startPolling = () => {
      if (pollTimer === null) {
        pollTimer = setInterval(poll, POLL_MS);
      }
    };

    const showTimeout = () => {
      if (finished) return;
      finish();
      controller.abort();
      setResultText(TEXT_TIMEOUT);
    };

    deadlineTimer = setTimeout(() => {
      if (!isCurrent()) {
        clearTimers();
        return;
      }
      showTimeout();
    }, DEADLINE_MS);

    submitButton.disabled = true;
    setResultText(TEXT_WAITING);

    fetch("/api/calculation", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        requestId,
        operandA: validation.operandA,
        operandB: validation.operandB,
        operator: validation.operator,
      }),
      signal: controller.signal,
    })
      .then((response) => {
        if (!isCurrent() || finished) return;
        if (response.status === 202) {
          return response.json().then((body) => {
            if (!isCurrent() || finished) return;
            hasAcceptance = true;
            acceptedRequestId = body.requestId;
            baselineSeq = body.baselineSeq;
            startPolling();
          });
        }
        if (response.status === 400) {
          return response.json().then((body) => {
            if (!isCurrent() || finished) return;
            finish();
            setResultText(messageFor(body.error.field, body.error.reason));
          });
        }
        // 502 oder jede andere Antwort: Wartezustand ohne Annahme.
        hasAcceptance = false;
        startPolling();
      })
      .catch(() => {
        if (!isCurrent() || finished) return;
        if (controller.signal.aborted) return;
        // Transportfehler: Wartezustand ohne Annahme.
        hasAcceptance = false;
        startPolling();
      });
  }

  function onSubmit(event) {
    if (event && typeof event.preventDefault === "function") {
      event.preventDefault();
    }
    const validation = validateInputs();
    if (!validation.ok) {
      setResultText(validation.text);
      return;
    }
    beginSubmission(validation);
  }

  function init() {
    loadHistory();
    const form = document.querySelector("form");
    if (form !== null) {
      form.addEventListener("submit", onSubmit);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
