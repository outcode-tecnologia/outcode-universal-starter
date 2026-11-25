import type { CreateExampleItemInput, ExampleItem, UpdateExampleItemInput } from '@outcode/shared';

export interface ExampleRepository {
  findAllByTenant(tenantId: string): Promise<ExampleItem[]>;
  findById(tenantId: string, id: string): Promise<ExampleItem | null>;
  create(tenantId: string, input: CreateExampleItemInput): Promise<ExampleItem>;
  update(tenantId: string, id: string, input: UpdateExampleItemInput): Promise<ExampleItem | null>;
  delete(tenantId: string, id: string): Promise<boolean>;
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
