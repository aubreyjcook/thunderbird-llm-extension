export function summarizeMessages(email) {
  return [
    {
      role: "system",
      content:
        "You summarize emails for a busy professional. Be concise and concrete. " +
        "Return plain text with: (1) a 1-2 sentence overview, (2) key points as bullets, " +
        "(3) any asked questions or requested actions. Do not invent details.",
    },
    {
      role: "user",
      content: formatEmailBlock(email),
    },
  ];
}

export function draftReplyMessages(email) {
  return [
    {
      role: "system",
      content:
        "You draft email replies. Write only the reply body in plain text. " +
        "Match a concise, professional tone. Do not include a subject line, " +
        "markdown fences, or commentary about the draft. Include a short greeting " +
        "and sign-off placeholder if appropriate.",
    },
    {
      role: "user",
      content:
        "Draft a reply to the following email.\n\n" + formatEmailBlock(email),
    },
  ];
}

export function prioritizeMessages(emails) {
  const listing = emails
    .map((email, index) => {
      return (
        `### Email ${index + 1} (id=${email.id})\n` +
        `From: ${email.author}\n` +
        `Date: ${email.date}\n` +
        `Subject: ${email.subject}\n` +
        `Unread: ${email.unread}\n` +
        `Preview:\n${email.preview}\n`
      );
    })
    .join("\n");

  return [
    {
      role: "system",
      content:
        "You triage an inbox. Rank emails by what the user should handle first. " +
        "Prefer deadlines, direct asks, people waiting on a reply, and operational risk. " +
        "Deprioritize newsletters, marketing, automated noise, and FYI-only threads. " +
        "Respond with ONLY valid JSON (no markdown) matching this schema:\n" +
        '{"items":[{"id":"<message id string>","priority":"high|medium|low","reason":"<one short sentence>","action":"<suggested next step>"}],' +
        '"summary":"<2-4 sentence overview of what matters most today>"}',
    },
    {
      role: "user",
      content:
        `Triage these ${emails.length} emails and return ranked JSON.\n\n${listing}`,
    },
  ];
}

export function testConnectionMessages() {
  return [
    {
      role: "system",
      content: "Reply with the single word: ok",
    },
    {
      role: "user",
      content: "ping",
    },
  ];
}

function formatEmailBlock(email) {
  return (
    `From: ${email.author}\n` +
    `To: ${email.recipients}\n` +
    `Date: ${email.date}\n` +
    `Subject: ${email.subject}\n\n` +
    `${email.body}`
  );
}
