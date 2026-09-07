# JARVIS — Free (€0) local multi-agent PC assistant

Komplett lokal, **keine bezahlten APIs nötig**. Auf **deinem** PC hat Jarvis vollen Zugriff (Maus, Tastatur, Apps, Dateien, Terminal) — gefährliche Aktionen brauchen Freigabe in der UI.

## Schnellstart (dein PC)

```bash
cd jarvis
python3 -m venv .venv
# Windows: .venv\Scripts\activate
source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
pytest
uvicorn jarvis_app.main:app --reload --port 8787
```

Öffne http://127.0.0.1:8787

## Besserer kostenloser Brain (optional)

1. Installiere [Ollama](https://ollama.com) (kostenlos)
2. `ollama pull llama3.2`
3. In `.env`: `JARVIS_LLM_PROVIDER=ollama`

## €0 Stack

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

Auf deinem Rechner (mit Display) kann Jarvis:

- Apps & URLs öffnen
- Tippen, Hotkeys, Maus, Scroll, Screenshot
- Dateien lesen/schreiben/löschen (Löschen = HIGH → Freigabe)
- Terminal-Befehle (gefährliche = Freigabe)

**LOW** Risiko: automatisch · **HIGH** Risiko: Approval in der UI

Diese Cloud-VM hat kein Desktop-Display — hier ist `computer.available == false`. Lokal bei dir: voller Zugriff.

## Docs

- [LOCAL_SETUP.md](docs/LOCAL_SETUP.md) — Windows / Linux / macOS
- [ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md)
- [FREE_STACK.md](docs/FREE_STACK.md)
