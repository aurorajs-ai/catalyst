import { RequestContext } from '@aurorajs.dev/core-back';
import { Logger } from '@nestjs/common';
import { EventEmitter2, EventEmitterModule } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { SapPullScheduler } from './sap-pull.scheduler.js';

interface Harness {
  scheduler: SapPullScheduler;
  queue: { upsertJobScheduler: Mock; getJobSchedulers: Mock; removeJobScheduler: Mock };
  getSources: { main: Mock };
}

function build(sources: Array<{ id: string; intervalMinutes: number }>, existing: string[] = []) {
  const queue = {
    upsertJobScheduler: vi.fn().mockResolvedValue(undefined),
    getJobSchedulers: vi.fn().mockResolvedValue(existing.map((key) => ({ key, id: key }))),
    removeJobScheduler: vi.fn().mockResolvedValue(true),
  };
  const getSources = { main: vi.fn().mockResolvedValue(sources) };
  const scheduler = new SapPullScheduler(queue as never, getSources as never);
  return { scheduler, queue, getSources } satisfies Harness;
}

describe('SapPullScheduler.reconcile()', () => {
  it('reads only the active sources', async () => {
    const h = build([]);

    await h.scheduler.reconcile();

    expect(h.getSources.main).toHaveBeenCalledWith({ where: { isActive: { eq: true } } });
  });

  it('upserts one scheduler per active source: id sap-pull:<id>, every interval in ms, job name and data', async () => {
    const h = build([
      { id: 'a', intervalMinutes: 15 },
      { id: 'b', intervalMinutes: 1 },
    ]);

    await h.scheduler.reconcile();

    expect(h.queue.upsertJobScheduler).toHaveBeenCalledTimes(2);
    expect(h.queue.upsertJobScheduler).toHaveBeenCalledWith(
      'sap-pull:a',
      { every: 900_000 },
      {
        name: 'sap-pull-extract',
        data: { sourceId: 'a', __requestContext: expect.any(Object) },
      },
    );
    expect(h.queue.upsertJobScheduler).toHaveBeenCalledWith(
      'sap-pull:b',
      { every: 60_000 },
      {
        name: 'sap-pull-extract',
        data: { sourceId: 'b', __requestContext: expect.any(Object) },
      },
    );
  });

  describe('request context of the template', () => {
    const expectedEnvelope = {
      correlationId: null,
      actor: { kind: 'system', id: 'sap-integration.sap-pull' },
      impersonatedBy: null,
      tenants: [],
    };

    it('declares the sap-pull system actor, no tenants and a null correlation id, with no context open', async () => {
      const h = build([{ id: 'a', intervalMinutes: 15 }]);

      await h.scheduler.reconcile();

      expect(h.queue.upsertJobScheduler.mock.calls[0][2].data).toEqual({
        sourceId: 'a',
        __requestContext: expectedEnvelope,
      });
    });

    it('does not inherit the actor of the request that triggered the reconcile', async () => {
      const h = build([{ id: 'a', intervalMinutes: 15 }]);

      await RequestContext.run(
        {
          correlationId: 'corr-request',
          actor: { kind: 'account', id: 'account-that-saved-the-source' },
          impersonatedBy: 'admin',
          tenants: ['t1'],
        },
        () => h.scheduler.reconcile(),
      );

      expect(h.queue.upsertJobScheduler.mock.calls[0][2].data.__requestContext).toEqual(
        expectedEnvelope,
      );
    });
  });

  it('removes the sap-pull:* schedulers whose source is no longer active, and keeps the active ones', async () => {
    const h = build([{ id: 'a', intervalMinutes: 15 }], ['sap-pull:a', 'sap-pull:gone']);

    await h.scheduler.reconcile();

    expect(h.queue.removeJobScheduler).toHaveBeenCalledTimes(1);
    expect(h.queue.removeJobScheduler).toHaveBeenCalledWith('sap-pull:gone');
  });

  it('removes every sap-pull:* scheduler when no source is active', async () => {
    const h = build([], ['sap-pull:a', 'sap-pull:b']);

    await h.scheduler.reconcile();

    expect(h.queue.upsertJobScheduler).not.toHaveBeenCalled();
    expect(h.queue.removeJobScheduler).toHaveBeenCalledWith('sap-pull:a');
    expect(h.queue.removeJobScheduler).toHaveBeenCalledWith('sap-pull:b');
  });

  it('never removes a scheduler it does not own', async () => {
    const h = build([], ['other-feature:1', 'sap-pullover']);

    await h.scheduler.reconcile();

    expect(h.queue.removeJobScheduler).not.toHaveBeenCalled();
  });

  it('upserts before it lists, so a freshly upserted scheduler is never seen as stale', async () => {
    const h = build([{ id: 'a', intervalMinutes: 15 }], ['sap-pull:a']);

    await h.scheduler.reconcile();

    expect(h.queue.upsertJobScheduler.mock.invocationCallOrder[0]).toBeLessThan(
      h.queue.getJobSchedulers.mock.invocationCallOrder[0],
    );
    expect(h.queue.removeJobScheduler).not.toHaveBeenCalled();
  });
});

