#!/usr/bin/env bash
# JARVIS local setup for Linux/macOS (€0)
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3.11+ fehlt."
  exit 1
fi

python3 -m venv .venv
# shellcheck disable=SC1091
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -e ".[dev]"

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo ".env erstellt — Standard: Mock-Brain (€0)"
fi

echo
echo "Fertig. Start:"
echo "  source .venv/bin/activate"
echo "  uvicorn jarvis_app.main:app --host 127.0.0.1 --port 8787"
echo "Browser: http://127.0.0.1:8787"
