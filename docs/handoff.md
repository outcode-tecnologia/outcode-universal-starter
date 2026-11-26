# Handoff Protocol — Memória Viva do Projeto

> **Regra obrigatória (`AGENTS.md`):** Leia este arquivo integralmente ao iniciar qualquer sessão. Ao encerrar, execute `./scripts/verify.sh` após sua última alteração e atualize este documento antes de passar o bastão.

---

## Fase Atual

- **Projeto:** `outcode-universal-starter` (Template Base — **Autossuficiente, Blindado & Evoluído**)
- **Perfil ativo:** `template-full` (workspaces `apps/api`, `apps/web`, `apps/mobile`, `packages/shared`, `packages/ai`)
- **Objetivo corrente:** Template com triagem adaptativa (`project-discovery`), guardrails determinísticos de runtime em `packages/ai`, trava de segurança Brownfield/Legacy em `AGENTS.md`, Biome lint real e Drizzle ORM validado e publicado em `outcode-tecnologia/outcode-universal-starter`.

---

## Último Agente / Modelo

- **Agente:** Antigravity
- **Data / Hora:** 2026-11-26 01:48 (-03:00)

---

## Status do `./scripts/verify.sh`

- **Status:** `PASSOU (100% VERDE)`
- **Última execução:** `./scripts/verify.sh` validado após implementação TDD de `packages/ai`, criação da skill `project-discovery` e atualização de `AGENTS.md` e `README.md`.

---

## Últimas Alterações Realizadas

- Criada a skill `.agents/skills/project-discovery/SKILL.md` com classificação de Modo (`GREENFIELD`, `BROWNFIELD`/`LEGACY-TO-NEW`, `AUDIT`), Complexidade Adaptativa (`Nível 1` a `Nível 4`), trava de inspeção estática em legado e saída enxuta para `bun run init` + SDD.
- Evoluído `packages/ai` (`src/index.ts` + `src/index.test.ts` em TDD): adicionados `timeoutMs`, `maxRetries`, `defaultMaxTokens`, telemetria `onUsage`, `completeStructured()` com validação Zod (`AIOutputValidationError`) e `runWithGuardrails()` anti-loop/orçamento/timeout (`AIGuardrailError`), mantendo `complete()` retrocompatível.
- Atualizados `AGENTS.md` (controles em runtime para IA, trava de segurança para Brownfield/Legacy/ZIP e regra de proporcionalidade) e `README.md` (integração do `project-discovery` no Passo 3 e árvore de skills).

---

## Próximos Passos Recomendados

1. Clonar `outcode-tecnologia/outcode-universal-starter` com `git clone --depth=1` ao iniciar um novo produto.
2. Executar `./scripts/setup-env.sh` (se necessário), usar `.agents/skills/project-discovery/SKILL.md` para definir perfil/nível e rodar `bun run init --name <projeto> --profile <perfil> [--with-ai]`.
3. Criar o primeiro domínio real e remover `_example`, ativar `/sdd:iniciar` e iniciar features via `/sdd:especificar`.
