---

name: project-discovery
description: Triagem enxuta de entrada de projeto (Greenfield vs Brownfield/Legacy e Complexidade Nível 1 a 4) para recomendar o perfil ideal do bun run init, trava de segurança em legado e briefing inicial para o SDD.
---

# Skill: Project Discovery & Classificação OutCode

Use esta skill **apenas** ao receber uma ideia nova, um projeto existente ou um código legado/ZIP antes de rodar `bun run init` ou `sdd-adotar`. Não gere relatórios extensos: o objetivo é decidir rápido, com segurança e sem _over-engineering_.

---

## Passo 1 — Classificar o Modo de Operação

1. **`GREENFIELD`** (projeto novo a partir do `outcode-universal-starter`) -> segue para escolha de perfil (`bun run init`).
2. **`BROWNFIELD` / `LEGACY-TO-NEW`** (repositório existente ou ZIP de sistema legado) -> **trava obrigatória de segurança:**
   - **Proibido** executar `bun install`, `npm install`, scripts ou binários antes de inspecionar estaticamente `package.json` (`scripts`, `postinstall`), `.git/hooks/` e workflows.
   - Faça engenharia reversa estática primeiro e inicie governança via `sdd-adotar` (ou reconstrução limpa em paralelo com o starter).
3. **`AUDIT`** (somente diagnóstico) -> não altere arquivos de código; entregue achados baseados apenas em código lido.

---

## Passo 2 — Classificar Complexidade (Nível 1 a 4 — Anti-Overengineering)

Escolha o **menor nível suficiente** (Nível 4 não é superior aos demais):

- **Nível 1 — Essencial** (`web-static`, `cli-tool`, `mobile-standalone`, `browser-extension`, `game-2d`, `cms-plugin`):
  - Sem backend complexo nem infraestrutura pesada; foque em contratos Zod (`packages/shared`), código limpo e `bun test` + `./scripts/verify.sh`. Não force Postgres, Redis ou Auth sem necessidade real.
- **Nível 2 — Profissional (Padrão OutCode)** (`api-only`, `web-saas`, `mobile-app`, `desktop-app`, `worker-pipeline`, `iot-firmware`):
  - Backend modular (`*.routes.ts -> *.service.ts -> *.repository.ts`), `tenant_id` indexado, Drizzle migrations, validação Zod e testes de isolamento multi-tenant.
- **Nível 3 — Avançado** (`full-product` ou domínio crítico com dados sensíveis/LGPD):
  - Acrescente `/sdd:seguranca` obrigatório, threat modeling, rate limiting, logs estruturados, observabilidade e contratos rígidos.
- **Nível 4 — Agentic / AI Platform** (`mcp-server`, `whatsapp-bot` ou qualquer perfil com `--with-ai` e workflows autônomos):
  - Exija `--with-ai` e **controles em runtime** via `packages/ai` (`completeStructured` com Zod, `timeoutMs`, `maxRetries`, `onUsage` para FinOps, `runWithGuardrails` anti-loop e aprovação humana em ações destrutivas). **Nunca confie apenas no texto do prompt para impor limites.**

---

## Passo 3 — Perguntas Bloqueantes (Máximo 3 a 5)

- **Não** faça questionário longo se o pedido já responder ao essencial.
- Pergunte **apenas** o que bloqueia a escolha do perfil, modelagem multi-tenant, autenticação/LGPD ou integrações críticas.

---

## Passo 4 — Saída Obrigatória (Direta ao Ponto)

Entregue apenas:

1. **Classificação:** `Modo` + `Nível (1–4)` + justificativa em 1 frase.
2. **Comando de Bootstrap:**
   - Greenfield: `bun run init --name <slug> --profile <perfil> [--with-ai]`
   - Brownfield/Legacy: checklist de inspeção estática + `sdd-adotar`.
3. **Briefing pronto para SDD:** resumo de 5–10 linhas com objetivo, entidades principais, regras críticas e exclusões de escopo, pronto para usar em `/sdd:clarificar` ou `/sdd:especificar`.
