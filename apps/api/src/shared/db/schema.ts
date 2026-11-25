import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const exampleItems = pgTable(
  'example_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: text('tenant_id').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    status: text('status').notNull().default('draft'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('example_items_tenant_id_idx').on(table.tenantId),
    index('example_items_tenant_created_idx').on(table.tenantId, table.createdAt),
  ],
);
