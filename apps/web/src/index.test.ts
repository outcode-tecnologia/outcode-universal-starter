import { describe, expect, it } from 'bun:test';
import { formatExampleSummary, validateWebDraft } from './index';

describe('@outcode/web smoke', () => {
  it('valida payload usando @outcode/shared', () => {
    const parsed = validateWebDraft({ title: 'Web Task', status: 'draft' });
    expect(parsed.title).toBe('Web Task');
    expect(parsed.status).toBe('draft');
  });

  it('formata resumo do item de exemplo', () => {
    const summary = formatExampleSummary({
      id: crypto.randomUUID(),
      tenantId: 'tenant-1',
      title: 'Demo',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    expect(summary).toContain('Demo');
  });
});
