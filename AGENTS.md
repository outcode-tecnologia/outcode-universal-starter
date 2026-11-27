# AGENTS.md — Constituição de Engenharia da OutCode

Este arquivo é a **constituição técnica obrigatória** para qualquer pessoa desenvolvedora ou agente de IA (Antigravity CLI, Claude Code, Codex CLI, LiteLLM/OpenRouter) operando neste repositório. Nenhuma regra abaixo pode ser contornada salvo decisão arquitetural explícita registrada em `docs/handoff.md` ou nos artefatos oficiais do SDD (`sdd/adr/`).

---

## 0. Pré-requisito de Ambiente (Auto-Setup)

Antes de executar **qualquer** tarefa neste repositório, o agente de IA deve verificar se `bun` e `sdd-iniciar` estão disponíveis no `PATH`:

```bash
command -v bun >/dev/null 2>&1 && command -v sdd-iniciar >/dev/null 2>&1
```

- **Regra obrigatória:** Caso **qualquer um** dos dois comandos esteja ausente, **peça confirmação explícita ao usuário antes de executar** `./scripts/setup-env.sh` na raiz do repositório.
- O script `./scripts/setup-env.sh` é idempotente: valida SO (Linux/macOS/WSL), instala o `bun` se necessário, clona/atualiza `~/tools/sdd-plugin` (v1.x), configura o `PATH` em `~/.bashrc` e `~/.zshrc` sem duplicar linhas e gerencia as skills globais em `~/.agents/skills/` (somente se ausente ou via `--sync-skills`).

---

## 1. Runtime Único & Gerenciamento de Pacotes (Bun Obrigatório)

- **Runtime exclusivo:** Utilize apenas **Bun** (`bun`, `bunx`, `bun install`, `bun run`, `bun test`).
- **Proibição estrita:** É **terminantemente proibido** usar `npm`, `npx`, `yarn`, `pnpm` ou `node` diretamente para instalar pacotes, rodar scripts ou executar testes.
- **Lockfile único:** Mantenha exclusivamente `bun.lock` (ou `bun.lockb`). Nunca gere `package-lock.json`, `yarn.lock` ou `pnpm-lock.yaml`.
- **Execução de scripts:** Use `bun run <script>` na raiz ou `bun --filter <workspace> <script>`.

---

## 2. Arquitetura de Monorepo (Bun Workspaces)

O repositório adota **Bun Workspaces** configurados em `package.json` (`"workspaces": ["apps/*", "packages/*"]`):

- `apps/*`: Aplicações executáveis e pontos de entrada habilitados pelo perfil selecionado no `init`.
- `packages/*`: Bibliotecas internas compartilhadas:
  - `packages/shared`: Contratos Zod em `packages/shared/src/schemas/`, tipos inferidos, enums e erros de domínio (Single Source of Truth).
  - `packages/ai`: Cliente abstrato de IA compatível com OpenAI SDK (roteamento via LiteLLM / OpenRouter).
  - _Pacotes opcionais criados sob demanda (quando o projeto evoluir para múltiplos apps compartilhando UI/DB/Config):_ `packages/db`, `packages/ui`, `packages/config`. No starter inicial, a camada Drizzle ORM + PostgreSQL reside em `apps/api/src/shared/db/`.

**Regras de dependência:**

- `apps/*` podem importar de `packages/*`, mas **nunca** código de runtime diretamente de outro `apps/*` (única exceção permitida: `import type { AppType } from '@outcode/api'` para clientes Hono RPC tipados).
- `packages/shared` deve permanecer puro e agnóstico de runtime, sem depender de `packages/db`, `packages/ai` ou `packages/ui`.

---

## 3. Repository Pattern Estrito (`*.routes.ts -> *.service.ts -> *.repository.ts`)

Todo módulo de backend em `apps/api` (e qualquer serviço com persistência) deve seguir a separação rígida em três camadas:

```text
HTTP Request -> *.routes.ts (validação + auth/tenant) -> *.service.ts (regras de negócio) -> *.repository.ts (persistência)
```

1. **`*.routes.ts` (Transporte / HTTP):**
   - Valida `params`, `query` e `body` usando exclusivamente schemas de `packages/shared/src/schemas/`.
   - Extrai o contexto autenticado (`tenantId`, `userId`, permissões), invoca o `service` e serializa a resposta HTTP.
   - **Proibido:** Conter lógica de negócio, queries SQL/ORM ou importar `packages/db` ou `src/shared/db`.
2. **`*.service.ts` (Domínio / Caso de Uso):**
   - Concentra regras de negócio, invariantes de domínio, orquestração entre repositórios, chamadas a `packages/ai` e publicação de jobs/eventos.
   - **Proibido:** Escrever queries de banco diretamente, importar `packages/db`/`src/shared/db` ou manipular objetos HTTP (`Request`, `Response`, `Context`).
