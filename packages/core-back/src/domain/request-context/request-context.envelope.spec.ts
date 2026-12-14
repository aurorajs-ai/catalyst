import { describe, expect, it, vi } from 'vitest';
import {
  RequestContextEnvelopeMissingError,
  RequestContextNotOpenError,
} from './request-context.errors.js';
import { RequestContext } from './request-context.js';

const open = <T>(fn: () => T): T =>
  RequestContext.run(
    {
      correlationId: 'corr-9',
      actor: { kind: 'account', id: 'acc-9' },
      impersonatedBy: 'admin-9',
      tenants: ['t1'],
    },
    fn,
  );

describe('RequestContext.toJobData', () => {
  it('snapshots the open context under __requestContext and keeps the data', () => {
    const job = open(() => RequestContext.toJobData({ invoiceId: 'inv-1' }));

    expect(job).toEqual({
      invoiceId: 'inv-1',
      __requestContext: {
        correlationId: 'corr-9',
        actor: { kind: 'account', id: 'acc-9' },
        impersonatedBy: 'admin-9',
        tenants: ['t1'],
      },
    });
  });

  it('is a plain JSON-serialisable snapshot, not a live view', () => {
    const job = open(() => RequestContext.toJobData({}));
    expect(JSON.parse(JSON.stringify(job))).toEqual(job);
  });

  it('throws outside a context', () => {
    expect(() => RequestContext.toJobData({ a: 1 })).toThrow(RequestContextNotOpenError);
  });
});

describe('RequestContext.toScheduledJobData', () => {
  it('ignores the current context and writes the system actor with a null correlation id', () => {
    const job = open(() => RequestContext.toScheduledJobData({ x: 1 }, 'sap-integration.sap-pull'));

    expect(job).toEqual({
      x: 1,
      __requestContext: {
        correlationId: null,
        actor: { kind: 'system', id: 'sap-integration.sap-pull' },
        impersonatedBy: null,
        tenants: [],
      },
    });
  });

  it('works with no context open', () => {
    const job = RequestContext.toScheduledJobData({}, 'queue-manager.load-sweep');
    expect(job.__requestContext.actor).toEqual({ kind: 'system', id: 'queue-manager.load-sweep' });
  });
});

describe('RequestContext.runFromJob', () => {
  it('opens the envelope context and returns what fn returns', async () => {
    const jobData = open(() => RequestContext.toJobData({ id: 1 }));

    const read = await RequestContext.runFromJob(jobData, async () => ({
      correlationId: RequestContext.correlationId,
      actor: RequestContext.actor,
      impersonatedBy: RequestContext.impersonatedBy,
      tenants: RequestContext.tenants,
    }));

    expect(read).toEqual({
      correlationId: 'corr-9',
      actor: { kind: 'account', id: 'acc-9' },
      impersonatedBy: 'admin-9',
      tenants: ['t1'],
    });
  });

  it('generates a fresh correlation id per call when the envelope carries null', () => {
    const jobData = RequestContext.toScheduledJobData({}, 'x.y');

    const first = RequestContext.runFromJob(jobData, () => RequestContext.correlationId);
    const second = RequestContext.runFromJob(jobData, () => RequestContext.correlationId);

    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(second).toMatch(/^[0-9a-f-]{36}$/);
    expect(first).not.toBe(second);
  });

  it.each([
    ['undefined data', undefined],
    ['null data', null],
    ['no envelope', { a: 1 }],
    ['envelope not an object', { __requestContext: 'x' }],
    [
      'bad actor kind',
      {
        __requestContext: {
          correlationId: 'c',
          actor: { kind: 'root', id: 'a' },
          impersonatedBy: null,
          tenants: [],
        },
      },
    ],
    [
      'tenants not strings',
      { __requestContext: { correlationId: 'c', actor: null, impersonatedBy: null, tenants: [1] } },
    ],
    [
      'tenants missing',
      { __requestContext: { correlationId: 'c', actor: null, impersonatedBy: null } },
    ],
    [
      'correlation id of wrong type',
      { __requestContext: { correlationId: 5, actor: null, impersonatedBy: null, tenants: [] } },
    ],
    [
      'impersonator of wrong type',
      { __requestContext: { correlationId: 'c', actor: null, impersonatedBy: 5, tenants: [] } },
    ],
  ])('throws RequestContextEnvelopeMissingError without calling fn: %s', (_name, jobData) => {
    const fn = vi.fn();

    expect(() => RequestContext.runFromJob(jobData, fn)).toThrow(
      RequestContextEnvelopeMissingError,
    );
    expect(fn).not.toHaveBeenCalled();
  });
});
