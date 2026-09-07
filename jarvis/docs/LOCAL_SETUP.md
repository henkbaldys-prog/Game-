# JARVIS lokal starten (voller PC-Zugriff, €0)

Jarvis steuert **den Rechner, auf dem der Server läuft**. Für Maus/Tastatur/Screenshot musst du ihn lokal starten — nicht in der Cloud-VM.

## Voraussetzungen

- Python 3.11+
- (Optional) [Ollama](https://ollama.com) für lokalen LLM ohne Kosten
- Desktop-Session (Windows / macOS / Linux mit DISPLAY)

## Install

```bash
cd jarvis
python -m venv .venv
# Windows PowerShell:
# .\.venv\Scripts\Activate.ps1
source .venv/bin/activate
pip install -e ".[dev]"
copy .env.example .env   # Windows
# cp .env.example .env   # Linux/macOS
```

### Windows Extra

Falls `pyautogui` Probleme macht:

```bash
pip install pyperclip
```

Unter Linux ggf. `python3-tk` / `scrot` für Screenshots.

## Start

```bash
uvicorn jarvis_app.main:app --host 127.0.0.1 --port 8787
```

UI: http://127.0.0.1:8787

## Sicherheit

- Jarvis bindet standardmäßig auf `127.0.0.1` (nur lokal)
- HIGH-Risk (Löschen, gefährliche Shell) → Freigabe in der Sidebar
- Secrets nur in `.env` (gitignored)

## Voice

- **Voice Out**: edge-tts (kostenlos)
- **Mikrofon**: Browser Web Speech API (kostenlos) — Button MIC
- Wake-Wort „Jarvis …“ wird clientseitig erkannt und als Befehl gesendet

## Ollama (empfohlen für echte Antworten)

```bash
ollama pull llama3.2
```

`.env`:

```
JARVIS_LLM_PROVIDER=ollama
OLLAMA_MODEL=llama3.2
```