3. **`*.repository.ts` (Persistência):**
   - **Única camada autorizada** a importar a camada de banco (`packages/db` / `apps/api/src/shared/db`) e executar queries, transações ou mutações no banco de dados.
   - **Proibido:** Conter regras de negócio ou lógica de transporte HTTP.

### Referência Canônica

- **`apps/api/src/modules/_example/`** é o modelo oficial de estrutura, nomenclatura (`example.routes.ts`, `example.service.ts`, `example.repository.ts`, `example.test.ts`), injeção de dependências, isolamento por `tenant_id` e testes.
- Antes de criar qualquer novo módulo em `apps/api/src/modules/<nome>/`, **leia e espelhe** `apps/api/src/modules/_example/`.
- Após criar o primeiro domínio real em um novo projeto inicializado, remova `_example/` para não poluir a base de produção.

---

## 4. Contratos First com Zod em `packages/shared/src/schemas/`

- **Precedência obrigatória:** Crie ou atualize primeiro os schemas Zod em `packages/shared/src/schemas/` **antes** de implementar rotas, services, repositories, telas, formulários, comandos CLI, tools MCP ou payloads de worker.
- Todos os tipos TypeScript de entrada/saída (`CreateXInput`, `UpdateXInput`, `XResponse`, filtros e paginação) devem ser inferidos via `z.infer<typeof ...>` a partir de `packages/shared/src/schemas/`.
- **Proibido:** Duplicar interfaces/types manuais no backend ou frontend que espelhem contratos já definidos em Zod.

---

## 5. Isolamento Multi-Tenant Obrigatório (`tenant_id` Indexado)

- Toda tabela e entidade pertencente a um tenant **deve** possuir coluna `tenant_id` explicitamente **indexada** no schema Drizzle (incluindo índices compostos quando aplicável, como `(tenant_id, id)` ou `(tenant_id, created_at)`).
- **Toda** operação em `*.repository.ts` (leitura, listagem, contagem, atualização e remoção) deve exigir `tenantId` como parâmetro obrigatório e aplicá-lo explicitamente na cláusula `WHERE` de toda query.
- **Nunca** aceite `tenant_id` enviado livremente no body ou query string do cliente para definir escopo: o `tenantId` autoritativo vem exclusivamente do contexto autenticado (sessão/JWT/API key) resolvido na camada de rota/middleware.
- **Nunca** crie métodos de repositório sem filtro de `tenant_id` para entidades multi-tenant.
- Todo módulo deve possuir testes automatizados comprovando que o `tenant_id` **A** não consegue ler, atualizar ou excluir registros do `tenant_id` **B**.

---

## 6. Cliente Abstrato de IA (`packages/ai`)

- Toda chamada a LLMs, embeddings, tool calling ou agentes em runtime da aplicação deve passar **exclusivamente** por `packages/ai`.
- `packages/ai` fornece uma interface abstrata padronizada sobre o protocolo compatível com **OpenAI SDK**, permitindo roteamento transparente entre **LiteLLM**, **OpenRouter** ou provedores compatíveis apenas via variáveis de ambiente (`AI_BASE_URL`, `AI_API_KEY`, `AI_DEFAULT_MODEL`).
- **Proibido:** Instanciar SDKs proprietários diretamente em `apps/*` ou fora de `packages/ai`.
- **Controles em runtime (não só em prompt):** saídas estruturadas devem ser validadas via `completeStructured()` com schemas Zod; workflows agentic devem impor `timeoutMs`, `maxRetries`, `maxTokens`, telemetria `onUsage` e limites anti-loop (`runWithGuardrails`).

---

## 7. TDD Obrigatório com `bun test`

Todo desenvolvimento deve seguir estritamente o ciclo **Red -> Green -> Refactor** com **`bun test`**:

1. **Red:** Escreva primeiro o teste (`*.test.ts`) especificando contratos Zod, regras de negócio, casos de erro e isolamento por `tenant_id`, e execute `bun test` para confirmar a falha.
2. **Green:** Implemente o código mínimo necessário para todos os testes passarem.
3. **Refactor:** Refatore mantendo baixo acoplamento, funções coesas e zero duplicação, mantendo a suíte 100% verde.

- Nenhuma feature, endpoint ou correção é considerada concluída sem testes automatizados executados via `bun test`.
- Evite mocks excessivos que ocultem incompatibilidades reais entre `*.routes.ts -> *.service.ts -> *.repository.ts`.

---

## 8. Progressive Disclosure Skills (`.agents/skills/`)

