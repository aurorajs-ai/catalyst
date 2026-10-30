import { Logger } from '@nestjs/common';
import { QueueManagerLoadSweepWorker } from './queue-manager-load-sweep.worker.js';

describe('QueueManagerLoadSweepWorker', () => {
  it('runs one sweep per job', async () => {
    const sweep = { main: vi.fn().mockResolvedValue(undefined) };
    const worker = new QueueManagerLoadSweepWorker(sweep as never);

    await worker.process();

    expect(sweep.main).toHaveBeenCalledTimes(1);
  });

  it('lets a sweep failure fail the job instead of swallowing it', async () => {
    const sweep = { main: vi.fn().mockRejectedValue(new Error('boom')) };
    const worker = new QueueManagerLoadSweepWorker(sweep as never);

    await expect(worker.process()).rejects.toThrow('boom');
  });

  it('logs a failed job with its reason', () => {
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const worker = new QueueManagerLoadSweepWorker({ main: vi.fn() } as never);

    worker.onWorkerFailed({ id: '7' } as never, new Error('boom'));

    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0][0])).toContain('boom');
  });
});
