# JARVIS lokal auf DEINEM PC (nicht Cloud)

Jarvis steuert nur den Rechner, **auf dem der Server läuft**. Deshalb: Code auf deinen PC holen und dort starten.

## 1) Code herunterladen

### Option A — Git (empfohlen)

```bash
git clone https://github.com/henkbaldys-prog/Game-.git
cd Game-
git fetch origin cursor/jarvis-core-foundation-93a9
git checkout cursor/jarvis-core-foundation-93a9
cd jarvis
```

PR: https://github.com/henkbaldys-prog/Game-/pull/2

### Option B — ZIP ohne Git

1. Öffne https://github.com/henkbaldys-prog/Game-/tree/cursor/jarvis-core-foundation-93a9  
2. Grüner Button **Code → Download ZIP**  
3. ZIP entpacken → Ordner `jarvis` öffnen

## 2) Python

- Windows: https://www.python.org/downloads/ → **„Add python.exe to PATH“** anhaken  
- macOS/Linux: Python 3.11+

## 3) Install & Start

### Windows

Doppelklick bzw. in `jarvis`:

```bat
setup.bat
start.bat
```

### macOS / Linux

```bash
chmod +x setup.sh
./setup.sh
source .venv/bin/activate
uvicorn jarvis_app.main:app --host 127.0.0.1 --port 8787
```

Browser: **http://127.0.0.1:8787**

## 4) Bessere Antworten (€0, optional)

1. [Ollama](https://ollama.com) installieren  
2. `ollama pull llama3.2`  
3. In `jarvis/.env`:

```
JARVIS_LLM_PROVIDER=ollama
OLLAMA_MODEL=llama3.2
```

4. Jarvis neu starten

## Sicherheit

- Läuft nur auf `127.0.0.1` (nicht öffentlich im Internet)
- Löschen / gefährliche Shell-Befehle → Freigabe in der UI
- Cloud-Agent hat **keinen** Zugriff auf deinen Desktop

## Windows Extra

```bat
pip install pyperclip
```

Linux ggf.: `python3-tk`, `scrot` für Screenshots.
