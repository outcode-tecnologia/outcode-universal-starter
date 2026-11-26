# OutCode Universal Starter

Template oficial de monorepo da **OutCode** construído com **Bun + Bun Workspaces** para inicializar qualquer produto digital com rigor de engenharia desde o primeiro commit — combinando arquitetura padronizada, contratos Schema-First em Zod, isolamento multi-tenant, TDD nativo e orquestração fluida entre múltiplos agentes de IA.

> **Leitura obrigatória:** Toda regra técnica inegociável deste repositório está documentada em [AGENTS.md](./AGENTS.md).

---

## 1. Visão Geral da Arquitetura

O starter é sustentado por quatro pilares complementares:

1. **Golden Path Monorepo (`apps/*` + `packages/*`)**
   - Um único repositório unificado gerenciado com **Bun Workspaces**.
   - Contratos compartilhados em `packages/shared/src/schemas/` (Zod), persistência isolada em `packages/db`, abstração de modelos em `packages/ai` (compatível com OpenAI SDK para LiteLLM/OpenRouter), componentes em `packages/ui` e configurações em `packages/config`.
   - O script `bun run init` poda os workspaces desnecessários para o perfil escolhido, deixando apenas o caminho mínimo e limpo para o projeto.

2. **`AGENTS.md` Standard**
   - Constituição única de engenharia na raiz do projeto, lida automaticamente por qualquer agente ou pessoa desenvolvedora.
   - Impõe: **Bun exclusivo** (proibido `npm`/`yarn`/`pnpm`), **Repository Pattern estrito** (`*.routes.ts -> *.service.ts -> *.repository.ts`), **Zod first**, **`tenant_id` indexado e obrigatório** em toda tabela/query, **TDD com `bun test`** e referência canônica em `apps/api/src/modules/_example/`.

3. **Progressive Disclosure Skills (`.agents/skills/`)**
   - Em vez de inflar o prompt inicial com regras de 15 stacks diferentes, o conhecimento específico de cada domínio (API, UI, MCP, WhatsApp, Game 2D, IoT, etc.) fica encapsulado em `.agents/skills/<skill>/SKILL.md`.
   - Os agentes carregam cada skill sob demanda apenas quando a tarefa entra naquele domínio, preservando janela de contexto e precisão.

4. **Handoff Protocol & Governança SDD (`docs/handoff.md` + `sdd/` + `./scripts/verify.sh`)**
   - `docs/handoff.md` atua como ponte inicial de memória viva até a ativação do `sdd-plugin` (`/sdd:iniciar`), que passa a gerenciar ADRs, arquitetura e especificações em `sdd/`.
   - Toda sessão termina somente após `./scripts/verify.sh` passar 100% e o estado/handoff estar atualizado, permitindo trocar de agente (Antigravity -> Claude Code -> Codex/LiteLLM) sem perda de contexto ou regressões.

---

## 2. Árvore Completa de Diretórios do Template

Antes de executar `bun run init`, o repositório contém todos os módulos base suportados pelos 15 perfis:

