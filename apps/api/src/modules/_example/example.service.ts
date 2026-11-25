import type { CreateExampleItemInput, ExampleItem, UpdateExampleItemInput } from '@outcode/shared';
import type { ExampleRepository } from './example.repository';

export class ExampleNotFoundError extends Error {
  constructor(id: string) {
    super(`Example item "${id}" não encontrado para este tenant`);
    this.name = 'ExampleNotFoundError';
  }
}

export class ExampleService {
  constructor(private readonly repository: ExampleRepository) {}

  async listByTenant(tenantId: string): Promise<ExampleItem[]> {
    return this.repository.findAllByTenant(tenantId);
  }

  async getById(tenantId: string, id: string): Promise<ExampleItem> {
    const item = await this.repository.findById(tenantId, id);
    if (!item) {
      throw new ExampleNotFoundError(id);
    }
    return item;
  }

  async create(tenantId: string, input: CreateExampleItemInput): Promise<ExampleItem> {
    return this.repository.create(tenantId, {
      ...input,
      title: input.title.trim(),
      description: input.description?.trim(),
    });
  }

  async update(tenantId: string, id: string, input: UpdateExampleItemInput): Promise<ExampleItem> {
    const updated = await this.repository.update(tenantId, id, {
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    });

    if (!updated) {
      throw new ExampleNotFoundError(id);
    }

    return updated;
  }

  async delete(tenantId: string, id: string): Promise<void> {
    const deleted = await this.repository.delete(tenantId, id);
    if (!deleted) {
      throw new ExampleNotFoundError(id);
    }
  }
}
