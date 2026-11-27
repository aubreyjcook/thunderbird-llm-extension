const runBtn = document.getElementById("run");
const settingsBtn = document.getElementById("settings");
const statusEl = document.getElementById("status");
const summaryPanel = document.getElementById("summaryPanel");
const summaryEl = document.getElementById("summary");
const resultsEl = document.getElementById("results");

runBtn.addEventListener("click", prioritize);
settingsBtn.addEventListener("click", () => {
  messenger.runtime.openOptionsPage();
});

async function prioritize() {
  runBtn.disabled = true;
  setStatus("Reading inbox and asking the model…");
  summaryPanel.hidden = true;
  resultsEl.replaceChildren();

  try {
    const response = await messenger.runtime.sendMessage({
      type: "prioritizeInbox",
    });
    if (!response?.ok) {
      throw new Error(response?.error || "Prioritization failed.");
    }

    const { summary, items, scanned } = response.result;
    summaryEl.textContent = summary || "No overview returned.";
    summaryPanel.hidden = false;

    if (!items.length) {
      setStatus(`Scanned ${scanned} message(s). Nothing ranked.`, "ok");
      return;
    }

    for (const item of items) {
      resultsEl.appendChild(renderItem(item));
    }
    setStatus(`Ranked ${items.length} of ${scanned} scanned message(s).`, "ok");
  } catch (err) {
    setStatus(err.message || String(err), "error");
  } finally {
    runBtn.disabled = false;
  }
}

function renderItem(item) {
  const article = document.createElement("article");
  article.className = "item";

  const badge = document.createElement("span");
  badge.className = `badge ${item.priority}`;
  badge.textContent = item.priority;

  const title = document.createElement("div");
  title.className = "item-title";
  const openBtn = document.createElement("button");
  openBtn.type = "button";
  openBtn.className = "linkish";
  openBtn.textContent = item.subject;
  openBtn.addEventListener("click", async () => {
    const response = await messenger.runtime.sendMessage({
      type: "openMessage",
      messageId: item.id,
    });
    if (!response?.ok) {
      setStatus(response?.error || "Could not open message.", "error");
    }
  });
  title.appendChild(openBtn);

  const meta = document.createElement("div");
  meta.className = "item-meta";
  const unread = item.unread ? " · unread" : "";
  meta.textContent = `${item.author}${unread}`;

  const reason = document.createElement("p");
  reason.textContent = item.reason || "";

  const action = document.createElement("p");
  action.className = "muted";
  action.textContent = item.action ? `Next: ${item.action}` : "";

  article.append(badge, title, meta, reason);
  if (item.action) {
    article.appendChild(action);
  }
  return article;
}

function setStatus(text, kind = "") {
  statusEl.textContent = text;
  statusEl.className = kind ? `status ${kind}` : "status";
}
