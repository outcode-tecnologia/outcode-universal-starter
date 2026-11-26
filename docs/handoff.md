# Handoff Protocol — Memória Viva do Projeto

> **Regra obrigatória (`AGENTS.md`):** Leia este arquivo integralmente ao iniciar qualquer sessão. Ao encerrar, execute `./scripts/verify.sh` após sua última alteração e atualize este documento antes de passar o bastão.

---

## Fase Atual

- **Projeto:** `outcode-universal-starter` (Template Base — **Blindagem P0/P1 Aplicada & Validada**)
- **Perfil ativo:** `template-full` (workspaces `apps/api`, `apps/web`, `apps/mobile`, `packages/shared`, `packages/ai`)
- **Objetivo corrente:** Template endurecido contra Tenant Spoofing (`requireTenantAuth` via Bearer HMAC-SHA256), com `DrizzleExampleRepository` real em `apps/api`, `scripts/init.ts` seguro (`--dry-run`, trava de reinicialização e preservação de handoff) e `scripts/setup-env.sh` sem fallback silencioso para `v2.x`.

---

## Último Agente / Modelo

- **Agente:** Antigravity
- **Data / Hora:** 2026-11-26 20:17 (-03:00)

---

## Status do `./scripts/verify.sh`

- **Status:** `PASSOU (100% VERDE)`
- **Última execução:** `./scripts/verify.sh` executado após todas as correções de segurança P0/P1, Biome format e validação de tipos em `scripts/init.ts`.

---

## Últimas Alterações Realizadas

- **P0 Auth & Isolamento Multi-Tenant (`apps/api`):** criado `apps/api/src/shared/auth/tenant-context.ts` com `createAuthToken`, `verifyAuthToken` e `requireTenantAuth()` (HMAC-SHA256 via `AUTH_SECRET`, sem fallback inseguro em produção); atualizado `apps/api/src/modules/_example/example.routes.ts` para derivar `tenantId` exclusivamente do token autenticado e atualizado `example.test.ts` com testes adversariais (401 sem token/adulterado/expirado, 403 em tentativa de spoofing via `x-tenant-id` e isolamento entre tenants).
- **Persistência Real Drizzle (`apps/api`):** implementado `DrizzleExampleRepository` em `apps/api/src/modules/_example/example.repository.ts` com `WHERE tenant_id = ...` explícito em todas as queries e seleção automática em `apps/api/src/app.ts` quando `DATABASE_URL` está configurada.
- **Bootstrap Seguro (`scripts/init.ts` + `scripts/init.test.ts`):** adicionados `--dry-run`, trava contra reinicialização acidental (`--force` para sobrescrever) e preservação de histórico prévio em `docs/handoff.md`, validados por testes unitários em `scripts/init.test.ts`.
- **Setup Seguro (`scripts/setup-env.sh`):** removido fallback silencioso para `v2.x/main` quando nenhuma tag `v1.*` do `sdd-plugin` é encontrada.

---

## Próximos Passos Recomendados

1. Clonar `outcode-tecnologia/outcode-universal-starter` com `git clone --depth=1` ao iniciar um novo produto.
2. Executar `./scripts/setup-env.sh`, rodar `bun run init --name <projeto> --profile <perfil> [--with-ai] --dry-run` e depois sem `--dry-run`.
3. Criar o primeiro domínio real baseado em `_example` e remover `_example`, ativar `/sdd:iniciar` e iniciar features via `/sdd:especificar`.