describe('SapPullScheduler.reconcile() — invalid interval', () => {
  it.each([0, -3, 1.5, Number.NaN])(
    'skips a source whose intervalMinutes is %s with an error naming it, and reconciles the others',
    async (intervalMinutes) => {
      const logged = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      const h = build(
        [
          { id: 'bad', intervalMinutes },
          { id: 'good', intervalMinutes: 15 },
        ],
        ['sap-pull:gone'],
      );

      await expect(h.scheduler.reconcile()).resolves.toBeUndefined();

      expect(h.queue.upsertJobScheduler).toHaveBeenCalledTimes(1);
      expect(h.queue.upsertJobScheduler.mock.calls[0][0]).toBe('sap-pull:good');
      expect(h.queue.removeJobScheduler).toHaveBeenCalledWith('sap-pull:gone');
      expect(logged).toHaveBeenCalledTimes(1);
      expect(String(logged.mock.calls[0][0])).toContain('bad');
      expect(String(logged.mock.calls[0][0])).toContain(String(intervalMinutes));
      logged.mockRestore();
    },
  );

  it('removes the scheduler of a source that became invalid, instead of keeping the old interval', async () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const h = build([{ id: 'bad', intervalMinutes: 0 }], ['sap-pull:bad']);

    await h.scheduler.reconcile();

    expect(h.queue.removeJobScheduler).toHaveBeenCalledWith('sap-pull:bad');
  });
});

describe('SapPullScheduler triggers', () => {
  it('reconciles at application bootstrap', async () => {
    const h = build([{ id: 'a', intervalMinutes: 15 }]);

    await h.scheduler.onApplicationBootstrap();

    expect(h.queue.upsertJobScheduler).toHaveBeenCalledTimes(1);
  });

  it('reconciles on a source event', async () => {
    const h = build([{ id: 'a', intervalMinutes: 15 }]);

    await h.scheduler.onSourceChanged();

    expect(h.queue.upsertJobScheduler).toHaveBeenCalledTimes(1);
  });

  // Dispatched through a real EventEmitter2: an `@OnEvent([...])` array registers ONE event named
  // "a,b,c" that nobody emits, and only a real dispatch shows it.
  it.each([
    'sapIntegration.sapPullSource.created',
    'sapIntegration.sapPullSource.updated',
    'sapIntegration.sapPullSource.upserted',
    'sapIntegration.sapPullSource.deleted',
  ])('reconciles when %s is emitted on the real event bus', async (event) => {
    const h = build([{ id: 'a', intervalMinutes: 15 }]);
    const moduleRef = await Test.createTestingModule({
      imports: [EventEmitterModule.forRoot()],
      providers: [{ provide: SapPullScheduler, useValue: h.scheduler }],
    }).compile();
    await moduleRef.init();
    // init() runs onApplicationBootstrap, which reconciles once on its own.
    h.queue.upsertJobScheduler.mockClear();

    await moduleRef.get(EventEmitter2).emitAsync(event);

    expect(h.queue.upsertJobScheduler).toHaveBeenCalledTimes(1);
    await moduleRef.close();
  });

  it('does not reconcile on an event of another aggregate', async () => {
    const h = build([{ id: 'a', intervalMinutes: 15 }]);
    const moduleRef = await Test.createTestingModule({
      imports: [EventEmitterModule.forRoot()],
      providers: [{ provide: SapPullScheduler, useValue: h.scheduler }],
    }).compile();
    await moduleRef.init();
    // init() runs onApplicationBootstrap, which reconciles once on its own.
    h.queue.upsertJobScheduler.mockClear();

    await moduleRef.get(EventEmitter2).emitAsync('sapIntegration.sapPullRecord.created');

    expect(h.queue.upsertJobScheduler).not.toHaveBeenCalled();
    await moduleRef.close();
  });
});