```text
outcode-universal-starter/
├── AGENTS.md                           # Constituição de engenharia da OutCode (leitura obrigatória)
├── CHANGELOG.md                        # Histórico de versões SemVer (Keep a Changelog)
├── README.md                           # Guia completo de uso, arquitetura, perfis e prompts
├── biome.json                          # Configuração do linter e formatter Biome
├── package.json                        # Raiz do monorepo (Bun Workspaces: apps/*, packages/*)
├── tsconfig.base.json                  # Configuração TypeScript base compartilhada pelo monorepo
├── bunfig.toml                         # Configuração do runtime e test runner do Bun
├── .env.example                        # Variáveis de ambiente modelo (DB, Auth, LiteLLM/OpenRouter)
├── .agents/                            # Recursos exclusivos para agentes de IA
│   └── skills/                         # Progressive Disclosure Skills (project-discovery, create-module, db-migration, deploy-swarm)
├── docs/                               # Ponte inicial de documentação operacional
│   └── handoff.md                      # Memória viva inicial até a ativação do SDD (/sdd:iniciar)
├── scripts/                            # Automação de máquina, bootstrap e validação contínua
│   ├── setup-env.sh                    # Bootstrap idempotente da máquina (Bun + sdd-plugin + skills)
│   ├── init.ts                         # CLI de inicialização (--name, --profile, [--with-ai])
│   └── verify.sh                       # Gate obrigatório (typecheck, lint e bun test)
├── apps/                               # Aplicações executáveis (podadas conforme o --profile)
│   ├── api/                            # Backend HTTP em Bun com Repository Pattern
│   │   ├── package.json
│   │   └── src/
│   │       ├── index.ts                # Entrypoint do servidor HTTP
│   │       └── modules/
│   │           └── _example/           # Referência canônica oficial de módulo de backend
│   │               ├── _example.routes.ts      # Validação Zod + extração de tenantId/auth + HTTP
│   │               ├── _example.service.ts     # Regras de negócio puras (sem HTTP nem SQL)
│   │               ├── _example.repository.ts  # Acesso exclusivo a packages/db com filtro tenant_id
│   │               └── _example.test.ts        # Suíte TDD (contrato, domínio e isolamento multi-tenant)
│   ├── web/                            # Aplicação Web (SaaS dinâmico ou site estático)
│   ├── mobile/                         # Aplicativo Mobile (Expo / React Native)
│   ├── cli/                            # Ferramenta de linha de comando em Bun
│   ├── worker/                         # Workers, filas e pipelines assíncronos em background
│   ├── extension/                      # Extensão de navegador (Manifest V3)
│   ├── desktop/                        # Aplicação Desktop multiplataforma
│   ├── mcp/                            # Servidor MCP (Model Context Protocol) para ferramentas/agentes
│   ├── whatsapp/                       # Bot e automação de mensageria WhatsApp (webhooks/sessão/fluxos)
│   ├── game/                           # Jogo 2D (loop, sprites, física e cena em Canvas/WebGL)
│   ├── plugin/                         # Plugin/extensão modular para CMS (hooks, blocos e admin UI)
│   └── firmware/                       # Firmware embarcado IoT e bridge de telemetria/comandos
└── packages/                           # Bibliotecas internas compartilhadas
    ├── shared/                         # Single Source of Truth agnóstico de runtime
    │   ├── package.json
    │   └── src/
    │       └── schemas/                # Contratos Zod obrigatórios antes de criar rotas, UIs ou workers
    ├── db/                             # Cliente de banco, schema (com tenant_id indexado) e migrations
    ├── ai/                             # Cliente abstrato de IA (OpenAI SDK -> LiteLLM / OpenRouter)
    ├── ui/                             # Design system e componentes de interface reutilizáveis
    └── config/                         # Presets compartilhados de TypeScript, linter e formatter
```

---

## 3. Passo a Passo de Uso

### Passo 1 — Clonar sem histórico Git

Use `--depth=1` para baixar apenas o estado atual do starter e iniciar um repositório Git limpo para o seu produto:

```bash
git clone --depth=1 <URL_DO_REPOSITORIO_STARTER> meu-projeto
cd meu-projeto
rm -rf .git
git init
git add .
git commit -m "chore: bootstrap outcode-universal-starter"
```

### Passo 2 — Configurar o ambiente (`scripts/setup-env.sh`)

Este template é **100% autossuficiente** para Linux, macOS e WSL Ubuntu. Qualquer pessoa desenvolvedora pode clonar o repositório e executar o script de bootstrap (ou confirmar quando seu agente de IA solicitar autorização para executá-lo):

```bash
./scripts/setup-env.sh
```

O script `scripts/setup-env.sh` é idempotente e:

