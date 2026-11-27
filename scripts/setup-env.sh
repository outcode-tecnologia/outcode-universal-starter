#!/usr/bin/env bash
set -euo pipefail

SYNC_SKILLS=false
for arg in "$@"; do
  case "$arg" in
    --sync-skills)
      SYNC_SKILLS=true
      ;;
    --help|-h)
      echo "Uso: ./scripts/setup-env.sh [--sync-skills]"
      echo "  --sync-skills  Sobrescreve ~/.agents/skills/ com as skills do sdd-plugin"
      exit 0
      ;;
  esac
done

echo "==> [0/4] Verificando Sistema Operacional..."
OS_NAME="$(uname -s 2>/dev/null || echo 'Unknown')"
case "$OS_NAME" in
  Linux)
    if grep -qi microsoft /proc/version 2>/dev/null; then
      echo "  -> Ambiente detectado: WSL (Linux)"
    else
      echo "  -> Ambiente detectado: Linux"
    fi
    ;;
  Darwin)
    echo "  -> Ambiente detectado: macOS"
    ;;
  MINGW*|MSYS*|CYGWIN*|Windows_NT|*)
    echo "[setup-env] ERRO: Sistema não suportado diretamente ($OS_NAME)." >&2
    echo "  Este script não deve rodar no Windows PowerShell/CMD puro." >&2
    echo "  Abra seu terminal no WSL (Ubuntu) ou Linux/macOS e execute:" >&2
    echo "    ./scripts/setup-env.sh" >&2
    exit 1
    ;;
esac

for required_cmd in git curl; do
  if ! command -v "$required_cmd" >/dev/null 2>&1; then
    echo "[setup-env] ERRO: '$required_cmd' não encontrado no PATH. Instale '$required_cmd' antes de continuar." >&2
    exit 1
  fi
done

ensure_path_line() {
  local rc_file="$1"
  local line="$2"

  if [ ! -f "$rc_file" ]; then
    touch "$rc_file"
  fi

  if ! grep -Fqx "$line" "$rc_file"; then
    printf '\n%s\n' "$line" >> "$rc_file"
  fi
}

echo "==> [1/4] Verificando runtime Bun..."
export BUN_INSTALL="${BUN_INSTALL:-$HOME/.bun}"
export PATH="$BUN_INSTALL/bin:$PATH"

if ! command -v bun >/dev/null 2>&1; then
  echo "  -> Bun não encontrado. Instalando..."
  if command -v unzip >/dev/null 2>&1; then
    curl -fsSL https://bun.sh/install | bash
  elif command -v python3 >/dev/null 2>&1; then
    echo "  -> 'unzip' ausente; realizando instalação compatível via Python..."
    arch="$(uname -m)"
    case "$arch" in
      x86_64|amd64) bun_arch="x64" ;;
      aarch64|arm64) bun_arch="aarch64" ;;
      *)
        echo "[setup-env] ERRO: arquitetura não suportada automaticamente: $arch" >&2
        exit 1
        ;;
    esac
    tmp_zip="$(mktemp /tmp/bun-XXXXXX.zip)"
    tmp_dir="$(mktemp -d /tmp/bun-extract-XXXXXX)"
    curl -fsSL "https://github.com/oven-sh/bun/releases/latest/download/bun-linux-${bun_arch}.zip" -o "$tmp_zip"
    python3 -m zipfile -e "$tmp_zip" "$tmp_dir"
    mkdir -p "$BUN_INSTALL/bin"
    cp "$tmp_dir/bun-linux-${bun_arch}/bun" "$BUN_INSTALL/bin/bun"
    chmod +x "$BUN_INSTALL/bin/bun"
    ln -sf "$BUN_INSTALL/bin/bun" "$BUN_INSTALL/bin/bunx"
    rm -rf "$tmp_zip" "$tmp_dir"
  else
    curl -fsSL https://bun.sh/install | bash
  fi
else
  echo "  -> Bun já instalado: $(command -v bun) ($(bun --version))"
