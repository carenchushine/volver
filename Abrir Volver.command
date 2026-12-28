#!/bin/zsh
cd "$(dirname "$0")"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
if ! command -v node >/dev/null; then echo "Falta Node.js. Se instala desde https://nodejs.org"; read -k1; exit 1; fi
(sleep 1.2; open "http://localhost:4170") &
node servidor.mjs