- Valida o sistema operacional (Linux/macOS/WSL), abortando com instrução clara caso seja executado em Windows PowerShell/CMD puro;
- Instala o **Bun** caso ainda não esteja presente e adiciona `~/.bun/bin` ao `PATH` no `~/.bashrc` e `~/.zshrc` (sem duplicar linhas);
- Clona ou atualiza o `sdd-plugin` (fixando compatibilidade **v1.x**) em `~/tools/sdd-plugin` e adiciona `~/tools/sdd-plugin/bin` ao `PATH`;
- Copia `skills/` para `~/.agents/skills/` **apenas se o diretório de destino ainda não existir** (ou quando passada a flag `--sync-skills`, evitando duplicação com o plugin nativo do Claude Code);
- Valida as versões e caminhos de `bun` e `sdd-iniciar`.

> Caso esteja no mesmo terminal aberto antes do setup, recarregue o shell (`source ~/.bashrc` ou `source ~/.zshrc`).

### Passo 3 — Triagem e inicialização do perfil (`project-discovery` -> `bun run init`)

Se ainda houver dúvida sobre qual perfil escolher ou sobre o nível de complexidade adequado (Essencial, Profissional, Avançado ou Agentic), peça à IA para seguir a skill `.agents/skills/project-discovery/SKILL.md` antes de inicializar. Em seguida, execute o bootstrap informando o nome do projeto, o perfil escolhido e, opcionalmente, `--with-ai`:

```bash
bun run init --name <projeto> --profile <perfil> [--with-ai] [--dry-run] [--force]
```

Exemplo:

```bash
bun run init --name acme-crm --profile web-saas --with-ai --dry-run
bun run init --name acme-crm --profile web-saas --with-ai
```

O comando `init`:

- Suporta `--dry-run` para pré-visualizar o que será mantido, criado ou removido antes de alterar arquivos, e bloqueia reinicialização acidental em projetos já configurados (exigindo `--force`);
- Atualiza o nome do projeto em `package.json`, renomeia os namespaces `@outcode/*` para `@<projeto>/*` e preserva histórico prévio em `docs/handoff.md`;
- Mantém apenas os diretórios de `apps/*` e `packages/*` exigidos pelo perfil escolhido;
- Gera automaticamente um `src/index.ts` e um `src/index.test.ts` válido (`bun:test`) nos perfis especializados para que `./scripts/verify.sh` funcione de imediato;
- Remove apps/packages não utilizados (preservando `packages/ai` sempre que `--with-ai` for informado).

### Passo 4 — Criar o primeiro domínio real e remover `_example`

Antes de iniciar o fluxo SDD com código de produção:

```bash
cp .env.example .env
bun install
```

1. Crie o primeiro módulo de domínio real copiando `apps/api/src/modules/_example/` (seguindo `.agents/skills/create-module/SKILL.md` e os contratos Zod em `packages/shared/src/schemas/`).
2. **Remova `apps/api/src/modules/_example/`** (e sua montagem em `apps/api/src/app.ts`) após validar o primeiro domínio real, evitando contaminar a constituição e os testes do produto final.
3. Valide tudo com `./scripts/verify.sh`.

### Passo 5 — Ativar o SDD (`/sdd:iniciar`) e iniciar features (`/sdd:especificar`)

Com a base limpa e `./scripts/verify.sh` verde:

1. Execute **`/sdd:iniciar`** para gerar a estrutura `sdd/` (`sdd/config.yml` usando `./scripts/verify.sh` como comando oficial de testes, `sdd/adr/` e `sdd/arquitetura/`) e configurar o Git Flow (`main`, `develop`, `feature/NNN-slug`, `release/X.Y.Z`, `hotfix/X.Y.Z`).
2. Inicie o ciclo de novas funcionalidades via **`/sdd:especificar`**.
3. Lembrete para agentes sem hooks nativos (**Antigravity CLI** / **Codex CLI**): nunca edite arquivos `*.test.ts` durante a fase _Green_ e execute **`sdd-verificar`** antes de qualquer commit.

---

## 4. Fluxo Recomendado Multi-Agentes por Fase

O starter foi projetado para extrair o máximo de cada ferramenta de IA sem degradação de contexto:

