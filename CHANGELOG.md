# Changelog — OutCode Universal Starter

Todas as alterações relevantes neste repositório são documentadas neste arquivo seguindo o padrão [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e versionamento semântico ([SemVer](https://semver.org/lang/pt-BR/)).

---

## [1.0.0] — 2026-11-26

Primeira versão estável e validada do `outcode-universal-starter` publicada em `outcode-tecnologia/outcode-universal-starter`.

### Adicionado

- **Constituição & Compatibilidade Multi-Agente:**
  - `AGENTS.md` (regras de Bun exclusivo, Bun Workspaces, Repository Pattern estrito, Zod first, `tenant_id` indexado, `packages/ai`, TDD com `bun test`, SDD + regras de proteção para Antigravity CLI / Codex CLI, e protocolo obrigatório de versionamento e handoff).
  - Symlinks relativos na raiz: `CLAUDE.md -> AGENTS.md`, `GEMINI.md -> AGENTS.md`, `.agent -> .agents`, `.claude/skills -> ../.agents/skills`.
- **Progressive Disclosure Skills (`.agents/skills/`):**
  - `project-discovery`: triagem de projeto (`GREENFIELD` vs `BROWNFIELD`/`LEGACY-TO-NEW` e Complexidade Nível 1–4) com trava de inspeção estática em legado.
  - `create-module`: criação de novos domínios em `apps/api` espelhando `_example`.
  - `db-migration`: regras Drizzle ORM (`id` UUID, `tenant_id` indexado, timestamps e revisão SQL).
  - `deploy-swarm`: Docker multi-stage (`oven/bun:1-alpine`), secrets, Traefik v3 SSL e `GET /health`.
- **Núcleo Executável do Monorepo:**
  - Contratos Schema-First em `packages/shared` (`@outcode/shared`) com Zod.
  - Cliente abstrato de IA em `packages/ai` (`@outcode/ai`) compatível com OpenAI SDK (LiteLLM/OpenRouter), incluindo `complete()`, `completeStructured()` com validação Zod, `timeoutMs`, `maxRetries`, `onUsage` e `runWithGuardrails()` (anti-loop, orçamento de tokens e timeout).
  - API canônica em `apps/api` (`@outcode/api`) com Hono RPC, `@hono/zod-validator`, Drizzle ORM + PostgreSQL (`apps/api/src/shared/db/`, `drizzle.config.ts`, `GET /health` reportando status do banco) e módulo `_example/` (`DrizzleExampleRepository` e `InMemoryExampleRepository`).
  - Stubs tipados e testáveis em `apps/web` (`@outcode/web`) e `apps/mobile` (`@outcode/mobile`).
  - Infraestrutura local em `docker-compose.yml` (`pgvector/pgvector:pg16` e `redis:7-alpine`).
- **Automação & Qualidade:**
  - `scripts/setup-env.sh`: detecção de SO (Linux/macOS/WSL), instalação de Bun, fixação de `sdd-plugin` `v1.x` (`v1.0.2`), configuração idempotente de `PATH` e cópia condicional de skills.
  - `scripts/init.ts` + `scripts/init.test.ts`: bootstrap para os 15 perfis de projeto com `--with-ai`, `--dry-run`, trava contra reinicialização acidental (`--force`), criação de stubs testáveis e preservação de histórico em `docs/handoff.md`.
  - `scripts/verify.sh` + `biome.json`: gate completo executando `bun run typecheck`, `biome check .` e `bun test`.

### Segurança

- Substituído uso direto de `x-tenant-id` no módulo canônico `_example` por autenticação via token Bearer assinado (`HMAC-SHA256` em `apps/api/src/shared/auth/tenant-context.ts`) com testes adversariais (`401` sem token/adulterado/expirado e `403` em tentativa de spoofing de tenant).
- Removido fallback silencioso para `v2.x/main` no `scripts/setup-env.sh` quando nenhuma tag `v1.*` do `sdd-plugin` é encontrada.
