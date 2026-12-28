#!/bin/bash
set -eu
cd "$(dirname "$0")"
umask 077
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  for file in "$HOME"/.local/node-v*/bin/node; do
    if [[ -x "$file" ]]; then export PATH="$(dirname "$file"):$PATH"; fi
  done
fi
if ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)' 2>/dev/null; then
  echo '请先安装 Node.js 22 或 24，再重新打开。'
  exit 1
fi
if [[ ! -f server/.env ]] || ! grep -Eq '^DEEPSEEK_API_KEY=[^[:space:]]+' server/.env; then
  echo '首次配置 · 从 https://platform.deepseek.com/api_keys 获取 API Key。'
  echo '在此粘贴 DeepSeek API Key，按回车。输入内容不会显示。'
  IFS= read -rs secret
  echo
  printf '%s' "$secret" | node server/start.js --configure
  unset secret
else
  echo '按回车启动。如需更换 DeepSeek API Key，输入 1 后回车。'
  IFS= read -r change
  if [[ "$change" == 1 ]]; then
    echo '粘贴新的 DeepSeek API Key 后按回车，输入内容不会显示。'
    IFS= read -rs secret
    echo
    printf '%s' "$secret" | node server/start.js --configure
    unset secret
  fi
fi
exec node server/start.js