```text
  Fase 1: Bootstrap & Specs         Fase 2: Core & TDD              Fase 3: Escala & Cobertura
┌───────────────────────────┐   ┌───────────────────────────┐   ┌──────────────────────────────┐
│      Antigravity CLI      │   │        Claude Code        │   │ Codex CLI / LiteLLM-OpenRouter│
│ Arquitetura, Zod Schemas  │──►│ Regras Críticas, Tenant   │──►│ Escala de CRUDs, Edge Cases  │
│ e Plano em handoff.md     │   │ Isolation & Red->Green    │   │ e Expansão de Testes         │
└───────────────────────────┘   └───────────────────────────┘   └──────────────────────────────┘
```

### Fase 1 — **Antigravity CLI** (Bootstrap, Arquitetura e Contratos)

- **Quando usar:** Início do projeto ou abertura de novas épicas complexas.
- **O que faz:** Lê `AGENTS.md` e `docs/handoff.md`, define a arquitetura dos módulos, cria ou atualiza os schemas Zod em `packages/shared/src/schemas/`, desenha tabelas/índices de `tenant_id` em `packages/db` e registra o plano de execução em `docs/handoff.md`.

### Fase 2 — **Claude Code** (Regras Críticas, Domínio e TDD)

- **Quando usar:** Implementação do núcleo de negócio, autenticação/autorização multi-tenant, integrações sensíveis e fluxo estrito de TDD.
- **O que faz:** Espelha `apps/api/src/modules/_example/` (`*.routes.ts -> *.service.ts -> *.repository.ts`), implementa regras críticas seguindo **Red -> Green -> Refactor** com `bun test`, garante isolamento de `tenant_id` em cada query e valida a integração com `./scripts/verify.sh`.

### Fase 3 — **Codex CLI ou LiteLLM / OpenRouter** (Escala de CRUDs, Automação e Testes)

- **Quando usar:** Replicação padronizada de módulos CRUD já especificados, aumento de cobertura de testes (casos de borda, paginação, filtros, isolamento entre tenants) e tarefas paralelas bem delimitadas.
- **O que faz:** Usa o módulo canônico e os schemas Zod já prontos para gerar módulos e testes em escala, roda `./scripts/verify.sh` ao final e registra o resultado em `docs/handoff.md` para fechamento ou próxima iteração.

---

## 5. Tabela Completa dos 15 Perfis de Projetos

### Observação sobre a flag `--with-ai`

- Alguns perfis (**`full-product`**, **`worker-pipeline`**, **`mcp-server`** e **`whatsapp-bot`**) já mantêm **`packages/ai`** ativo por padrão (ou se beneficiam diretamente dele), pois são frequentemente orientados a pipelines ou agentes de IA.
- Nos demais **11 perfis** (`api-only`, `web-saas`, `web-static`, `mobile-app`, `mobile-standalone`, `cli-tool`, `browser-extension`, `desktop-app`, `game-2d`, `cms-plugin`, `iot-firmware`), `packages/ai` é removido por padrão para manter o projeto enxuto.
- **Como combinar `--with-ai`:** Basta adicionar `--with-ai` ao comando de inicialização (ex.: `bun run init --name meu-saas --profile web-saas --with-ai`) para **preservar `packages/ai`** em qualquer um dos 15 perfis — garantindo acesso imediato à camada abstrata compatível com OpenAI SDK para **LiteLLM / OpenRouter** sem violar o `AGENTS.md`.

### Perfis disponíveis (`bun run init --name <projeto> --profile <perfil>`)

