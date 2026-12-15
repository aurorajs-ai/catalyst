import { describe, expect, it } from 'vitest';
import { RequestContextNotOpenError } from './request-context.errors.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from './request-context.js';

const seed = () => ({
  correlationId: 'corr-1',
  actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.ACCOUNT, id: 'account-1' },
  impersonatedBy: 'admin-1',
  tenants: ['t1', 't2'],
});

const tick = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('RequestContext.run and reads', () => {
  it('exposes the four values of the seed inside run', () => {
    RequestContext.run(seed(), () => {
      expect(RequestContext.correlationId).toBe('corr-1');
      expect(RequestContext.actor).toEqual({ kind: 'account', id: 'account-1' });
      expect(RequestContext.impersonatedBy).toBe('admin-1');
      expect(RequestContext.tenants).toEqual(['t1', 't2']);
    });
  });

  it('returns what fn returns, including a promise', async () => {
    expect(RequestContext.run(seed(), () => 42)).toBe(42);
    await expect(
      RequestContext.run(seed(), async () => RequestContext.correlationId),
    ).resolves.toBe('corr-1');
  });

  it('stores a frozen copy of tenants, detached from the seed array', () => {
    const input = seed();
    RequestContext.run(input, () => {
      input.tenants.push('t3');
      expect(RequestContext.tenants).toEqual(['t1', 't2']);
      expect(Object.isFrozen(RequestContext.tenants)).toBe(true);
    });
  });

  it('allows a null actor, a null impersonator and an empty tenant list', () => {
    RequestContext.run(
      { correlationId: 'c', actor: null, impersonatedBy: null, tenants: [] },
      () => {
        expect(RequestContext.actor).toBeNull();
        expect(RequestContext.impersonatedBy).toBeNull();
        expect(RequestContext.tenants).toEqual([]);
      },
    );
  });

  it('keeps two concurrent runs isolated across await', async () => {
    const read = async (id: string, delay: number) =>
      RequestContext.run(
        { correlationId: id, actor: { kind: 'account', id }, impersonatedBy: null, tenants: [id] },
        async () => {
          await tick(delay);
          const afterFirstAwait = RequestContext.correlationId;
          await tick(delay);
          return [afterFirstAwait, RequestContext.actor?.id, RequestContext.tenants[0]];
        },
      );

    const [a, b] = await Promise.all([read('A', 15), read('B', 1)]);

    expect(a).toEqual(['A', 'A', 'A']);
    expect(b).toEqual(['B', 'B', 'B']);
  });

  it('does not leak the context after run returns', () => {
    RequestContext.run(seed(), () => undefined);
    expect(() => RequestContext.correlationId).toThrow(RequestContextNotOpenError);
  });
});
