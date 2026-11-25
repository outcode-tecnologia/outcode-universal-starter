import { zValidator } from '@hono/zod-validator';
import {
  createExampleItemSchema,
  exampleIdParamSchema,
  updateExampleItemSchema,
} from '@outcode/shared';
import { Hono } from 'hono';
import { ExampleNotFoundError, type ExampleService } from './example.service';

type ExampleRouteEnv = {
  Variables: {
    tenantId: string;
  };
};

export function createExampleRoutes(service: ExampleService) {
  return new Hono<ExampleRouteEnv>()
    .use('*', async (c, next) => {
      const tenantId = c.req.header('x-tenant-id')?.trim();
      if (!tenantId) {
        return c.json({ error: 'Header x-tenant-id é obrigatório' }, 400);
      }
      c.set('tenantId', tenantId);
      await next();
    })
    .get('/', async (c) => {
      const items = await service.listByTenant(c.get('tenantId'));
      return c.json({ data: items }, 200);
    })
    .get('/:id', zValidator('param', exampleIdParamSchema), async (c) => {
      const { id } = c.req.valid('param');
      try {
        const item = await service.getById(c.get('tenantId'), id);
        return c.json({ data: item }, 200);
      } catch (error) {
        if (error instanceof ExampleNotFoundError) {
          return c.json({ error: error.message }, 404);
        }
        throw error;
      }
    })
    .post('/', zValidator('json', createExampleItemSchema), async (c) => {
      const input = c.req.valid('json');
      const created = await service.create(c.get('tenantId'), input);
      return c.json({ data: created }, 201);
    })
    .patch(
      '/:id',
      zValidator('param', exampleIdParamSchema),
      zValidator('json', updateExampleItemSchema),
      async (c) => {
        const { id } = c.req.valid('param');
        const input = c.req.valid('json');
        try {
          const updated = await service.update(c.get('tenantId'), id, input);
          return c.json({ data: updated }, 200);
        } catch (error) {
          if (error instanceof ExampleNotFoundError) {
            return c.json({ error: error.message }, 404);
          }
          throw error;
        }
      },
    )
    .delete('/:id', zValidator('param', exampleIdParamSchema), async (c) => {
      const { id } = c.req.valid('param');
      try {
        await service.delete(c.get('tenantId'), id);
        return c.json({ deleted: true }, 200);
      } catch (error) {
        if (error instanceof ExampleNotFoundError) {
          return c.json({ error: error.message }, 404);
        }
        throw error;
      }
    });
}
