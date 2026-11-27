import { getDisplayedEmailContext, collectInboxMessages } from "./lib/email.js";
import { chatCompletion, testConnection } from "./lib/llm.js";
import {
  summarizeMessages,
  draftReplyMessages,
  prioritizeMessages,
} from "./lib/prompts.js";
import { getSettings } from "./lib/settings.js";

const SPACE_NAME = "llm_prioritize";
let prioritizeSpaceId = null;

// Keep a noop onStartup listener so the event page starts with Thunderbird.
messenger.runtime.onStartup.addListener(() => {});

messenger.runtime.onInstalled.addListener(() => {
  ensurePrioritizeSpace();
  ensureMenus();
});

messenger.runtime.onMessage.addListener((message) => handleMessage(message));

messenger.menus.onClicked.addListener((info) => {
  if (info.menuItemId === "open-options") {
    messenger.runtime.openOptionsPage();
  }
});

ensurePrioritizeSpace();
ensureMenus();

async function handleMessage(message) {
  try {
    switch (message?.type) {
      case "summarize":
        return { ok: true, result: await summarizeCurrent() };
      case "draftReply":
        return { ok: true, result: await draftReplyCurrent() };
      case "prioritizeInbox":
        return { ok: true, result: await prioritizeInbox() };
      case "testConnection":
        return { ok: true, result: await testConnection() };
      case "openMessage":
        await openMessage(message.messageId);
        return { ok: true };
      case "getSettings":
        return { ok: true, result: await getSettings() };
      default:
        return { ok: false, error: `Unknown message type: ${message?.type}` };
    }
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
}

async function summarizeCurrent() {
  const email = await getDisplayedEmailContext();
  const summary = await chatCompletion(summarizeMessages(email));
  return { summary, subject: email.subject };
}

async function draftReplyCurrent() {
  const email = await getDisplayedEmailContext();
  const draft = await chatCompletion(draftReplyMessages(email), {
    temperature: 0.5,
  });

  await messenger.compose.beginReply(Number(email.id), "replyToSender", {
    plainTextBody: draft,
  });

  return { draft, subject: email.subject };
}

async function prioritizeInbox() {
  const settings = await getSettings();
  const emails = await collectInboxMessages({
    maxMessages: Number(settings.maxPrioritizeMessages) || 30,
    unreadOnly: Boolean(settings.prioritizeUnreadOnly),
  });

  if (!emails.length) {
    return {
      summary: settings.prioritizeUnreadOnly
        ? "No unread inbox messages to triage."
        : "No inbox messages to triage.",
      items: [],
      scanned: 0,
    };
  }

  const raw = await chatCompletion(prioritizeMessages(emails), {
    temperature: 0.2,
  });
  const parsed = parsePrioritizeJson(raw);
  const byId = new Map(emails.map((email) => [String(email.id), email]));

  const items = (parsed.items || [])
    .map((item) => {
      const id = String(item.id);
      const email = byId.get(id);
      if (!email) {
        return null;
      }
      return {
        id,
        subject: email.subject,
        author: email.author,
        date: email.date,
        unread: email.unread,
        priority: normalizePriority(item.priority),
        reason: item.reason || "",
        action: item.action || "",
      };
    })
    .filter(Boolean);

  const order = { high: 0, medium: 1, low: 2 };
  items.sort((a, b) => order[a.priority] - order[b.priority]);

  return {
    summary: parsed.summary || "",
    items,
    scanned: emails.length,
  };
}

function parsePrioritizeJson(raw) {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("Could not parse prioritization response as JSON.");
  }
}

function normalizePriority(value) {
  const v = String(value || "").toLowerCase();
  if (v === "high" || v === "medium" || v === "low") {
    return v;
  }
  return "medium";
}

async function openMessage(messageId) {
  const id = Number(messageId);
  if (!Number.isFinite(id)) {
    throw new Error("Invalid message id.");
  }
  await messenger.messageDisplay.open({
    messageId: id,
    location: "tab",
  });
}

async function ensurePrioritizeSpace() {
  try {
    const existing = await messenger.spaces.query({
      name: SPACE_NAME,
      isSelfOwned: true,
    });
    const spaceUrl = messenger.runtime.getURL("space/prioritize.html");
    if (existing.length) {
      prioritizeSpaceId = existing[0].id;
      await messenger.spaces.update(prioritizeSpaceId, spaceUrl, {
        title: "LLM Prioritize",
      });
      return;
    }

    const space = await messenger.spaces.create(SPACE_NAME, spaceUrl, {
      title: "LLM Prioritize",
      defaultIcons: {
        16: "icons/icon-16.png",
        32: "icons/icon-32.png",
      },
    });
    prioritizeSpaceId = space.id;
  } catch (err) {
    console.error("Failed to register prioritize space:", err);
  }
}

async function ensureMenus() {
  try {
    await messenger.menus.removeAll();
  } catch {
    // Ignore if menus were never created.
  }
  try {
    await messenger.menus.create({
      id: "open-options",
      title: "Thunderbird LLM Settings…",
      contexts: ["tools_menu"],
    });
  } catch (err) {
    console.error("Failed to create menus:", err);
  }
}
