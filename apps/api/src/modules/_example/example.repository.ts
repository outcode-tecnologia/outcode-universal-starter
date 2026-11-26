import type {
  CreateExampleItemInput,
  ExampleItem,
  ExampleStatus,
  UpdateExampleItemInput,
} from '@outcode/shared';
import { and, eq } from 'drizzle-orm';
import type { Database } from '../../shared/db';
import { exampleItems } from '../../shared/db/schema';

export interface ExampleRepository {
  findAllByTenant(tenantId: string): Promise<ExampleItem[]>;
  findById(tenantId: string, id: string): Promise<ExampleItem | null>;
  create(tenantId: string, input: CreateExampleItemInput): Promise<ExampleItem>;
  update(tenantId: string, id: string, input: UpdateExampleItemInput): Promise<ExampleItem | null>;
  delete(tenantId: string, id: string): Promise<boolean>;
}

function mapDrizzleRow(row: typeof exampleItems.$inferSelect): ExampleItem {
  return {
    id: row.id,
    tenantId: row.tenantId,
    title: row.title,
    description: row.description ?? undefined,
    status: row.status as ExampleStatus,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Implementação PostgreSQL multi-tenant utilizando Drizzle ORM.
 * Toda consulta e mutação aplica explicitamente `tenant_id` na cláusula WHERE.
 */
export class DrizzleExampleRepository implements ExampleRepository {
  constructor(private readonly db: Database) {}

  async findAllByTenant(tenantId: string): Promise<ExampleItem[]> {
    const rows = await this.db
      .select()
      .from(exampleItems)
      .where(eq(exampleItems.tenantId, tenantId));
    return rows.map(mapDrizzleRow);
  }

  async findById(tenantId: string, id: string): Promise<ExampleItem | null> {
    const rows = await this.db
      .select()
      .from(exampleItems)
      .where(and(eq(exampleItems.id, id), eq(exampleItems.tenantId, tenantId)))
      .limit(1);
    const row = rows[0];
    return row ? mapDrizzleRow(row) : null;
  }

  async create(tenantId: string, input: CreateExampleItemInput): Promise<ExampleItem> {
    const rows = await this.db
      .insert(exampleItems)
      .values({
        tenantId,
        title: input.title,
        description: input.description ?? null,
        status: input.status,
      })
      .returning();

    const created = rows[0];
    if (!created) {
      throw new Error('Falha ao persistir registro example_items');
    }
    return mapDrizzleRow(created);
  }

  async update(
    tenantId: string,
    id: string,
    input: UpdateExampleItemInput,
  ): Promise<ExampleItem | null> {
    const patch: Partial<typeof exampleItems.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.title !== undefined) {
      patch.title = input.title;
    }
    if (input.description !== undefined) {
      patch.description = input.description;
    }
    if (input.status !== undefined) {
      patch.status = input.status;
    }

    const rows = await this.db
      .update(exampleItems)
      .set(patch)
      .where(and(eq(exampleItems.id, id), eq(exampleItems.tenantId, tenantId)))
      .returning();

    const updated = rows[0];
    return updated ? mapDrizzleRow(updated) : null;
  }

  async delete(tenantId: string, id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(exampleItems)
      .where(and(eq(exampleItems.id, id), eq(exampleItems.tenantId, tenantId)))
      .returning({ id: exampleItems.id });

    return deleted.length > 0;
  }
}

export class InMemoryExampleRepository implements ExampleRepository {
  private readonly items = new Map<string, ExampleItem>();

  async findAllByTenant(tenantId: string): Promise<ExampleItem[]> {
    const result: ExampleItem[] = [];
    for (const item of this.items.values()) {
      if (item.tenantId === tenantId) {
        result.push(item);
      }
    }
    return result;
  }

  async findById(tenantId: string, id: string): Promise<ExampleItem | null> {
    const item = this.items.get(id);
    if (!item || item.tenantId !== tenantId) {
      return null;
    }
    return item;
  }

  async create(tenantId: string, input: CreateExampleItemInput): Promise<ExampleItem> {
    const now = new Date().toISOString();
    const item: ExampleItem = {
      id: crypto.randomUUID(),
      tenantId,
      title: input.title,
      description: input.description,
      status: input.status,
      createdAt: now,
      updatedAt: now,
    };

    this.items.set(item.id, item);
    return item;
  }

  async update(
    tenantId: string,
    id: string,
    input: UpdateExampleItemInput,
  ): Promise<ExampleItem | null> {
    const existing = await this.findById(tenantId, id);
    if (!existing) {
      return null;
    }

    const updated: ExampleItem = {
      ...existing,
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      updatedAt: new Date().toISOString(),
    };

    this.items.set(id, updated);
    return updated;
  }

  async delete(tenantId: string, id: string): Promise<boolean> {
    const existing = await this.findById(tenantId, id);
    if (!existing) {
      return false;
    }
    return this.items.delete(id);
  }
}
