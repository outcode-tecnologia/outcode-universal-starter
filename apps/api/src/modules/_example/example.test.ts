import { beforeEach, describe, expect, it } from 'bun:test';
import type { ExampleItem } from '@outcode/shared';
import { createApp } from '../../app';
import { InMemoryExampleRepository } from './example.repository';

describe('Example Module — Multi-Tenant Isolation & CRUD', () => {
  const tenantA = 'tenant-alpha';
  const tenantB = 'tenant-beta';

  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = createApp(new InMemoryExampleRepository());
  });

  it('deve responder 200 OK em GET /health com status do banco', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      status: string;
      service: string;
      database: string;
    };
    expect(body.status).toBe('ok');
    expect(body.service).toBe('@outcode/api');
    expect(['connected', 'unconfigured']).toContain(body.database);
  });

  it('deve exigir header x-tenant-id nas rotas de /api/examples', async () => {
    const res = await app.request('/api/examples');
    expect(res.status).toBe(400);
  });

  it('deve criar e listar itens isolados estritamente entre tenantA e tenantB', async () => {
    const createResA = await app.request('/api/examples', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-tenant-id': tenantA,
      },
      body: JSON.stringify({
        title: 'Item do Tenant A',
        description: 'Registro confidencial A',
        status: 'active',
      }),
    });

    expect(createResA.status).toBe(201);
    const createdBodyA = (await createResA.json()) as { data: ExampleItem };
    expect(createdBodyA.data.tenantId).toBe(tenantA);
    expect(createdBodyA.data.title).toBe('Item do Tenant A');

    const createResB = await app.request('/api/examples', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-tenant-id': tenantB,
      },
      body: JSON.stringify({
        title: 'Item do Tenant B',
      }),
    });

    expect(createResB.status).toBe(201);
    const createdBodyB = (await createResB.json()) as { data: ExampleItem };
    expect(createdBodyB.data.tenantId).toBe(tenantB);

    // Tenant A vê apenas seu próprio registro
    const listResA = await app.request('/api/examples', {
      headers: { 'x-tenant-id': tenantA },
    });
    expect(listResA.status).toBe(200);
    const listBodyA = (await listResA.json()) as { data: ExampleItem[] };
    expect(listBodyA.data).toHaveLength(1);
    expect(listBodyA.data[0]?.id).toBe(createdBodyA.data.id);

    // Tenant B não pode ler, atualizar nem deletar o item do Tenant A
    const readCrossRes = await app.request(`/api/examples/${createdBodyA.data.id}`, {
      headers: { 'x-tenant-id': tenantB },
    });
    expect(readCrossRes.status).toBe(404);

    const updateCrossRes = await app.request(`/api/examples/${createdBodyA.data.id}`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        'x-tenant-id': tenantB,
      },
      body: JSON.stringify({ title: 'Tentativa de invasão' }),
    });
    expect(updateCrossRes.status).toBe(404);

    const deleteCrossRes = await app.request(`/api/examples/${createdBodyA.data.id}`, {
      method: 'DELETE',
      headers: { 'x-tenant-id': tenantB },
    });
    expect(deleteCrossRes.status).toBe(404);

    // Tenant A ainda consegue atualizar e remover seu próprio registro
    const updateResA = await app.request(`/api/examples/${createdBodyA.data.id}`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        'x-tenant-id': tenantA,
      },
      body: JSON.stringify({ title: 'Item A Atualizado' }),
    });
    expect(updateResA.status).toBe(200);
    const updatedBodyA = (await updateResA.json()) as { data: ExampleItem };
    expect(updatedBodyA.data.title).toBe('Item A Atualizado');

    const deleteResA = await app.request(`/api/examples/${createdBodyA.data.id}`, {
      method: 'DELETE',
      headers: { 'x-tenant-id': tenantA },
    });
    expect(deleteResA.status).toBe(200);
  });
});
