import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import type { ExampleItem } from '@outcode/shared';
import { createApp } from '../../app';
import {
  AuthSecretInvalidError,
  AuthSecretMissingError,
  createAuthToken,
} from '../../shared/auth/tenant-context';
import type { Database } from '../../shared/db';
import { DrizzleExampleRepository, InMemoryExampleRepository } from './example.repository';

describe('Example Module — Auth, Adversarial Tenant Isolation & CRUD', () => {
  const testSecret = 'test-auth-secret-min-32-characters-long';
  const tenantA = 'tenant-alpha';
  const tenantB = 'tenant-beta';
  const originalNodeEnv = process.env.NODE_ENV;
  const originalAuthSecret = process.env.AUTH_SECRET;

  let app: ReturnType<typeof createApp>;
  let tokenA: string;
  let tokenB: string;

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    process.env.AUTH_SECRET = testSecret;
    app = createApp(new InMemoryExampleRepository());
    tokenA = createAuthToken({ sub: 'user-a', tenantId: tenantA }, testSecret);
    tokenB = createAuthToken({ sub: 'user-b', tenantId: tenantB }, testSecret);
  });

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    process.env.AUTH_SECRET = originalAuthSecret;
  });

  it('deve responder 200 OK em GET /health com status do banco e headers de segurança', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(200);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');

    const body = (await res.json()) as {
      status: string;
      service: string;
      database: string;
    };
    expect(body.status).toBe('ok');
    expect(body.service).toBe('@outcode/api');
    expect(['connected', 'unconfigured']).toContain(body.database);
  });

  it('deve rejeitar AUTH_SECRET ausente, curta ou placeholder em produção', () => {
    process.env.NODE_ENV = 'production';

    process.env.AUTH_SECRET = '';
    expect(() => createAuthToken({ sub: 'u1', tenantId: 't1' })).toThrow(AuthSecretMissingError);

    process.env.AUTH_SECRET = 'short-secret';
    expect(() => createAuthToken({ sub: 'u1', tenantId: 't1' })).toThrow(AuthSecretInvalidError);

    process.env.AUTH_SECRET = 'change-me-to-a-secure-random-secret-min-32-chars';
    expect(() => createAuthToken({ sub: 'u1', tenantId: 't1' })).toThrow(AuthSecretInvalidError);
  });

  it('deve mascarar erros internos inesperados em produção (500 sem vazar detalhes)', async () => {
    process.env.NODE_ENV = 'production';
    process.env.AUTH_SECRET = testSecret;

    const brokenRepo = {
      findAllByTenant: async () => {
        throw new Error('relation "secret_internal_table" does not exist');
      },
      findById: async () => null,
      create: async () => {
        throw new Error('not implemented');
      },
      update: async () => null,
      delete: async () => false,
    };

    const brokenApp = createApp(brokenRepo);
    const res = await brokenApp.request('/api/examples', {
      headers: { authorization: `Bearer ${tokenA}` },
    });

    expect(res.status).toBe(500);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('Erro interno do servidor');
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

  it('DrizzleExampleRepository mapeia linhas e exige cláusula where em todas as operações', async () => {
    const now = new Date('2026-11-27T12:00:00.000Z');
    const row = {
      id: crypto.randomUUID(),
      tenantId: tenantA,
      title: 'Row DB',
      description: null,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };
    const whereCalls: unknown[] = [];

    const mockDb = {
      select: () => ({
        from: () => ({
          where: (clause: unknown) => {
            whereCalls.push(clause);
            return Object.assign(Promise.resolve([row]), {
              limit: async () => [row],
            });
          },
        }),
      }),
      insert: () => ({
        values: () => ({
          returning: async () => [row],
        }),
      }),
      update: () => ({
        set: () => ({
          where: (clause: unknown) => {
            whereCalls.push(clause);
            return {
              returning: async () => [row],
            };
          },
        }),
      }),
      delete: () => ({
        where: (clause: unknown) => {
          whereCalls.push(clause);
          return {
            returning: async () => [{ id: row.id }],
          };
        },
      }),
    } as unknown as Database;

    const repo = new DrizzleExampleRepository(mockDb);
    const list = await repo.findAllByTenant(tenantA);
    const single = await repo.findById(tenantA, row.id);
    const created = await repo.create(tenantA, { title: 'Row DB', status: 'active' });
    const updated = await repo.update(tenantA, row.id, { title: 'Row DB' });
    const deleted = await repo.delete(tenantA, row.id);

    expect(list[0]?.description).toBeUndefined();
    expect(single?.id).toBe(row.id);
    expect(created.createdAt).toBe(now.toISOString());
    expect(updated?.updatedAt).toBe(now.toISOString());
    expect(deleted).toBe(true);
    expect(whereCalls).toHaveLength(4);
  });
});
