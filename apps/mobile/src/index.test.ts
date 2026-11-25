import { describe, expect, it } from 'bun:test';
import { buildMobilePayload, formatMobileCardTitle } from './index';

describe('@outcode/mobile smoke', () => {
  it('valida payload usando @outcode/shared', () => {
    const parsed = buildMobilePayload({ title: 'Mobile Task', status: 'active' });
    expect(parsed.title).toBe('Mobile Task');
    expect(parsed.status).toBe('active');
  });

  it('formata título de card mobile', () => {
    const title = formatMobileCardTitle({
      id: crypto.randomUUID(),
      tenantId: 'tenant-1',
      title: 'Card',
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    expect(title).toBe('Card • draft');
  });
});
