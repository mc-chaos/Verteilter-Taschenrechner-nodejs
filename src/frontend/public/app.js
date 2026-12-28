/* global document, fetch, setTimeout, clearTimeout, crypto, AbortController */
(function () {
  "use strict";

  var WAITING_TEXT = "Rechnet …";
  var TIMEOUT_TEXT = "Keine Antwort vom Backend — bitte erneut versuchen.";
  var GENERIC_TEXT = "Die Anfrage ist ungültig. Bitte versuchen Sie es erneut.";
  var DEADLINE_MS = 10000;
  var POLL_MS = 500;

  function byId(id) {
    return document.getElementById(id);
  }

  var operandA = byId("operand-a");
  var operandB = byId("operand-b");
  var operator = byId("operator");
  var submit = byId("submit");
  var resultText = byId("result-text");
  var historyList = byId("history-list");

  var currentSubmission = null;

  function setResult(text) {
    resultText.textContent = text;
  }

  function formatEntry(entry) {
    return (
      entry.operandA +
      " " +
      entry.operator +
      " " +
      entry.operandB +
      " = " +
      entry.result
    );
  }

  function renderHistory(entries) {
    historyList.replaceChildren();
    for (var i = 0; i < entries.length; i += 1) {
      var li = document.createElement("li");
      li.textContent = formatEntry(entries[i]);
      historyList.appendChild(li);
    }
  }

  function refreshHistory(beforeSeq) {
    var url =
      beforeSeq === undefined
        ? "/api/history"
        : "/api/history?beforeSeq=" + beforeSeq;
    fetch(url).then(function (res) {
      if (res.status === 200) {
        return res.json().then(function (body) {
          renderHistory(body.entries);
        });
      }
      return undefined;
    });
  }

  function mapValidationError(error) {
    if (!error || error.code !== "VALIDATION_FAILED") {
      return GENERIC_TEXT;
    }
    var field = error.field;
    var reason = error.reason;
    if (field === "operandA") {
      if (reason === "missing") {
        return "Bitte geben Sie Operand A ein.";
      }
      if (reason === "not_integer") {
        return "Operand A muss eine ganze Zahl sein.";
      }
      if (reason === "out_of_range") {
        return "Operand A muss zwischen 1 und 9999 liegen.";
      }
    }
    if (field === "operandB") {
      if (reason === "missing") {
        return "Bitte geben Sie Operand B ein.";
      }
      if (reason === "not_integer") {
        return "Operand B muss eine ganze Zahl sein.";
      }
      if (reason === "out_of_range") {
        return "Operand B muss zwischen 1 und 9999 liegen.";
      }
    }
    if (field === "operator") {
      if (reason === "missing") {
        return "Bitte wählen Sie einen Operator aus.";
      }
      if (reason === "unknown_operator") {
        return "Bitte wählen Sie einen gültigen Operator aus.";
      }
    }
    return GENERIC_TEXT;
  }

  function integerError(value) {
    if (!/^-?\d+$/.test(value)) {
      return "not_integer";
    }
    var n = Number(value);
    if (n < 1 || n > 9999) {
      return "out_of_range";
    }
    return null;
  }

  function validateInput(a, b, op) {
    if (a === "") {
      return "Bitte geben Sie Operand A ein.";
    }
    var aError = integerError(a);
    if (aError === "not_integer") {
      return "Operand A muss eine ganze Zahl sein.";
    }
    if (aError === "out_of_range") {
      return "Operand A muss zwischen 1 und 9999 liegen.";
    }
    if (b === "") {
      return "Bitte geben Sie Operand B ein.";
    }
    var bError = integerError(b);
    if (bError === "not_integer") {
      return "Operand B muss eine ganze Zahl sein.";
    }
    if (bError === "out_of_range") {
      return "Operand B muss zwischen 1 und 9999 liegen.";
    }
    if (op === "") {
      return "Bitte wählen Sie einen Operator aus.";
    }
    if (op !== "+" && op !== "-" && op !== "*" && op !== "/") {
      return "Bitte wählen Sie einen gültigen Operator aus.";
    }
    return null;
  }

  function scheduleNextPoll(submission) {
    if (submission !== currentSubmission) {
      return;
    }
    submission.pollTimer = setTimeout(function () {
      poll(submission);
    }, POLL_MS);
  }

  function displayResult(submission, payload) {
    setResult(String(payload.result));
    submit.disabled = false;
    clearTimeout(submission.pollTimer);
    clearTimeout(submission.deadlineTimer);
    currentSubmission = null;
    refreshHistory(payload.seq);
  }

  function poll(submission) {
    if (submission !== currentSubmission) {
      return;
    }
    if (Date.now() >= submission.deadline) {
      return;
    }
    fetch("/api/result").then(
      function (res) {
        if (submission !== currentSubmission) {
          return;
        }
        if (res.status === 200) {
          res.json().then(function (payload) {
            if (submission !== currentSubmission) {
              return;
            }
            if (
              submission.accepted &&
              payload.requestId === submission.requestId &&
              payload.seq > submission.baselineSeq
            ) {
              displayResult(submission, payload);
              return;
            }
            scheduleNextPoll(submission);
          });
          return;
        }
        scheduleNextPoll(submission);
      },
      function () {
        scheduleNextPoll(submission);
      }
    );
  }

  function startPolling(submission) {
    scheduleNextPoll(submission);
  }

  function onDeadline(submission) {
    if (submission !== currentSubmission) {
      return;
    }
    submission.controller.abort();
    clearTimeout(submission.pollTimer);
    setResult(TIMEOUT_TEXT);
    submit.disabled = false;
    currentSubmission = null;
  }

  function onPostSettled(submission, res) {
    if (submission !== currentSubmission) {
      return;
    }
    if (res && res.status === 400) {
      res.json().then(function (body) {
        if (submission !== currentSubmission) {
          return;
        }
        clearTimeout(submission.deadlineTimer);
        setResult(mapValidationError(body && body.error));
        submit.disabled = false;
        currentSubmission = null;
      });
      return;
    }
    setResult(WAITING_TEXT);
    if (res && res.status === 202) {
      res.json().then(function (body) {
        if (submission !== currentSubmission) {
          return;
        }
        submission.accepted = true;
        submission.requestId = body.requestId;
        submission.baselineSeq = body.baselineSeq;
        startPolling(submission);
      });
      return;
    }
    // 502 oder Transportfehler: keine Annahme, weiter pollen bis zur Frist.
    startPolling(submission);
  }

  function handleSubmit() {
    var a = operandA.value;
    var b = operandB.value;
    var op = operator.value;

    var errorText = validateInput(a, b, op);
    if (errorText !== null) {
      setResult(errorText);
      return;
    }

    var submission = {
      requestId: crypto.randomUUID(),
      baselineSeq: 0,
      accepted: false,
      controller: new AbortController(),
      deadline: Date.now() + DEADLINE_MS,
      pollTimer: null,
      deadlineTimer: null,
    };
    currentSubmission = submission;
    submit.disabled = true;

    submission.deadlineTimer = setTimeout(function () {
      onDeadline(submission);
    }, DEADLINE_MS);

    fetch("/api/calculation", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        requestId: submission.requestId,
        operandA: Number(a),
        operandB: Number(b),
        operator: op,
      }),
      signal: submission.controller.signal,
    }).then(
      function (res) {
        onPostSettled(submission, res);
      },
      function () {
        onPostSettled(submission, null);
      }
    );
  }

  submit.addEventListener("click", handleSubmit);
  refreshHistory(undefined);
})();
