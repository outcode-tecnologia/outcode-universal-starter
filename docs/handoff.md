# Handoff Protocol — Memória Viva do Projeto

> **Regra obrigatória (`AGENTS.md`):** Leia este arquivo integralmente ao iniciar qualquer sessão. Ao encerrar, atualize `CHANGELOG.md`, execute `./scripts/verify.sh` após sua última alteração e atualize este documento antes de commitar/versionar.

---

## Fase Atual

- **Projeto:** `outcode-universal-starter` (**v1.0.3** — Auditoria Ponta a Ponta + Correção de Conformidade Biome Pós-`init`)
- **Perfil ativo:** `template-full` (workspaces `apps/api`, `apps/web`, `apps/mobile`, `packages/shared`, `packages/ai`)
- **Objetivo corrente:** Auditoria ponta a ponta concluída, bug de ordenação/largura de imports pós-`init` em `apps/api` corrigido via TDD, suíte completa e simulações E2E (`api-only --with-ai` e `cli-tool`) 100% verdes.

---

## Último Agente / Modelo

- **Agente:** Antigravity (Gemini 4)
- **Data / Hora:** 2026-11-29 17:09 (-03:00)

---

## Status do `./scripts/verify.sh`

- **Status:** `PASSOU (100% VERDE)`
- **Última execução:** `./scripts/verify.sh` na versão `1.0.3` (typecheck nos 5 workspaces, `biome check .` em 43 arquivos e **26 testes / 0 falhas**). `bun audit`: **0 vulnerabilidades** em 94 pacotes. Simulações E2E em `/tmp/` (`api-only --with-ai` com 22 testes e `cli-tool` com 6 testes) 100% verdes.

---

## Últimas Alterações Realizadas

- **Correção pós-auditoria (`v1.0.3`):**
  - `scripts/init.ts`: adicionadas `sortTopLevelImports` e `wrapLongImportLines` em `rewriteNamespaces()` para manter conformidade com `biome check .` independentemente do nome e tamanho do namespace escolhido.
  - `scripts/init.test.ts`: adicionado teste de regressão de conformidade Biome para `apps/api` após reescrita de namespace (`@audit-api/`).
- **Segurança (`v1.0.2` consolidado em `main`):** `zod` `^4.6.7`, `@hono/zod-validator` `^0.9.1`, `overrides.esbuild = ^0.25.0` (`bun audit` zerado).
- Atualizados `CHANGELOG.md`, `package.json` (`1.0.3`) e este handoff.

---

## Próximos Passos Recomendados

1. (Opcional / Backlog CI) Adicionar `service: postgres` no `.github/workflows/ci.yml` para testes de integração reais contra PostgreSQL e expandir o smoke test do CI para rodar `init` + `verify.sh` em `api-only` e `cli-tool`.
2. Avaliar, em sessão própria, o salto de `typescript` 5.9.x → 7.0.x e `openai` 4.x → 7.x.
3. Para novos produtos, clonar `outcode-tecnologia/outcode-universal-starter` (`git clone --depth=1`, preferencialmente em `~/workspace/` no WSL2), rodar `./scripts/setup-env.sh`, usar `.agents/skills/project-discovery/SKILL.md` e executar `bun run init`.
