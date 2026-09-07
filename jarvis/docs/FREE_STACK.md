# JARVIS Free Stack (€0)

## What costs money? Nothing by default.

| Need | Free solution |
|------|----------------|
| Chat brain | MockProvider or [Ollama](https://ollama.com) (`JARVIS_LLM_PROVIDER=ollama`) |
| Web research | `duckduckgo-search` |
| Page analysis | `httpx` fetch + HTML strip |
| TTS voice out | `edge-tts` |
| STT | Browser Web Speech (UI mic) €0; optional Vosk offline model |
| Wake word | Text detector on transcript (`/api/wake/check`) |
| PC control | `pyautogui`, subprocess, filesystem, webbrowser |
| Storage | SQLite + FTS |

## Full PC access tools

`open_app`, `open_url`, `type_text`, `press_key`, `hotkey`, `move_mouse`, `click`, `scroll`, `screenshot`, `read_file`, `write_file`, `list_dir`, `delete_file`, `run_terminal`

HIGH-risk actions require UI approval.

## Optional upgrades (still free if self-hosted)

- Ollama models: `ollama pull llama3.2`
- Hermes Agent locally via its OpenAI-compatible server
- Vosk German model for offline STT

## Never commit secrets

Use `.env` only. `.env` is gitignored.
