#!/bin/bash
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
for file in "$HOME"/.local/node-v24*/bin/node "$HOME"/.nvm/versions/node/v24*/bin/node; do
  if [[ -x "$file" ]]; then export PATH="$(dirname "$file"):$PATH"; fi
done
if ! node -e 'process.exit(+process.versions.node.split(".")[0]>=24?0:1)' 2>/dev/null; then
  echo '请先安装 Node.js 24 或更高版本，再运行此文件。'
  exit 1
fi
exec node scripts/start.cjs --open
