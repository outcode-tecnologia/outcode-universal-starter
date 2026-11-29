# Changelog — OutCode Universal Starter

Todas as alterações relevantes neste repositório são documentadas neste arquivo seguindo o padrão [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e versionamento semântico ([SemVer](https://semver.org/lang/pt-BR/)).

---

## [1.0.3] — 2026-11-29

Auditoria ponta a ponta (funcionalidade, segurança, qualidade, produtividade e governança) com correção de conformidade Biome pós-`init` no perfil `api-only`.

### Corrigido

- **`scripts/init.ts` (`sortTopLevelImports` e `wrapLongImportLines`):** reordena imports top-level e quebra automaticamente linhas de import que ultrapassem 100 colunas após a reescrita de `@outcode/` para `@<projeto>/` em arquivos `.ts`/`.tsx`, garantindo conformidade imediata com `biome check .` independentemente do nome do projeto (ex.: `@audit-api/shared`).

### Adicionado

- **`scripts/init.test.ts`:** novo teste automatizado de conformidade com `biome check .` cobrindo `apps/api/src/modules/_example/` após `runInit` com `--name audit-api --profile api-only --with-ai` (total: 26 testes verdes).

---

## [1.0.2] — 2026-11-27

Correção das vulnerabilidades de dependências apontadas por `bun audit` na auditoria ponta a ponta.

### Segurança

- **`zod` `^3.24.1` → `^4.6.7`:** corrige **GHSA-mrhx-c7xc-m3w5** (ALTA) — exaustão de memória ao validar coleções restritas superdimensionadas (`<4.6.6`). Atualizado em `packages/shared`, `packages/ai` e, transitivamente, em `apps/api`.
- **`@hono/zod-validator` `^0.4.1` → `^0.9.1`:** versão compatível com `zod` v4 (peer `^4.2.1`), mantendo a validação de borda em `apps/api`.
- **`esbuild`:** adicionado campo `overrides` na raiz (`"esbuild": "^0.25.0"`) eliminando **GHSA-67mh-4wv8-2f99** (MODERADA) — presente apenas em `drizzle-kit > esbuild` (devDependency, sem fix upstream, pois `drizzle-kit@0.31.11` ainda empacota `esbuild@0.18.20`). Validado que `bun --filter @outcode/api db:generate` continua gerando migrations normalmente.

### Resultado

- `bun audit`: **0 vulnerabilidades** (antes: 1 alta + 1 moderada).
- `./scripts/verify.sh`: `typecheck`, `biome check .` e **25 testes** 100% verdes após a migração para `zod` v4.

---

## [1.0.1] — 2026-11-27

Correções pós-auditoria ponta a ponta cobrindo funcionalidade pós-`init`, alinhamento documental, segurança HTTP/auth, testes e CI.

### Corrigido

- **`scripts/init.ts`:** corrigida a formatação de `tsconfig.json` (`"include": ["src"]`), a ordenação alfabética de imports quando `packages/ai` está ativo (`@<proj>/ai` antes de `@<proj>/shared`) e a preservação inline do campo `workspaces` em `package.json`, garantindo que `./scripts/verify.sh` (Biome) passe imediatamente após inicializar qualquer perfil especializado.
- **Documentação & Skills:** removida menção ao `bunfig.toml` inexistente em `README.md`, corrigidos os nomes reais dos arquivos em `apps/api/src/modules/_example/` (`example.*.ts`), atualizados os prompts de `cms-plugin` (`apps/plugin`) e `iot-firmware` (`apps/firmware`), e alinhados `AGENTS.md`, `db-migration/SKILL.md`, `create-module/SKILL.md` e `deploy-swarm/SKILL.md` com a estrutura real (`apps/api/src/shared/db/` e pacotes opcionais sob demanda + exceção _type-only_ de `AppType` para Hono RPC).

### Segurança

- **`apps/api/src/shared/auth/tenant-context.ts`:** validação estrita em `NODE_ENV=production` exigindo `AUTH_SECRET` com mínimo de 32 caracteres e bloqueando o valor placeholder de `.env.example` (`AuthSecretInvalidError`).
- **`apps/api/src/app.ts`:** adicionados middlewares `secureHeaders()`, `cors()` configurável via `ALLOWED_ORIGINS`, `bodyLimit()` (1 MB) e `onError()` mascarando detalhes internos em respostas `500`.
- **`scripts/setup-env.sh`:** checagem explícita de `git` e `curl` antes da execução.

### Adicionado

- **CI/CD:** adicionado workflow `.github/workflows/ci.yml` executando `bun install --frozen-lockfile`, `./scripts/verify.sh` e smoke check de `bun run init --dry-run`.
- **Testes:** adicionados testes automatizados de conformidade Biome no `scripts/init.test.ts` (`cli-tool` e `worker-pipeline`), testes unitários do `DrizzleExampleRepository`, headers de segurança, erro 500 mascarado e validação de `AUTH_SECRET` em `example.test.ts`, e testes de resposta nula/`timeoutMs` em `packages/ai/src/index.test.ts`.
- **DX:** adicionada dica de produtividade WSL2 (clone em filesystem nativo Linux) no `README.md`.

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
