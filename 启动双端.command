#!/bin/bash
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  for file in "$HOME"/.local/node-v*/bin/node; do
    if [[ -x "$file" ]]; then export PATH="$(dirname "$file"):$PATH"; fi
  done
fi
if ! command -v python3 >/dev/null || ! command -v npm >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0])>=22?0:1)' 2>/dev/null; then
  echo '请先安装 Node.js 24（含 npm）和 Python 3。'
  exit 1
fi
if [[ ! -f node_modules/@electric-sql/pglite/package.json ]]; then
  npm ci --no-audit --no-fund
fi
export OPEN_YJ=1
exec npm start

