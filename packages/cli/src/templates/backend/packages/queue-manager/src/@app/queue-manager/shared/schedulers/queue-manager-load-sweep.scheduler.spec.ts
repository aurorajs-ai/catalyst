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
      { name: 'load-sweep' },
    );
  });

  it('lets a Redis failure at bootstrap reach the caller instead of hiding it', async () => {
    const queue = { upsertJobScheduler: vi.fn().mockRejectedValue(new Error('redis down')) };
    const scheduler = new QueueManagerLoadSweepScheduler(queue as never);

    await expect(scheduler.onApplicationBootstrap()).rejects.toThrow('redis down');
  });
});
