import { RequestContext } from '@aurorajs.dev/core-back';
import type { Request, Response } from 'express';
import { requestContextMiddleware } from './request-context.middleware.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Runs the middleware once and returns what `next` read inside the context plus the echoed header. */
function handle(header: string | string[] | undefined): {
  read: {
    correlationId: string;
    actor: unknown;
    impersonatedBy: string | null;
    tenants: readonly string[];
  };
  echoed: unknown[][];
} {
  const headers: Record<string, string | string[]> = {};
  if (header !== undefined) headers['x-correlation-id'] = header;
  const setHeader = vi.fn();
  let read: ReturnType<typeof handle>['read'] | undefined;
  const next = vi.fn(() => {
    read = {
      correlationId: RequestContext.correlationId,
      actor: RequestContext.actor,
      impersonatedBy: RequestContext.impersonatedBy,
      tenants: RequestContext.tenants,
    };
  });

  requestContextMiddleware(
    { headers } as unknown as Request,
    { setHeader } as unknown as Response,
    next,
  );

  expect(next).toHaveBeenCalledTimes(1);
  return { read: read!, echoed: setHeader.mock.calls };
}

describe('requestContextMiddleware', () => {
  it('adopts a valid header and echoes it', () => {
    const { read, echoed } = handle('order-2026_000123');

    expect(read.correlationId).toBe('order-2026_000123');
    expect(echoed).toEqual([['x-correlation-id', 'order-2026_000123']]);
  });

  it('accepts every allowed character and the 128-character limit', () => {
    const edge = 'aZ09._:-'.repeat(16);
    expect(edge).toHaveLength(128);

    expect(handle(edge).read.correlationId).toBe(edge);
  });

  it('generates a UUID when the header is absent and echoes it', () => {
    const { read, echoed } = handle(undefined);

    expect(read.correlationId).toMatch(UUID);
    expect(echoed).toEqual([['x-correlation-id', read.correlationId]]);
  });

  it.each([
    ['a repeated header (array)', ['a', 'b']],
    ['129 characters', 'a'.repeat(129)],
    ['an empty value', ''],
    ['a CR/LF', 'abc\r\nSet-Cookie: x=1'],
    ['a space', 'abc def'],
    ['a character outside the set', 'abc/def'],
  ])(
    'replaces an invalid header (%s) with a UUID and never echoes the received value',
    (_name, value) => {
      const { read, echoed } = handle(value);

      expect(read.correlationId).toMatch(UUID);
      expect(echoed).toEqual([['x-correlation-id', read.correlationId]]);
    },
  );

  it('opens the context with no actor, no impersonator and no tenants', () => {
    const { read } = handle('c-1');

    expect(read.actor).toBeNull();
    expect(read.impersonatedBy).toBeNull();
    expect(read.tenants).toEqual([]);
  });

  it('opens a distinct generated id per request', () => {
    expect(handle(undefined).read.correlationId).not.toBe(handle(undefined).read.correlationId);
  });
});