| Cenário / Perfil                                                                                  | O que fica ativo                                                                                                                                                                | O que é removido                                                                                                                                                                                                                  | Prompt de Ignição (copiar e colar na IA)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| :------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`api-only`**<br>Backend multi-tenant, APIs REST/RPC e integrações server-side                   | `apps/api`, `packages/shared`, `packages/db`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/` _(+ `packages/ai` com `--with-ai`)_                                     | `apps/web`, `apps/mobile`, `apps/cli`, `apps/worker`, `apps/extension`, `apps/desktop`, `apps/mcp`, `apps/whatsapp`, `apps/game`, `apps/plugin`, `apps/firmware`, `packages/ui`, `packages/ai` _(sem `--with-ai`)_                | `Leia AGENTS.md e docs/handoff.md. Estamos iniciando um backend no perfil api-only com Bun Workspaces. Antes de criar qualquer rota, defina os contratos Zod em packages/shared/src/schemas/. Espelhe apps/api/src/modules/_example/ seguindo estritamente *.routes.ts -> *.service.ts -> *.repository.ts, com tenant_id indexado em toda tabela e obrigatório em toda query. Desenvolva em TDD com bun test e, ao concluir, rode ./scripts/verify.sh e atualize docs/handoff.md.`                                                                     |
| **`web-saas`**<br>Produto SaaS completo com painel web e API multi-tenant                         | `apps/api`, `apps/web`, `packages/shared`, `packages/db`, `packages/ui`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/` _(+ `packages/ai` com `--with-ai`)_          | `apps/mobile`, `apps/cli`, `apps/worker`, `apps/extension`, `apps/desktop`, `apps/mcp`, `apps/whatsapp`, `apps/game`, `apps/plugin`, `apps/firmware`, `packages/ai` _(sem `--with-ai`)_                                           | `Leia AGENTS.md e docs/handoff.md. Estamos iniciando um SaaS no perfil web-saas (apps/api + apps/web). Crie primeiro os schemas Zod em packages/shared/src/schemas/. No backend, espelhe apps/api/src/modules/_example/ (*.routes.ts -> *.service.ts -> *.repository.ts) com isolamento estrito por tenant_id indexado; no frontend, reutilize packages/ui em apps/web. Siga TDD com bun test e finalize rodando ./scripts/verify.sh e atualizando docs/handoff.md.`                                                                                   |
| **`web-static`**<br>Landing pages, sites institucionais, docs ou portais estáticos                | `apps/web`, `packages/shared`, `packages/ui`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/` _(+ `packages/ai` com `--with-ai`)_                                     | `apps/api`, `apps/mobile`, `apps/cli`, `apps/worker`, `apps/extension`, `apps/desktop`, `apps/mcp`, `apps/whatsapp`, `apps/game`, `apps/plugin`, `apps/firmware`, `packages/db`, `packages/ai` _(sem `--with-ai`)_                | `Leia AGENTS.md e docs/handoff.md. Estamos iniciando um projeto no perfil web-static (somente apps/web + packages/shared + packages/ui, sem backend ou banco). Modele primeiro os schemas Zod de conteúdo, configuração e formulários em packages/shared/src/schemas/, construa páginas e componentes em apps/web usando packages/ui e valide lógicas críticas em TDD com bun test. Ao final, rode ./scripts/verify.sh e atualize docs/handoff.md.`                                                                                                    |
| **`mobile-app`**<br>App mobile conectado a backend próprio e banco multi-tenant                   | `apps/api`, `apps/mobile`, `packages/shared`, `packages/db`, `packages/ui`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/` _(+ `packages/ai` com `--with-ai`)_       | `apps/web`, `apps/cli`, `apps/worker`, `apps/extension`, `apps/desktop`, `apps/mcp`, `apps/whatsapp`, `apps/game`, `apps/plugin`, `apps/firmware`, `packages/ai` _(sem `--with-ai`)_                                              | `Leia AGENTS.md e docs/handoff.md. Estamos iniciando um aplicativo conectado no perfil mobile-app (apps/mobile + apps/api). Defina primeiro os contratos de API em packages/shared/src/schemas/, implemente o backend em apps/api espelhando apps/api/src/modules/_example/ (*.routes.ts -> *.service.ts -> *.repository.ts) com tenant_id indexado em toda tabela/query, consuma os mesmos tipos no apps/mobile e siga TDD com bun test. Ao final, execute ./scripts/verify.sh e atualize docs/handoff.md.`                                           |
| **`mobile-standalone`**<br>App mobile offline-first / local-first sem servidor próprio            | `apps/mobile`, `packages/shared`, `packages/ui`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/` _(+ `packages/ai` com `--with-ai`)_                                  | `apps/api`, `apps/web`, `apps/cli`, `apps/worker`, `apps/extension`, `apps/desktop`, `apps/mcp`, `apps/whatsapp`, `apps/game`, `apps/plugin`, `apps/firmware`, `packages/db`, `packages/ai` _(sem `--with-ai`)_                   | `Leia AGENTS.md e docs/handoff.md. Estamos iniciando um app mobile offline-first no perfil mobile-standalone (apps/mobile + packages/shared + packages/ui, sem apps/api). Crie primeiro os schemas Zod de estado local e persistência no dispositivo em packages/shared/src/schemas/, mantenha regras de domínio desacopladas das telas em apps/mobile e trabalhe em TDD com bun test. Ao terminar, execute ./scripts/verify.sh e atualize docs/handoff.md.`                                                                                           |
| **`full-product`**<br>Ecossistema completo: API, Web, Mobile, Worker assíncrono e IA nativa       | `apps/api`, `apps/web`, `apps/mobile`, `apps/worker`, `packages/shared`, `packages/db`, `packages/ui`, `packages/ai`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/` | `apps/cli`, `apps/extension`, `apps/desktop`, `apps/mcp`, `apps/whatsapp`, `apps/game`, `apps/plugin`, `apps/firmware`                                                                                                            | `Leia AGENTS.md e docs/handoff.md. Estamos iniciando um ecossistema completo no perfil full-product (apps/api, apps/web, apps/mobile, apps/worker + packages/shared, db, ui e ai). Comece pelos schemas Zod em packages/shared/src/schemas/, siga apps/api/src/modules/_example/ (*.routes.ts -> *.service.ts -> *.repository.ts) com tenant_id indexado em toda tabela/query, concentre chamadas de LLM em packages/ai (OpenAI SDK -> LiteLLM/OpenRouter) e aplique TDD com bun test. Ao final, rode ./scripts/verify.sh e atualize docs/handoff.md.` |
| **`cli-tool`**<br>Ferramenta de linha de comando, automação dev ou utilitário Bun                 | `apps/cli`, `packages/shared`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/` _(+ `packages/ai` com `--with-ai`)_                                                    | `apps/api`, `apps/web`, `apps/mobile`, `apps/worker`, `apps/extension`, `apps/desktop`, `apps/mcp`, `apps/whatsapp`, `apps/game`, `apps/plugin`, `apps/firmware`, `packages/db`, `packages/ui`, `packages/ai` _(sem `--with-ai`)_ | `Leia AGENTS.md e docs/handoff.md. Estamos construindo uma ferramenta CLI em Bun no perfil cli-tool (apps/cli + packages/shared). Defina primeiro os schemas Zod de argumentos, flags, arquivos de config e saídas em packages/shared/src/schemas/, separe parsing de comando da lógica de domínio em apps/cli e implemente tudo em TDD com bun test (sem usar npm/node). Ao concluir, rode ./scripts/verify.sh e atualize docs/handoff.md.`                                                                                                           |
| **`worker-pipeline`**<br>Filas, cron jobs, ETL, webhooks pesados e pipelines com IA               | `apps/worker`, `packages/shared`, `packages/db`, `packages/ai`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/`                                                       | `apps/api`, `apps/web`, `apps/mobile`, `apps/cli`, `apps/extension`, `apps/desktop`, `apps/mcp`, `apps/whatsapp`, `apps/game`, `apps/plugin`, `apps/firmware`, `packages/ui`                                                      | `Leia AGENTS.md e docs/handoff.md. Estamos iniciando um pipeline assíncrono no perfil worker-pipeline (apps/worker + packages/shared, db e ai). Modele primeiro os schemas Zod de jobs, eventos e payloads em packages/shared/src/schemas/, isole toda query ao banco em repositories (packages/db) com filtro obrigatório por tenant_id indexado, roteie LLMs exclusivamente por packages/ai e implemente handlers em TDD com bun test. Ao final, rode ./scripts/verify.sh e atualize docs/handoff.md.`                                               |
| **`browser-extension`**<br>Extensão Chrome/Firefox/Edge (Manifest V3: popup, background, content) | `apps/extension`, `packages/shared`, `packages/ui`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/` _(+ `packages/ai` com `--with-ai`)_                               | `apps/api`, `apps/web`, `apps/mobile`, `apps/cli`, `apps/worker`, `apps/desktop`, `apps/mcp`, `apps/whatsapp`, `apps/game`, `apps/plugin`, `apps/firmware`, `packages/db`, `packages/ai` _(sem `--with-ai`)_                      | `Leia AGENTS.md e docs/handoff.md. Estamos construindo uma extensão de navegador no perfil browser-extension (apps/extension + packages/shared + packages/ui). Defina primeiro os schemas Zod das mensagens entre background, content scripts, popup e storage em packages/shared/src/schemas/, construa a UI com packages/ui e desenvolva handlers em TDD com bun test. Ao finalizar, rode ./scripts/verify.sh e atualize docs/handoff.md.`                                                                                                           |
| **`desktop-app`**<br>Aplicativo desktop local ou híbrido com persistência em disco                | `apps/desktop`, `packages/shared`, `packages/db`, `packages/ui`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/` _(+ `packages/ai` com `--with-ai`)_                  | `apps/api`, `apps/web`, `apps/mobile`, `apps/cli`, `apps/worker`, `apps/extension`, `apps/mcp`, `apps/whatsapp`, `apps/game`, `apps/plugin`, `apps/firmware`, `packages/ai` _(sem `--with-ai`)_                                   | `Leia AGENTS.md e docs/handoff.md. Estamos iniciando um app desktop no perfil desktop-app (apps/desktop + packages/shared, db e ui). Crie primeiro os contratos Zod de IPC, comandos e persistência local em packages/shared/src/schemas/, isole acessos a dados via repositories em packages/db, monte a interface com packages/ui e siga TDD com bun test. Ao encerrar, execute ./scripts/verify.sh e atualize docs/handoff.md.`                                                                                                                     |
| **`mcp-server`**<br>Servidor Model Context Protocol expondo tools, resources e prompts            | `apps/mcp`, `packages/shared`, `packages/db`, `packages/ai`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/`                                                          | `apps/api`, `apps/web`, `apps/mobile`, `apps/cli`, `apps/worker`, `apps/extension`, `apps/desktop`, `apps/whatsapp`, `apps/game`, `apps/plugin`, `apps/firmware`, `packages/ui`                                                   | `Leia AGENTS.md e docs/handoff.md. Estamos construindo um servidor Model Context Protocol no perfil mcp-server (apps/mcp + packages/shared, db e ai). Defina primeiro todos os schemas Zod de inputs/outputs das tools, resources e prompts em packages/shared/src/schemas/, separe transporte MCP -> service -> repository quando houver persistência (sempre com tenant_id indexado), encapsule chamadas a modelos em packages/ai e implemente tudo em TDD com bun test. Ao final, rode ./scripts/verify.sh e atualize docs/handoff.md.`             |
| **`whatsapp-bot`**<br>Agente conversacional e automação de atendimento no WhatsApp                | `apps/whatsapp`, `packages/shared`, `packages/db`, `packages/ai`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/`                                                     | `apps/api`, `apps/web`, `apps/mobile`, `apps/cli`, `apps/worker`, `apps/extension`, `apps/desktop`, `apps/mcp`, `apps/game`, `apps/plugin`, `apps/firmware`, `packages/ui`                                                        | `Leia AGENTS.md e docs/handoff.md. Estamos construindo um bot no perfil whatsapp-bot (apps/whatsapp + packages/shared, db e ai). Modele primeiro os schemas Zod de webhooks, mensagens, sessões e intenções em packages/shared/src/schemas/, separe handlers de entrada -> service -> repository com isolamento estrito por tenant_id indexado, roteie LLMs exclusivamente por packages/ai (LiteLLM/OpenRouter) e aplique TDD com bun test. Ao final, rode ./scripts/verify.sh e atualize docs/handoff.md.`                                            |
| **`game-2d`**<br>Jogo 2D browser/Bun (loop, entidades, colisões, áudio e HUD)                     | `apps/game`, `packages/shared`, `packages/ui`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/` _(+ `packages/ai` com `--with-ai`)_                                    | `apps/api`, `apps/web`, `apps/mobile`, `apps/cli`, `apps/worker`, `apps/extension`, `apps/desktop`, `apps/mcp`, `apps/whatsapp`, `apps/plugin`, `apps/firmware`, `packages/db`, `packages/ai` _(sem `--with-ai`)_                 | `Leia AGENTS.md e docs/handoff.md. Estamos desenvolvendo um jogo 2D no perfil game-2d (apps/game + packages/shared + packages/ui). Defina primeiro os schemas Zod de configurações de fase, entidades, save state e placar em packages/shared/src/schemas/, mantenha a simulação/física desacoplada da renderização em apps/game para ser testável em TDD com bun test e use packages/ui para HUD/menus. Ao finalizar, execute ./scripts/verify.sh e atualize docs/handoff.md.`                                                                        |
| **`cms-plugin`**<br>Plugin/módulo para CMS (hooks, blocos customizados, painel admin)             | `apps/plugin`, `packages/shared`, `packages/ui`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/` _(+ `packages/ai` com `--with-ai`)_                                  | `apps/api`, `apps/web`, `apps/mobile`, `apps/cli`, `apps/worker`, `apps/extension`, `apps/desktop`, `apps/mcp`, `apps/whatsapp`, `apps/game`, `apps/firmware`, `packages/db`, `packages/ai` _(sem `--with-ai`)_                   | `Leia AGENTS.md e docs/handoff.md. Estamos criando um plugin de CMS no perfil cms-plugin (apps/cms-plugin + packages/shared + packages/ui). Modele primeiro os schemas Zod de configuração do plugin, campos de blocos e payloads de hooks em packages/shared/src/schemas/, separe lógica pura de domínio dos adaptadores do CMS em apps/cms-plugin, reutilize packages/ui no admin e teste em TDD com bun test. Ao encerrar, rode ./scripts/verify.sh e atualize docs/handoff.md.`                                                                    |
| **`iot-firmware`**<br>Firmware embarcado IoT e bridge/telemetria com dispositivos                 | `apps/firmware`, `packages/shared`, `packages/config`, `.agents/skills/`, `docs/`, `scripts/` _(+ `packages/ai` com `--with-ai`)_                                               | `apps/api`, `apps/web`, `apps/mobile`, `apps/cli`, `apps/worker`, `apps/extension`, `apps/desktop`, `apps/mcp`, `apps/whatsapp`, `apps/game`, `apps/plugin`, `packages/db`, `packages/ui`, `packages/ai` _(sem `--with-ai`)_      | `Leia AGENTS.md e docs/handoff.md. Estamos iniciando um projeto embarcado no perfil iot-firmware (apps/iot-firmware + packages/shared). Defina primeiro os contratos Zod de telemetria, comandos, provisionamento e payloads MQTT/HTTP em packages/shared/src/schemas/, mantenha parsers/protocolos isolados e testáveis em TDD com bun test no gateway/simulador e documente decisões de hardware em docs/handoff.md após rodar ./scripts/verify.sh.`                                                                                                 |

---

## 6. Comandos Principais

| Comando                                                        | Finalidade                                                                    |
| :------------------------------------------------------------- | :---------------------------------------------------------------------------- |
| `bun run init --name <projeto> --profile <perfil> [--with-ai]` | Configura o projeto e poda os workspaces conforme o perfil selecionado.       |
| `bun install`                                                  | Instala dependências de todos os workspaces ativos usando Bun.                |
| `bun run dev`                                                  | Sobe os workspaces ativos em modo de desenvolvimento local.                   |
| `bun test`                                                     | Executa a suíte de testes unitários e de integração com Bun.                  |
| `./scripts/verify.sh`                                          | Executa a verificação obrigatória completa (typecheck, lint, build e testes). |
