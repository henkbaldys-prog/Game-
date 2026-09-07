@echo off
REM JARVIS local setup for Windows (€0)
cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 (
  echo Python nicht gefunden. Installiere Python 3.11+ von https://www.python.org/downloads/
  echo Wichtig: Haken bei "Add python.exe to PATH" setzen.
  pause
  exit /b 1
)

python -m venv .venv
call .venv\Scripts\activate.bat
python -m pip install --upgrade pip
pip install -e ".[dev]"

if not exist .env (
  copy .env.example .env >nul
  echo .env erstellt — Standard: Mock-Brain (€0^)
)

echo.
echo Fertig. Start mit:  start.bat
echo Oder:  .venv\Scripts\activate ^&^& uvicorn jarvis_app.main:app --host 127.0.0.1 --port 8787
echo Dann Browser: http://127.0.0.1:8787
pause
