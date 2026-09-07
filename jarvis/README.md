# JARVIS — Free (€0) local multi-agent PC assistant

**Lokal auf deinem PC nutzen** (nicht in der Cloud) — Anleitung: [docs/LOCAL_SETUP.md](docs/LOCAL_SETUP.md)

## Windows (schnell)

1. Branch `cursor/jarvis-core-foundation-93a9` klonen oder ZIP laden (siehe LOCAL_SETUP)
2. Ordner `jarvis` öffnen
3. `setup.bat` → danach `start.bat`
4. Browser: http://127.0.0.1:8787

## macOS / Linux

```bash
cd jarvis
chmod +x setup.sh && ./setup.sh
source .venv/bin/activate
uvicorn jarvis_app.main:app --host 127.0.0.1 --port 8787
```

## €0 stack

| Komponente | Free default |
|------------|--------------|
| Brain | `mock` offline, oder `ollama` lokal |
| Search | DuckDuckGo (kein Key) |
| TTS | `edge-tts` (kein Key) |
| STT | Browser-Mikrofon (Web Speech) €0 |
| PC control | `pyautogui` + Terminal + Dateisystem |
| DB | SQLite |

Bezahlte APIs sind **optional**, nie Pflicht.

## PC-Zugriff

Auf **deinem** Rechner: Apps/URLs, Tippen, Hotkeys, Maus, Scroll, Screenshot, Dateien, Terminal.  
HIGH-Risk → Freigabe in der UI (Allow führt die Aktion aus).

## Docs

- [LOCAL_SETUP.md](docs/LOCAL_SETUP.md) — Download + Windows/Linux/macOS
- [ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md)
- [FREE_STACK.md](docs/FREE_STACK.md)
