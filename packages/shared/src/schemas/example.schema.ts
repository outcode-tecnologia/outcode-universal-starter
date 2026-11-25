import { z } from 'zod';

export const exampleStatusSchema = z.enum(['draft', 'active', 'archived']);

export const exampleItemSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().min(1),
  title: z.string().trim().min(1, 'Título é obrigatório').max(120),
  description: z.string().trim().max(1000).optional(),
  status: exampleStatusSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const createExampleItemSchema = z.object({
  title: z.string().trim().min(1, 'Título é obrigatório').max(120),
  description: z.string().trim().max(1000).optional(),
  status: exampleStatusSchema.default('draft'),
});

export const updateExampleItemSchema = z
  .object({
    title: z.string().trim().min(1, 'Título não pode ser vazio').max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    status: exampleStatusSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualização',
  });

export const exampleIdParamSchema = z.object({
  id: z.string().uuid('ID deve ser um UUID válido'),
});

export type ExampleStatus = z.infer<typeof exampleStatusSchema>;
export type ExampleItem = z.infer<typeof exampleItemSchema>;
export type CreateExampleItemInput = z.infer<typeof createExampleItemSchema>;
export type UpdateExampleItemInput = z.infer<typeof updateExampleItemSchema>;
export type ExampleIdParam = z.infer<typeof exampleIdParamSchema>;
