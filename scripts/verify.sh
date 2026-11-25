#!/usr/bin/env bash
set -euo pipefail

if ! command -v bun >/dev/null 2>&1; then
  if [ -x "${HOME}/.bun/bin/bun" ]; then
    export BUN_INSTALL="${HOME}/.bun"
    export PATH="${BUN_INSTALL}/bin:${PATH}"
  else
    echo "[verify] ERRO: bun não encontrado no PATH. Instale via: curl -fsSL https://bun.sh/install | bash" >&2
    exit 1
  fi
fi

echo "==> [1/3] Executando typecheck (bun run typecheck)..."
bun run typecheck

echo "==> [2/3] Executando lint (bun run lint)..."
bun run lint

echo "==> [3/3] Executando testes (bun test)..."
bun test

echo "✔ [verify] Todas as verificações (typecheck, lint e bun test) passaram com sucesso!"
