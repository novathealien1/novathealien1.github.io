# ai-studio.html

**Version 1.0.0** · `aliendesign/ai-studio.html`

Browser-side chat assistant: streaming Anthropic Messages API, native
tool use, structured outputs via JSON-schema tool forcing, localStorage
memory, slash commands.

## What's already 2026

- Streaming SSE reader (no polling)
- Native Anthropic tool calling + JSON-schema validation
- Forced tool-choice for structured output mode
- Conversation transcript persisted to localStorage under `aiStudio:mem`
- Slash commands (`/clear`, `/help`), Enter-to-send, Shift+Enter newline

## Plans for v1.1

- Provider onboarding for GitHub Models (free tier) using existing GitHub
  OAuth token from this repo's connected account.
- Conversation export to JSON via `Blob` + `<a download>` (already shipped).
- Add the C-subset `run_code` tool by importing `assets/ccs-runtime.js`.
- Optional Web Speech API voice input.
