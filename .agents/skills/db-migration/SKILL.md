---

name: db-migration
description: Regras e fluxo oficial para alterar schemas do Drizzle ORM em apps/api/src/shared/db/ (ou packages/db quando extraído), garantindo id UUID, tenant_id indexado, timestamps e geração/revisão segura de migrations SQL.
---

# Skill: Database Migration (Drizzle ORM)

Use esta skill sempre que criar ou modificar tabelas, índices ou relacionamentos no banco de dados via Drizzle ORM.

---

## Regras Obrigatórias de Schema

Toda tabela multi-tenant definida em `apps/api/src/shared/db/schema.ts` (ou `packages/db/src/schema/` quando extraído em monorepos maiores) **deve** conter obrigatoriamente:

1. **Chave primária UUID:**

   ```ts
   id: uuid('id').defaultRandom().primaryKey(),
   ```
2. **Coluna `tenant_id` obrigatória e indexada:**

   ```ts
   tenantId: uuid('tenant_id').notNull(), // ou text/uuid conforme padrão da tabela tenants
   ```

   Com índice explícito no terceiro argumento de `pgTable` (ou índice composto para consultas frequentes):

   ```ts
   (table) => [
     index('<tabela>_tenant_id_idx').on(table.tenantId),
     index('<tabela>_tenant_created_idx').on(table.tenantId, table.createdAt),
   ]
   ```
3. **Timestamps padrão de auditoria:**

   ```ts
   createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
   updatedAt: timestamp('updated_at', { withTimezone: true })
     .defaultNow()
     .$onUpdate(() => new Date())
     .notNull(),
   ```

> **Proibido:** Criar tabelas de domínio sem `tenant_id` indexado, ou criar chaves compostas/únicas globais (ex.: `email` ou `slug`) sem considerar se a unicidade deve ser por tenant (`uniqueIndex(...).on(table.tenantId, table.slug)`).

---

## Fluxo de Alteração e Geração de Migration

### 1. Editar o Schema em `apps/api/src/shared/db/`

- Crie ou atualize a tabela em `apps/api/src/shared/db/schema.ts` (ou módulos exportados por ele e referenciados em `apps/api/drizzle.config.ts`).
- Mantenha a compatibilidade com os schemas Zod correspondentes em `packages/shared/src/schemas/`.

### 2. Gerar a Migration SQL

Execute o comando oficial via workspace `@outcode/api` (sempre usando Bun):

```bash
bun --filter @outcode/api db:generate
```

### 3. Revisão Obrigatória do SQL Gerado (Antes de Aplicar)

**Nunca** aplique uma migration às cegas. Abra o arquivo `.sql` recém-gerado em `apps/api/drizzle/` e verifique:

- `CREATE TABLE` inclui `id` UUID, `tenant_id` `NOT NULL`, `created_at` e `updated_at`?
- Os índices `CREATE INDEX ... ON ... ("tenant_id")` foram gerados corretamente?
- Há risco de perda de dados (`DROP COLUMN`, `DROP TABLE`, alteração destrutiva de tipo) em tabelas existentes? Se houver, planeje backfill ou migration em duas etapas.
- Constraints `UNIQUE` multi-tenant estão escopadas por `(tenant_id, <campo>)`?

### 4. Aplicar e Validar

Após revisar o SQL:

```bash
bun --filter @outcode/api db:migrate
```

E valide que repositories e testes de isolamento por `tenant_id` passam:

```bash
bun test
./scripts/verify.sh
```
