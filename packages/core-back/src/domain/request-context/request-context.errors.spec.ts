import { describe, expect, it } from 'vitest';
import { RequestContextNotOpenError } from './request-context.errors.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from './request-context.js';

const identity = {
  actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.ACCOUNT, id: 'B' },
  impersonatedBy: 'A',
  tenants: ['t9'],
};

describe('RequestContextNotOpenError', () => {
  it.each([
    ['actor', () => RequestContext.actor],
    ['impersonatedBy', () => RequestContext.impersonatedBy],
    ['tenants', () => RequestContext.tenants],
    ['correlationId', () => RequestContext.correlationId],
    ['setIdentity', () => RequestContext.setIdentity(identity)],
  ])('%s throws outside an open context', (_name, act) => {
    expect(act).toThrow(RequestContextNotOpenError);
    expect(act).toThrow(/no request context is open/i);
  });

  it('setIdentity overwrites actor, impersonator and tenants, keeping the correlation id', () => {
    RequestContext.run(
      { correlationId: 'c1', actor: null, impersonatedBy: null, tenants: [] },
      () => {
        RequestContext.setIdentity(identity);

        expect(RequestContext.actor).toEqual({ kind: 'account', id: 'B' });
        expect(RequestContext.impersonatedBy).toBe('A');
        expect(RequestContext.tenants).toEqual(['t9']);
        expect(Object.isFrozen(RequestContext.tenants)).toBe(true);
        expect(RequestContext.correlationId).toBe('c1');

        RequestContext.setIdentity({ actor: null, impersonatedBy: null, tenants: [] });
        expect(RequestContext.actor).toBeNull();
        expect(RequestContext.tenants).toEqual([]);
      },
    );
  });
});
