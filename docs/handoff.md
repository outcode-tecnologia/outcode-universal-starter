# Handoff Protocol — Memória Viva do Projeto

> **Regra obrigatória (`AGENTS.md`):** Leia este arquivo integralmente ao iniciar qualquer sessão. Ao encerrar, atualize `CHANGELOG.md`, execute `./scripts/verify.sh` após sua última alteração e atualize este documento antes de commitar/versionar.

---

## Fase Atual

- **Projeto:** `outcode-universal-starter` (**v1.0.1** — Pós-Auditoria & Endurecimento)
- **Perfil ativo:** `template-full` (workspaces `apps/api`, `apps/web`, `apps/mobile`, `packages/shared`, `packages/ai`)
- **Objetivo corrente:** Correções integrais da auditoria ponta a ponta aplicadas, testadas com Biome/TypeScript/`bun test`, versionadas (`v1.0.1`) e prontas para publicação.

---

## Último Agente / Modelo

- **Agente:** Antigravity
- **Data / Hora:** 2026-11-27 18:00 (-03:00)

---

## Status do `./scripts/verify.sh`

- **Status:** `PASSOU (100% VERDE)`
- **Última execução:** `./scripts/verify.sh` validado na versão `1.0.1`, incluindo testes de conformidade Biome nos perfis `cli-tool` e `worker-pipeline` gerados pelo `scripts/init.ts`.

---

## Últimas Alterações Realizadas

- Corrigido `scripts/init.ts` para gerar `tsconfig.json` e ordenação de imports compatíveis com `biome check .` em todos os perfis especializados e `--with-ai`.
- Adicionados `secureHeaders()`, `cors()`, `bodyLimit()` (1 MB) e `onError()` em `apps/api/src/app.ts` + validação de força/placeholder de `AUTH_SECRET` em produção em `tenant-context.ts`.
- Adicionado `.github/workflows/ci.yml` e checagem de `git`/`curl` em `scripts/setup-env.sh`.
- Alinhados `AGENTS.md`, `README.md`, `create-module/SKILL.md`, `db-migration/SKILL.md` e `deploy-swarm/SKILL.md` com a estrutura real do starter.
- Ampliada cobertura de testes (`scripts/init.test.ts`, `example.test.ts` com `DrizzleExampleRepository`, `packages/ai/src/index.test.ts`) e atualizados `CHANGELOG.md` + `package.json` (`1.0.1`).

---

## Próximos Passos Recomendados

1. Para novos produtos, clonar `outcode-tecnologia/outcode-universal-starter` (`git clone --depth=1`, preferencialmente em `~/workspace/` no WSL2), rodar `./scripts/setup-env.sh`, usar `.agents/skills/project-discovery/SKILL.md` e executar `bun run init`.
2. Acompanhar o primeiro workflow de CI em `.github/workflows/ci.yml` após o push de `v1.0.1`.
