import { beforeEach, describe, expect, it } from 'bun:test';
import type { ExampleItem } from '@outcode/shared';
import { createApp } from '../../app';
import { createAuthToken } from '../../shared/auth/tenant-context';
import { InMemoryExampleRepository } from './example.repository';

describe('Example Module — Auth, Adversarial Tenant Isolation & CRUD', () => {
  const testSecret = 'test-auth-secret-min-32-characters-long';
  const tenantA = 'tenant-alpha';
  const tenantB = 'tenant-beta';

  let app: ReturnType<typeof createApp>;
  let tokenA: string;
  let tokenB: string;

  beforeEach(() => {
    process.env.AUTH_SECRET = testSecret;
    app = createApp(new InMemoryExampleRepository());
    tokenA = createAuthToken({ sub: 'user-a', tenantId: tenantA }, testSecret);
    tokenB = createAuthToken({ sub: 'user-b', tenantId: tenantB }, testSecret);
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

  it('deve rejeitar requisição sem token Bearer (401)', async () => {
    const res = await app.request('/api/examples');
    expect(res.status).toBe(401);
  });

  it('deve rejeitar token Bearer adulterado ou expirado (401)', async () => {
    const tampered = `${tokenA.slice(0, -4)}zzzz`;
    const resTampered = await app.request('/api/examples', {
      headers: { authorization: `Bearer ${tampered}` },
    });
    expect(resTampered.status).toBe(401);

    const expired = createAuthToken(
      { sub: 'user-a', tenantId: tenantA, exp: Math.floor(Date.now() / 1000) - 60 },
      testSecret,
    );
    const resExpired = await app.request('/api/examples', {
      headers: { authorization: `Bearer ${expired}` },
    });
    expect(resExpired.status).toBe(401);
  });

  it('deve bloquear spoofing de header x-tenant-id divergente do token autenticado (403)', async () => {
    const res = await app.request('/api/examples', {
      headers: {
        authorization: `Bearer ${tokenA}`,
        'x-tenant-id': tenantB,
      },
    });
    expect(res.status).toBe(403);
  });

  it('deve criar, atualizar e isolar itens estritamente entre tenantA e tenantB autenticados', async () => {
    const createResA = await app.request('/api/examples', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenA}`,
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
        authorization: `Bearer ${tokenB}`,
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
      headers: { authorization: `Bearer ${tokenA}` },
    });
    expect(listResA.status).toBe(200);
    const listBodyA = (await listResA.json()) as { data: ExampleItem[] };
    expect(listBodyA.data).toHaveLength(1);
    expect(listBodyA.data[0]?.id).toBe(createdBodyA.data.id);

    // Tenant B autenticado não pode ler, atualizar nem deletar o item do Tenant A
    const readCrossRes = await app.request(`/api/examples/${createdBodyA.data.id}`, {
      headers: { authorization: `Bearer ${tokenB}` },
    });
    expect(readCrossRes.status).toBe(404);

    const updateCrossRes = await app.request(`/api/examples/${createdBodyA.data.id}`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenB}`,
      },
      body: JSON.stringify({ title: 'Tentativa de invasão' }),
    });
    expect(updateCrossRes.status).toBe(404);

    const deleteCrossRes = await app.request(`/api/examples/${createdBodyA.data.id}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${tokenB}` },
    });
    expect(deleteCrossRes.status).toBe(404);

    // Tenant A ainda consegue atualizar e remover seu próprio registro
    const updateResA = await app.request(`/api/examples/${createdBodyA.data.id}`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ title: 'Item A Atualizado' }),
    });
    expect(updateResA.status).toBe(200);
    const updatedBodyA = (await updateResA.json()) as { data: ExampleItem };
    expect(updatedBodyA.data.title).toBe('Item A Atualizado');

    const deleteResA = await app.request(`/api/examples/${createdBodyA.data.id}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${tokenA}` },
    });
    expect(deleteResA.status).toBe(200);
  });
});
