const DEFAULTS = {
  baseUrl: "https://api.openai.com/v1",
  apiKey: "",
  model: "gpt-4o-mini",
  maxPrioritizeMessages: 30,
  prioritizeUnreadOnly: true,
};

export async function getSettings() {
  const stored = await messenger.storage.local.get(Object.keys(DEFAULTS));
  return { ...DEFAULTS, ...stored };
}

export async function saveSettings(partial) {
  const next = {};
  for (const key of Object.keys(DEFAULTS)) {
    if (Object.prototype.hasOwnProperty.call(partial, key)) {
      next[key] = partial[key];
    }
  }
  await messenger.storage.local.set(next);
  return getSettings();
}

export { DEFAULTS };
