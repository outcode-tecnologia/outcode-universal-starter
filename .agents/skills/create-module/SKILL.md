---

name: create-module
description: Guia passo a passo para criar um novo módulo de domínio em apps/api copiando o modelo canônico apps/api/src/modules/_example/ com Zod first, Repository Pattern multi-tenant, Hono RPC e TDD com bun test.
---

# Skill: Create Module (`apps/api/src/modules/<domínio>/`)

Use esta skill sempre que precisar criar um novo recurso ou domínio de backend em `apps/api`. Nunca comece do zero: espelhe integralmente o módulo canônico `apps/api/src/modules/_example/`.

---

## Pré-requisitos obrigatórios (AGENTS.md)

- Leia `AGENTS.md` e `apps/api/src/modules/_example/` antes de escrever a primeira linha.
- Todo código deve seguir **TDD (Red -> Green -> Refactor)** com `bun test`.
- Toda entidade de negócio pertence a um tenant e exige `tenant_id` obrigatório e indexado.

---

## Passo a passo

### 1. Contratos Zod em `packages/shared/src/schemas/` (Schema-First)

Crie `packages/shared/src/schemas/<dominio>.schema.ts` **antes** de criar rotas, services ou repositories:

- Defina os schemas Zod de entidade, criação (`create<Dominio>Schema`), atualização (`update<Dominio>Schema`), parâmetros (`<dominio>ParamsSchema`) e query/paginação (`list<Dominio>QuerySchema`).
- Exporte os tipos inferidos via `z.infer<typeof ...>`.
- **Nunca** inclua `tenant_id` como campo editável no payload de entrada do cliente (`CreateInput` / `UpdateInput`); o `tenantId` vem exclusivamente do contexto autenticado.
- Reexporte o módulo no barrel `packages/shared/src/schemas/index.ts` (e `packages/shared/src/index.ts`).

### 2. Tabela Drizzle em `apps/api/src/shared/db/schema.ts` (se houver persistência nova)

Consulte a skill `.agents/skills/db-migration/SKILL.md` para criar a tabela com:

- `id` UUID (`defaultRandom().primaryKey()`)
- `tenant_id` indexado (`index(...).on(table.tenantId)`)
- `created_at` e `updated_at`

### 3. Copiar `apps/api/src/modules/_example/`

Copie a pasta modelo e renomeie os arquivos mantendo o padrão exato:

```text
apps/api/src/modules/<dominio>/
├── <dominio>.repository.ts
├── <dominio>.service.ts
├── <dominio>.routes.ts
└── <dominio>.test.ts
```

### 4. Escrever os testes primeiro (`<dominio>.test.ts` — Fase Red)

Antes de implementar a lógica, escreva testes em `bun test` cobrindo:

- Validação de entrada com os schemas de `packages/shared/src/schemas/` (payload válido e inválido -> `400`).
- Fluxo CRUD completo via app Hono (`app.request(...)` ou cliente Hono RPC `hc`).
- Regras de domínio e casos de erro no `service` (ex.: `404` quando inexistente, conflitos de negócio).
- **Isolamento multi-tenant obrigatório:** garanta em teste que um registro criado no `tenantA` **não** aparece na listagem nem pode ser lido, atualizado ou removido pelo `tenantB`.

Execute `bun test apps/api/src/modules/<dominio>/<dominio>.test.ts` e confirme que falha (**Red**).

### 5. Implementar `<dominio>.repository.ts` (Persistência pura)

- **Única camada** autorizada a importar `apps/api/src/shared/db/` (ou `packages/db`).
- Todo método (`findById`, `list`, `create`, `update`, `delete`) **deve** receber `tenantId: string` como argumento obrigatório.
- Toda query SQL/Drizzle **deve** aplicar `eq(table.tenantId, tenantId)` na cláusula `where` (em `update` e `delete`, use `and(eq(table.id, id), eq(table.tenantId, tenantId))`).
- Não coloque regras de negócio nem objetos HTTP aqui.

### 6. Implementar `<dominio>.service.ts` (Domínio / Caso de Uso)

- Recebe o repository (e dependências como logger/AI client) por injeção de dependência.
- Orquestra validações de negócio, invariantes de domínio, chamadas a `packages/ai` e outros repositories.
- **Proibido:** importar `apps/api/src/shared/db/` / `packages/db`, escrever queries ou manipular `Context` do Hono.

### 7. Implementar `<dominio>.routes.ts` (Hono RPC + `@hono/zod-validator`)

- Crie o router Hono encadeado (chaining explícito `.get(...)`, `.post(...)`, `.patch(...)`, `.delete(...)`) para preservar a inferência de tipos do **Hono RPC** (`hc<AppType>`).
- Valide `param`, `query` e `json` exclusivamente com `@hono/zod-validator` (`zValidator('json', create<Dominio>Schema)`, etc.) usando os schemas de `packages/shared/src/schemas/`.
- Extraia `tenantId` (e `userId`) do contexto autenticado (`c.get('tenantId')`), nunca do body/query.
- Delegue ao `service` e retorne `c.json(..., status)`.

### 8. Registrar em `apps/api/src/app.ts`

- Monte o router no `app` principal preservando o encadeamento de tipos para exportação do `AppType`:

  ```ts
  const routes = app
    .route('/api/v1/<dominio>', <dominio>Routes);

  export type AppType = typeof routes;
  ```

### 9. Validar (Fases Green & Refactor)

1. Rode os testes do módulo:

   ```bash
   bun test apps/api/src/modules/<dominio>/<dominio>.test.ts
   ```
2. Refatore eliminando duplicações e garantindo funções pequenas.
3. Rode a verificação global antes de encerrar:

   ```bash
   ./scripts/verify.sh
   ```