- Mantenha instruções especializadas por domínio/stack em `.agents/skills/<skill>/SKILL.md` para não sobrecarregar o contexto base.
- Antes de atuar em uma área coberta por uma skill relevante (ex.: triagem de novo projeto/legado em `project-discovery`, criação de módulos API em `create-module`, migrations Drizzle em `db-migration`, deploy Docker Swarm em `deploy-swarm`), leia apenas o `SKILL.md` correspondente.
- **Trava de segurança para Brownfield / Legacy / ZIP:** Ao receber código externo ou repositório legado desconhecido, **nunca** execute `bun install`, scripts ou binários antes de inspecionar estaticamente `package.json` (`scripts`, `postinstall`), hooks e configurações por comandos maliciosos, iniciando governança via `sdd-adotar`.
- **Proporcionalidade (Anti-Overengineering):** Aplique complexidade proporcional ao perfil — projetos Nível 1 (`web-static`, `cli-tool`, `mobile-standalone`) não devem receber infraestrutura pesada (Postgres/Redis/Auth complexa) sem necessidade real.

---

## 9. Governança SDD & Compatibilidade Multi-Agente

Após o bootstrap do perfil com `bun run init --name <projeto> --profile <perfil> [--with-ai]`, o projeto adota governança **Spec-Driven Development (SDD)** via `sdd-plugin`:

- **Ativação inicial:** Execute `/sdd:iniciar` para inicializar a estrutura `sdd/` (`sdd/config.yml`, `sdd/adr/`, `sdd/arquitetura/`, especificações e tracking).
- **Comando oficial de verificação:** Configure e utilize `./scripts/verify.sh` como o comando oficial de testes e validação contínua no `sdd/config.yml`.
- **Ciclo completo sob SDD:** Todo ciclo de especificação (`/sdd:especificar`), planejamento, implementação TDD com subagentes, auditoria de drift, segurança e release deve seguir estritamente os fluxos e artefatos do `sdd-plugin` dentro de `sdd/`.
- **Git Flow obrigatório:** Respeite a estrutura de branches padrão do SDD (`main`, `develop`, `feature/NNN-slug`, `release/X.Y.Z`, `hotfix/X.Y.Z`).

### Regras de Proteção para Antigravity CLI e Codex CLI

> **Atenção crítica:** Os **hooks nativos de proteção do SDD** (bloqueio automático de edição de arquivos de teste na fase _Green_ e guarda-commits) executam **apenas no Claude Code**.

Portanto, ao operar com **Antigravity CLI**, **Codex CLI** ou qualquer outro agente sem hooks nativos:

1. **Proibição absoluta na fase Green:** É **estritamente proibido** alterar arquivos `*.test.ts` durante a fase _Green_ (implementação) para fazer testes passarem — qualquer ajuste de teste exige justificativa explícita na fase _Red_ ou _Refactor_.
2. **Guarda pré-commit obrigatória:** Execute manualmente **`sdd-verificar`** (além de `./scripts/verify.sh`) **antes de qualquer commit**.

---

## 10. Protocolo de Handoff, Documentação & Versionamento Obrigatório

Para garantir rastreabilidade completa e continuidade entre sessões e entre agentes diferentes:

### Ao iniciar qualquer sessão

1. Leia `AGENTS.md` (este arquivo).
2. Leia `docs/handoff.md` e `CHANGELOG.md` para absorver estado atual, versão vigente, decisões arquiteturais e pendências.
3. Leia `apps/api/src/modules/_example/` antes de criar ou alterar módulos de backend.

### Ao encerrar qualquer sessão (Obrigatório)

1. **Documentação:** Atualize `README.md` (se fluxo/comandos/perfis mudarem), `.agents/skills/` (se padrões mudarem) e `docs/handoff.md` com:
   - Arquivos/módulos criados ou alterados na sessão;
   - Resultado exato da última execução de `./scripts/verify.sh`;
   - Próximos passos prioritários, decisões tomadas e eventuais riscos/pendências.
2. **Versionamento SemVer + `CHANGELOG.md`:** Registre **sempre** todas as alterações entregues em `CHANGELOG.md` (seguindo Keep a Changelog) e atualize a versão em `package.json` (`PATCH` para correções, `MINOR` para novas funcionalidades retrocompatíveis, `MAJOR` para breaking changes).
3. **Verificação obrigatória:** Execute a suíte completa na raiz do repositório após a última alteração:

   ```bash
   ./scripts/verify.sh
   ```

   (Executa `bun run typecheck`, `bun run lint` com Biome e `bun test` em todos os workspaces ativos.)
4. **Commit & Tag:** Crie commits claros (Conventional Commits), gere a tag SemVer correspondente (`git tag -a vX.Y.Z -m "..."`) ao fechar entregas/versões e publique branch + tags no GitHub (`git push origin main --tags`).
5. **Nunca** finalize uma sessão sem executar `./scripts/verify.sh` após a última edição, atualizar `CHANGELOG.md` + `docs/handoff.md` e sincronizar o GitHub.
