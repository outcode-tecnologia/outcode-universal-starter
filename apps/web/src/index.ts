import {
  type CreateExampleItemInput,
  createExampleItemSchema,
  type ExampleItem,
} from '@outcode/shared';

export function validateWebDraft(input: CreateExampleItemInput): CreateExampleItemInput {
  return createExampleItemSchema.parse(input);
}

export function formatExampleSummary(item: ExampleItem): string {
  return `[${item.status}] ${item.title} (${item.tenantId})`;
}
