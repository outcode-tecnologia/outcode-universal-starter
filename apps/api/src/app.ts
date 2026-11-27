import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import {
  DrizzleExampleRepository,
  type ExampleRepository,
  InMemoryExampleRepository,
} from './modules/_example/example.repository';
import { createExampleRoutes } from './modules/_example/example.routes';
import { ExampleService } from './modules/_example/example.service';
import { checkDatabaseHealth, getDb } from './shared/db';

const MAX_BODY_SIZE_BYTES = 1024 * 1024; // 1 MB

function resolveDefaultExampleRepository(): ExampleRepository {
  const db = getDb();
  return db ? new DrizzleExampleRepository(db) : new InMemoryExampleRepository();
}

function resolveAllowedOrigins(): string[] {
  const raw = process.env.ALLOWED_ORIGINS?.trim();
  if (!raw) {
    return ['http://localhost:5173', 'http://localhost:3000'];
  }
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function createApp(
  exampleRepository: ExampleRepository = resolveDefaultExampleRepository(),
) {
  const exampleService = new ExampleService(exampleRepository);
  const exampleRoutes = createExampleRoutes(exampleService);
  const allowedOrigins = resolveAllowedOrigins();

  return new Hono()
    .use('*', secureHeaders())
    .use(
      '*',
      cors({
        origin: allowedOrigins,
        allowMethods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
        allowHeaders: ['Content-Type', 'Authorization', 'x-tenant-id'],
      }),
    )
    .use(
      '*',
      bodyLimit({
        maxSize: MAX_BODY_SIZE_BYTES,
        onError: (c) => c.json({ error: 'Payload excede o limite permitido (1 MB)' }, 413),
      }),
    )
    .onError((error, c) => {
      if (process.env.NODE_ENV !== 'production') {
        console.error('[@outcode/api] unhandled error:', error);
      }
      return c.json({ error: 'Erro interno do servidor' }, 500);
    })
    .get('/health', async (c) => {
      const database = await checkDatabaseHealth();
      const status = database === 'error' ? 'degraded' : 'ok';
      const httpStatus = database === 'error' ? 503 : 200;

      return c.json(
        {
          status,
          service: '@outcode/api',
          database,
          timestamp: new Date().toISOString(),
        },
        httpStatus,
      );
    })
    .route('/api/examples', exampleRoutes);
}

export const app = createApp();

export type AppType = typeof app;
