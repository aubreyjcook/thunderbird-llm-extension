import { getSettings } from "./settings.js";
import { testConnectionMessages } from "./prompts.js";

export async function chatCompletion(messages, options = {}) {
  const settings = await getSettings();
  if (!settings.apiKey) {
    throw new Error("API key is not configured. Open extension options to set it.");
  }
  if (!settings.baseUrl) {
    throw new Error("API base URL is not configured.");
  }
  if (!settings.model) {
    throw new Error("Model is not configured.");
  }

  const endpoint = joinUrl(settings.baseUrl, "chat/completions");
  const body = {
    model: settings.model,
    messages,
    temperature: options.temperature ?? 0.3,
  };
  if (options.responseFormat) {
    body.response_format = options.responseFormat;
  }

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${settings.apiKey}`,
  };

  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  } catch (err) {
    throw new Error(`Network error calling LLM: ${err.message || err}`);
  }

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(
      `LLM returned non-JSON (${response.status}): ${text.slice(0, 300)}`
    );
  }

  if (!response.ok) {
    const detail =
      data?.error?.message || data?.message || text.slice(0, 300) || response.statusText;
    throw new Error(`LLM error ${response.status}: ${detail}`);
  }

  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("LLM returned an empty response.");
  }
  return content.trim();
}

export async function testConnection() {
  const content = await chatCompletion(testConnectionMessages(), {
    temperature: 0,
  });
  return { ok: true, reply: content };
}

function joinUrl(baseUrl, path) {
  const trimmed = baseUrl.replace(/\/+$/, "");
  return `${trimmed}/${path.replace(/^\/+/, "")}`;
}
