import {
  type CreateExampleItemInput,
  createExampleItemSchema,
  type ExampleItem,
} from '@outcode/shared';

export function buildMobilePayload(input: CreateExampleItemInput): CreateExampleItemInput {
  return createExampleItemSchema.parse(input);
}

export function formatMobileCardTitle(item: ExampleItem): string {
  return `${item.title} • ${item.status}`;
}
