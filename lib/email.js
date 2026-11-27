const MAX_BODY_CHARS = 12000;
const MAX_PREVIEW_CHARS = 500;

export async function getDisplayedEmailContext() {
  const tabs = await messenger.tabs.query({ active: true, currentWindow: true });
  if (!tabs.length) {
    throw new Error("No active tab.");
  }

  const list = await messenger.messageDisplay.getDisplayedMessages(tabs[0].id);
  const header = list?.messages?.[0];
  if (!header) {
    throw new Error("No message is currently displayed.");
  }

  return loadEmailContext(header);
}

export async function loadEmailContext(header, options = {}) {
  const maxBody = options.maxBodyChars ?? MAX_BODY_CHARS;
  const full = await messenger.messages.getFull(header.id);
  const body = truncate(extractPlainText(full), maxBody);

  return {
    id: String(header.id),
    author: header.author || "",
    recipients: formatRecipients(header),
    subject: header.subject || "(no subject)",
    date: header.date ? new Date(header.date).toISOString() : "",
    unread: Boolean(header.read === false),
    body,
    preview: truncate(body, MAX_PREVIEW_CHARS),
  };
}

export async function collectInboxMessages({ maxMessages, unreadOnly }) {
  const inboxFolders = await findInboxFolders();
  if (!inboxFolders.length) {
    throw new Error("No inbox folders found.");
  }

  const queryInfo = {
    folderId: inboxFolders.map((folder) => folder.id),
    autoPaginationTimeout: 1500,
  };
  if (unreadOnly) {
    queryInfo.read = false;
  }

  const selected = [];
  let page = await messenger.messages.query(queryInfo);
  while (true) {
    for (const header of page.messages) {
      selected.push(header);
      if (selected.length >= maxMessages) {
        break;
      }
    }
    if (selected.length >= maxMessages || !page.id) {
      break;
    }
    page = await messenger.messages.continueList(page.id);
  }

  selected.sort((a, b) => new Date(b.date) - new Date(a.date));

  const contexts = [];
  for (const header of selected.slice(0, maxMessages)) {
    try {
      contexts.push(
        await loadEmailContext(header, { maxBodyChars: MAX_PREVIEW_CHARS * 2 })
      );
    } catch {
      // Skip messages that cannot be decrypted/read.
    }
  }
  return contexts;
}

async function findInboxFolders() {
  try {
    return await messenger.folders.query({ specialUse: ["inbox"] });
  } catch {
    // Fallback if folders.query is unavailable.
    const accounts = await messenger.accounts.list(true);
    const inboxes = [];
    for (const account of accounts) {
      collectInboxes(account.folders || [], inboxes);
    }
    return inboxes;
  }
}

function collectInboxes(folders, out) {
  for (const folder of folders) {
    if (isInboxFolder(folder)) {
      out.push(folder);
    }
    if (folder.subFolders?.length) {
      collectInboxes(folder.subFolders, out);
    }
  }
}

function isInboxFolder(folder) {
  if (Array.isArray(folder.specialUse) && folder.specialUse.includes("inbox")) {
    return true;
  }
  return folder.type === "inbox";
}

function formatRecipients(header) {
  const parts = [];
  if (header.recipients?.length) {
    parts.push(header.recipients.join(", "));
  }
  if (header.ccList?.length) {
    parts.push(`cc: ${header.ccList.join(", ")}`);
  }
  return parts.join(" | ") || "";
}

export function extractPlainText(part) {
  if (!part) {
    return "";
  }

  const plainParts = [];
  const htmlParts = [];
  walkParts(part, plainParts, htmlParts);

  if (plainParts.length) {
    return plainParts.join("\n\n").trim();
  }
  if (htmlParts.length) {
    return stripHtml(htmlParts.join("\n")).trim();
  }
  return (part.body || "").trim();
}

function walkParts(part, plainParts, htmlParts) {
  const contentType = (part.contentType || "").toLowerCase();
  if (contentType.startsWith("text/plain") && part.body) {
    plainParts.push(part.body);
  } else if (contentType.startsWith("text/html") && part.body) {
    htmlParts.push(part.body);
  }

  if (Array.isArray(part.parts)) {
    for (const child of part.parts) {
      walkParts(child, plainParts, htmlParts);
    }
  }
}

function stripHtml(html) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ");
}

function truncate(text, max) {
  if (!text || text.length <= max) {
    return text || "";
  }
  return `${text.slice(0, max - 1)}…`;
}
