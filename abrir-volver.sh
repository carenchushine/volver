#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Falta Node.js. Se instala desde https://nodejs.org"
  exit 1
fi
(sleep 1.2 && (xdg-open "http://localhost:4170" 2>/dev/null || open "http://localhost:4170" 2>/dev/null || true)) &
node servidor.mjs
