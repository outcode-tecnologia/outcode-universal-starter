import { Hono } from 'hono';
import {
  DrizzleExampleRepository,
  type ExampleRepository,
  InMemoryExampleRepository,
} from './modules/_example/example.repository';
import { createExampleRoutes } from './modules/_example/example.routes';
import { ExampleService } from './modules/_example/example.service';
import { checkDatabaseHealth, getDb } from './shared/db';

function resolveDefaultExampleRepository(): ExampleRepository {
  const db = getDb();
  return db ? new DrizzleExampleRepository(db) : new InMemoryExampleRepository();
}

export function createApp(
  exampleRepository: ExampleRepository = resolveDefaultExampleRepository(),
) {
  const exampleService = new ExampleService(exampleRepository);
  const exampleRoutes = createExampleRoutes(exampleService);

  return new Hono()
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
