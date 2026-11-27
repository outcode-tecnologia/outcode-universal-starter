# Handoff Protocol — Memória Viva do Projeto

> **Regra obrigatória (`AGENTS.md`):** Leia este arquivo integralmente ao iniciar qualquer sessão. Ao encerrar, atualize `CHANGELOG.md`, execute `./scripts/verify.sh` após sua última alteração e atualize este documento antes de commitar/versionar.

---

## Fase Atual

- **Projeto:** `outcode-universal-starter` (**v1.0.2** — Correção de Vulnerabilidades de Dependências)
- **Perfil ativo:** `template-full` (workspaces `apps/api`, `apps/web`, `apps/mobile`, `packages/shared`, `packages/ai`)
- **Objetivo corrente:** Vulnerabilidades de `bun audit` (zod ALTA + esbuild MODERADA) corrigidas na branch `claude/changes`, suíte 100% verde, versionadas (`v1.0.2`). Pendente: merge em `main`, tag `v1.0.2` e push.

---

## Último Agente / Modelo

- **Agente:** Claude Code (Opus 4.8)
- **Data / Hora:** 2026-11-27 21:30 (-03:00)

---

## Status do `./scripts/verify.sh`

- **Status:** `PASSOU (100% VERDE)`
- **Última execução:** `./scripts/verify.sh` 100% verde na versão `1.0.2` após migração para `zod` v4 (typecheck, Biome e 25 testes). `bun audit`: 0 vulnerabilidades.

---

## Últimas Alterações Realizadas

- **Segurança (v1.0.2):** `zod` migrado para `^4.6.7` em `packages/shared` e `packages/ai` (corrige GHSA-mrhx-c7xc-m3w5, ALTA); `@hono/zod-validator` → `^0.9.1` (compat zod v4) em `apps/api`; `overrides.esbuild = ^0.25.0` na raiz (corrige GHSA-67mh-4wv8-2f99, MODERADA, dev-only de `drizzle-kit`).
- Validado `bun --filter @outcode/api db:generate` com o novo esbuild e suíte completa 100% verde; `bun audit` zerado.
- Atualizados `CHANGELOG.md`, `package.json` (`1.0.2`) e este handoff.

---

## Próximos Passos Recomendados

1. Revisar o diff da branch `claude/changes`, merge `--no-ff` em `main`, criar tag `git tag -a v1.0.2` e `git push origin main --tags` (atualiza o CI com o starter sem vulnerabilidades).
2. Avaliar, em sessão própria, o salto de `typescript` 5.9.x → 7.0.x (port nativo) e, opcionalmente, `openai` 4.x → 7.x — ambos majors fora do escopo desta correção.
3. Para novos produtos, clonar `outcode-tecnologia/outcode-universal-starter` (`git clone --depth=1`, preferencialmente em `~/workspace/` no WSL2), rodar `./scripts/setup-env.sh`, usar `.agents/skills/project-discovery/SKILL.md` e executar `bun run init`.