fi

BUN_EXPORT_INSTALL='export BUN_INSTALL="$HOME/.bun"'
BUN_EXPORT_PATH='export PATH="$BUN_INSTALL/bin:$PATH"'
ensure_path_line "$HOME/.bashrc" "$BUN_EXPORT_INSTALL"
ensure_path_line "$HOME/.bashrc" "$BUN_EXPORT_PATH"
ensure_path_line "$HOME/.zshrc" "$BUN_EXPORT_INSTALL"
ensure_path_line "$HOME/.zshrc" "$BUN_EXPORT_PATH"

echo "==> [2/4] Verificando sdd-plugin (compatibilidade v1.x) em ~/tools/sdd-plugin..."
SDD_DIR="$HOME/tools/sdd-plugin"
SDD_REPO="https://github.com/geraldodominguez/sdd-plugin.git"

mkdir -p "$HOME/tools"
if [ ! -d "$SDD_DIR/.git" ]; then
  echo "  -> Clonando $SDD_REPO em $SDD_DIR..."
  git clone "$SDD_REPO" "$SDD_DIR"
else
  echo "  -> Atualizando refs/tags em $SDD_DIR..."
  git -C "$SDD_DIR" fetch --tags --force origin
fi

SDD_V1_TAG="$(git -C "$SDD_DIR" tag -l 'v1.*' --sort=-v:refname | head -n 1 || true)"
if [ -n "$SDD_V1_TAG" ]; then
  echo "  -> Fixando versão compatível v1.x: $SDD_V1_TAG"
  git -C "$SDD_DIR" checkout --quiet "$SDD_V1_TAG"
else
  echo "[setup-env] ERRO: nenhuma tag v1.* encontrada em $SDD_DIR." >&2
  echo "  Fallback automático para v2.x/main desabilitado por segurança de compatibilidade." >&2
  exit 1
fi

echo "==> [3/4] Configurando PATH do sdd-plugin e gerenciando skills globais..."
SDD_EXPORT_PATH='export PATH="$HOME/tools/sdd-plugin/bin:$PATH"'
ensure_path_line "$HOME/.bashrc" "$SDD_EXPORT_PATH"
ensure_path_line "$HOME/.zshrc" "$SDD_EXPORT_PATH"
export PATH="$HOME/tools/sdd-plugin/bin:$PATH"

if [ -d "$SDD_DIR/skills" ]; then
  if [ ! -d "$HOME/.agents/skills" ] || [ "$SYNC_SKILLS" = true ]; then
    mkdir -p "$HOME/.agents/skills"
    cp -R "$SDD_DIR/skills/." "$HOME/.agents/skills/"
    echo "  -> Skills copiadas para $HOME/.agents/skills/"
  else
    echo "  -> $HOME/.agents/skills já existe (use --sync-skills para sobrescrever e evitar duplicação com o plugin nativo do Claude Code)."
  fi
fi

echo "==> [4/4] Validando ferramentas instaladas..."
BUN_BIN="$(command -v bun || true)"
SDD_BIN="$(command -v sdd-iniciar || true)"

if [ -z "$BUN_BIN" ]; then
  echo "[setup-env] ERRO: 'bun' não encontrado no PATH após setup." >&2
  exit 1
fi

if [ -z "$SDD_BIN" ]; then
  echo "[setup-env] ERRO: 'sdd-iniciar' não encontrado no PATH após setup." >&2
  exit 1
fi

echo ""
echo "✔ Ambiente configurado com sucesso!"
echo "  - bun:         $BUN_BIN (v$(bun --version))"
echo "  - sdd-iniciar: $SDD_BIN (${SDD_V1_TAG:-main})"
echo "  - skills:      $HOME/.agents/skills/"
echo ""
echo "Obs.: caso esteja em um shell já aberto, recarregue seu perfil ou execute:"
echo '  export PATH="$HOME/.bun/bin:$HOME/tools/sdd-plugin/bin:$PATH"'
