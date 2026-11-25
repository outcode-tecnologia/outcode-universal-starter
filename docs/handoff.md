# Handoff Protocol — Memória Viva do Projeto

> **Regra obrigatória (`AGENTS.md`):** Leia este arquivo integralmente ao iniciar qualquer sessão. Ao encerrar, execute `./scripts/verify.sh` após sua última alteração e atualize este documento antes de passar o bastão.

---

## Fase Atual

- **Projeto:** `outcode-universal-starter` (Template Base — **Blindado & Validado para Produção**)
- **Perfil ativo:** `template-full` (workspaces `apps/api`, `apps/web`, `apps/mobile`, `packages/shared`, `packages/ai`)
- **Objetivo corrente:** Template com Biome lint real, Drizzle ORM + PostgreSQL em `apps/api`, stubs testáveis em todos os perfis especializados, `setup-env.sh` com detecção de SO e fixação v1.x do `sdd-plugin`, e governança SDD multi-agente validados e prontos para commit.

---

## Último Agente / Modelo

- **Agente:** Antigravity
- **Data / Hora:** 2026-11-25 19:47 (-03:00)

---

## Status do `./scripts/verify.sh`

- **Status:** `PASSOU (100% VERDE)`
- **Última execução:** `./scripts/setup-env.sh`, `bun run lint -- --write` (Biome `2.6.9`) e `./scripts/verify.sh` executados e aprovados após todas as alterações:
  - `bun run typecheck`: aprovado em todos os workspaces (`@outcode/shared`, `@outcode/ai`, `@outcode/api`, `@outcode/web`, `@outcode/mobile`)
  - `bun run lint`: `biome check .` aprovado (zero erros/avisos)
  - `bun test`: todos os testes de `@outcode/api` (`_example`), `@outcode/web` e `@outcode/mobile` aprovados

---

## Últimas Alterações Realizadas

- **Lint Real com Biome (`2.6.9`):** instalado `@biomejs/biome` na raiz, criado `biome.json` e atualizado `"lint": "biome check ."` na raiz e em todos os workspaces (`apps/*`, `packages/*`).
- **Drizzle ORM + PostgreSQL em `apps/api`:** instalados `drizzle-orm`, `postgres` e `drizzle-kit`; adicionados scripts `db:generate` e `db:migrate`, criados `apps/api/drizzle.config.ts`, `apps/api/src/shared/db/schema.ts` e `apps/api/src/shared/db/index.ts` (com fallback seguro em testes sem `DATABASE_URL`) e atualizado `GET /health` em `apps/api/src/app.ts` para reportar status do banco (`connected` / `unconfigured` / `error`).
- **Stubs Testáveis no `scripts/init.ts`:** todos os perfis especializados agora geram `src/index.ts` e `src/index.test.ts` válidos em `bun:test`, além de testes smoke em `apps/web` e `apps/mobile`.
- **`scripts/setup-env.sh`:** adicionada detecção de SO (Linux/macOS/WSL, bloqueando Windows PowerShell puro), fixação de compatibilidade `v1.x` (`v1.0.2`) do `sdd-plugin`, e cópia condicional de `skills/` apenas quando `~/.agents/skills/` não existe ou com `--sync-skills`.
- **Governança (`AGENTS.md` e `README.md`):** exigida confirmação explícita antes de rodar `./scripts/setup-env.sh`, documentada a regra multi-agente (proibição de editar `*.test.ts` na fase _Green_ e execução obrigatória de `sdd-verificar` antes de commits fora do Claude Code), e alinhada a ordem exata de bootstrap (1. `setup-env.sh`, 2. `init`, 3. primeiro domínio + remoção de `_example`, 4. `/sdd:iniciar` e `/sdd:especificar`).

---

## Próximos Passos Recomendados

1. Commitar o repositório template `outcode-universal-starter`.
2. Para iniciar um novo produto: clonar com `git clone --depth=1`, executar `./scripts/setup-env.sh`, rodar `bun run init --name <projeto> --profile <perfil> [--with-ai]`, criar o primeiro domínio real e remover `_example`, executar `/sdd:iniciar` e iniciar features via `/sdd:especificar`.
