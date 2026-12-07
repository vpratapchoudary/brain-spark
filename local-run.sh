#!/usr/bin/env bash
# Start Brain Spark on this machine.
#   ./local-run.sh       build the frontend, then serve the app on http://localhost:8080
#   ./local-run.sh dev   hot reload: Vite on http://localhost:5173, API on port 8080
#   PORT=9000 ./local-run.sh   to change the app (or API) port
set -euo pipefail

cd "$(dirname "$0")"
PORT="${PORT:-8080}"
MODE="${1:-serve}"

if [ "$MODE" != "serve" ] && [ "$MODE" != "dev" ]; then
  echo "Usage: ./local-run.sh [dev]" >&2
  exit 2
fi

if ! command -v uv >/dev/null 2>&1; then
  echo "uv is not installed. See https://docs.astral.sh/uv/getting-started/installation/" >&2
  exit 1
fi

# nvm only puts node on PATH in interactive shells, so load it here if needed.
if ! command -v node >/dev/null 2>&1 && [ -s "${NVM_DIR:-$HOME/.nvm}/nvm.sh" ]; then
  set +eu
  . "${NVM_DIR:-$HOME/.nvm}/nvm.sh"
  set -eu
fi
if ! command -v npm >/dev/null 2>&1; then
  echo "Node.js (20.19+ or 22.12+) is needed to build the frontend: https://nodejs.org" >&2
  exit 1
fi

if [ ! -f .env ]; then
  cp .env.example .env
  chmod 600 .env
  echo "Created .env. Add GEMINI_API_KEY and ANTHROPIC_API_KEY to it, then run this again for AI quizzes."
  echo "Starting now with the offline question bank only."
fi

# Another virtualenv being active would otherwise make uv print a warning on every command.
unset VIRTUAL_ENV
uv sync

# Reinstall only when the lockfile is newer than what is installed.
if [ ! -f web/node_modules/.package-lock.json ] ||
  [ web/package-lock.json -nt web/node_modules/.package-lock.json ]; then
  (cd web && npm ci --no-audit --no-fund)
fi

API=(uv run uvicorn --factory app.main:create_app --reload --reload-dir app
  --host 127.0.0.1 --port "$PORT")

if [ "$MODE" = "dev" ]; then
  # In dev the browser is on Vite's port, so Google must send it back there.
  export PUBLIC_URL="http://localhost:5173"
  "${API[@]}" &
  API_PID=$!
  trap 'kill "$API_PID" 2>/dev/null || true' EXIT
  echo "Brain Spark (dev): http://localhost:5173  (Ctrl+C to stop)"
  (cd web && API_URL="http://127.0.0.1:${PORT}" npm run dev)
else
  export PUBLIC_URL="http://localhost:${PORT}"
  (cd web && npm run build)
  echo "Brain Spark: http://localhost:${PORT}  (Ctrl+C to stop)"
  exec "${API[@]}"
fi
