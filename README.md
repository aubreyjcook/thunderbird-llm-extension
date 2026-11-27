# Thunderbird LLM

A Thunderbird MailExtension that hooks an OpenAI-compatible LLM into your mail workflow so you can:

- **Summarize** the email you are reading
- **Draft a reply** and open it in Compose
- **Prioritize your inbox** with a ranked triage list

Works with OpenAI, Azure OpenAI, Ollama, LM Studio, or any other endpoint that speaks the OpenAI Chat Completions API.

## Requirements

- Thunderbird **128+** (Manifest V3)
- An API key (or a local OpenAI-compatible server)

## Install (temporary, for development)

1. Open Thunderbird → **Settings** → **Add-ons and Themes**
2. Open the gear menu → **Debug Add-ons**
3. Click **Load Temporary Add-on…**
4. Select [`manifest.json`](manifest.json) from this repository

Temporary add-ons are removed when Thunderbird restarts. For a persistent install, zip the extension directory (with `manifest.json` at the zip root) and install the `.zip` / `.xpi` via **Install Add-on From File…**.

## Configure

1. Open **Tools → Thunderbird LLM Settings…**, or click **Settings** in the message popup / prioritize space
2. Set:
   - **API base URL** — e.g. `https://api.openai.com/v1` or `http://127.0.0.1:11434/v1` for Ollama
   - **API key** — required by most hosted providers; local servers may accept any non-empty value
   - **Model** — e.g. `gpt-4o-mini`, `llama3.2`
   - Triage limits (max messages / unread-only)
3. Click **Test connection**, then **Save**

## Usage

### Summarize / draft (message toolbar)

Open a message and click the **LLM Assist** button in the message display toolbar:

- **Summarize** — short overview, key points, and asks
- **Draft reply** — generates a reply and opens Compose with it filled in

### Prioritize inbox (Spaces toolbar)

Click **LLM Prioritize** in Thunderbird’s Spaces toolbar (left rail):

1. Click **Prioritize inbox**
2. Review the overview and ranked list (high / medium / low)
3. Click a subject to open that message

By default only **unread** inbox messages are scanned (configurable).

## Privacy

Email content you summarize, draft, or triage is sent to the LLM endpoint you configure. Prefer a local model if mail must stay on-device.

## Project layout

```
manifest.json
background.js
lib/          # email parsing, LLM client, prompts, settings
popup/        # message display action UI
space/        # inbox prioritization Space
options/      # settings page
icons/
shared/ui.css
```

## Notes

- Host permissions allow `https://*/*` plus localhost so you can point at custom endpoints.
- Prioritization returns structured JSON from the model; responses are best-effort ranked and linked back to real message IDs.
