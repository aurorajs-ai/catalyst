import { RequestContext } from '@aurorajs.dev/core-back';
import { QueueManagerLoadSweepScheduler } from './queue-manager-load-sweep.scheduler.js';

describe('QueueManagerLoadSweepScheduler', () => {
  it('upserts the single 5-minute cron scheduler on bootstrap', async () => {
    const queue = { upsertJobScheduler: vi.fn().mockResolvedValue(undefined) };
    const scheduler = new QueueManagerLoadSweepScheduler(queue as never);

    await scheduler.onApplicationBootstrap();

    expect(queue.upsertJobScheduler).toHaveBeenCalledTimes(1);
    expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
      'queue-manager:load-sweep',
      { pattern: '*/5 * * * *' },
      { name: 'load-sweep', data: { __requestContext: expect.any(Object) } },
    );
  });

  it('declares the load-sweep system actor, also when registered inside a request context', async () => {
    const queue = { upsertJobScheduler: vi.fn().mockResolvedValue(undefined) };
    const scheduler = new QueueManagerLoadSweepScheduler(queue as never);

    await RequestContext.run(
      {
        correlationId: 'corr-request',
        actor: { kind: 'account', id: 'some-account' },
        impersonatedBy: null,
        tenants: ['t1'],
      },
      () => scheduler.onApplicationBootstrap(),
    );

    expect(queue.upsertJobScheduler.mock.calls[0][2].data).toEqual({
      __requestContext: {
        correlationId: null,
        actor: { kind: 'system', id: 'queue-manager.load-sweep' },
        impersonatedBy: null,
        tenants: [],
      },
    });
  });

  it('lets a Redis failure at bootstrap reach the caller instead of hiding it', async () => {
    const queue = { upsertJobScheduler: vi.fn().mockRejectedValue(new Error('redis down')) };
    const scheduler = new QueueManagerLoadSweepScheduler(queue as never);

    await expect(scheduler.onApplicationBootstrap()).rejects.toThrow('redis down');
  });
});
