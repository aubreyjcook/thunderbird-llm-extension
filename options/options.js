import { DEFAULTS, getSettings, saveSettings } from "../lib/settings.js";

const els = {
  baseUrl: document.getElementById("baseUrl"),
  apiKey: document.getElementById("apiKey"),
  model: document.getElementById("model"),
  maxPrioritizeMessages: document.getElementById("maxPrioritizeMessages"),
  prioritizeUnreadOnly: document.getElementById("prioritizeUnreadOnly"),
  save: document.getElementById("save"),
  test: document.getElementById("test"),
  status: document.getElementById("status"),
};

init();

async function init() {
  const settings = await getSettings();
  els.baseUrl.value = settings.baseUrl || DEFAULTS.baseUrl;
  els.apiKey.value = settings.apiKey || "";
  els.model.value = settings.model || DEFAULTS.model;
  els.maxPrioritizeMessages.value =
    settings.maxPrioritizeMessages ?? DEFAULTS.maxPrioritizeMessages;
  els.prioritizeUnreadOnly.checked = Boolean(settings.prioritizeUnreadOnly);

  els.save.addEventListener("click", onSave);
  els.test.addEventListener("click", onTest);
}

async function onSave() {
  setStatus("Saving…");
  try {
    await saveSettings(readForm());
    setStatus("Saved.", "ok");
  } catch (err) {
    setStatus(err.message || String(err), "error");
  }
}

async function onTest() {
  setStatus("Testing connection…");
  els.test.disabled = true;
  try {
    await saveSettings(readForm());
    const response = await messenger.runtime.sendMessage({ type: "testConnection" });
    if (!response?.ok) {
      throw new Error(response?.error || "Connection test failed.");
    }
    setStatus(`Connected. Model replied: ${response.result.reply}`, "ok");
  } catch (err) {
    setStatus(err.message || String(err), "error");
  } finally {
    els.test.disabled = false;
  }
}

function readForm() {
  const max = Number(els.maxPrioritizeMessages.value);
  return {
    baseUrl: els.baseUrl.value.trim().replace(/\/+$/, ""),
    apiKey: els.apiKey.value.trim(),
    model: els.model.value.trim(),
    maxPrioritizeMessages: Number.isFinite(max) && max > 0 ? Math.min(max, 100) : 30,
    prioritizeUnreadOnly: els.prioritizeUnreadOnly.checked,
  };
}

function setStatus(text, kind = "") {
  els.status.textContent = text;
  els.status.className = kind ? `status ${kind}` : "status";
}
