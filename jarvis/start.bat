@echo off
cd /d "%~dp0"
call .venv\Scripts\activate.bat
echo JARVIS startet auf http://127.0.0.1:8787
uvicorn jarvis_app.main:app --host 127.0.0.1 --port 8787
