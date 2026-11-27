const summarizeBtn = document.getElementById("summarize");
const draftBtn = document.getElementById("draft");
const settingsBtn = document.getElementById("settings");
const statusEl = document.getElementById("status");
const outputEl = document.getElementById("output");

summarizeBtn.addEventListener("click", () => run("summarize"));
draftBtn.addEventListener("click", () => run("draftReply"));
settingsBtn.addEventListener("click", () => {
  messenger.runtime.openOptionsPage();
});

async function run(type) {
  setBusy(true);
  setStatus(type === "summarize" ? "Summarizing…" : "Drafting reply…");
  outputEl.hidden = true;

  try {
    const response = await messenger.runtime.sendMessage({ type });
    if (!response?.ok) {
      throw new Error(response?.error || "Request failed.");
    }

    if (type === "summarize") {
      outputEl.textContent = response.result.summary;
      outputEl.hidden = false;
      setStatus(`Summary for: ${response.result.subject}`, "ok");
    } else {
      outputEl.textContent = response.result.draft;
      outputEl.hidden = false;
      setStatus("Opened a compose window with the draft reply.", "ok");
    }
  } catch (err) {
    setStatus(err.message || String(err), "error");
  } finally {
    setBusy(false);
  }
}

function setBusy(busy) {
  summarizeBtn.disabled = busy;
  draftBtn.disabled = busy;
}

function setStatus(text, kind = "") {
  statusEl.textContent = text;
  statusEl.className = kind ? `status ${kind}` : "status";
}
