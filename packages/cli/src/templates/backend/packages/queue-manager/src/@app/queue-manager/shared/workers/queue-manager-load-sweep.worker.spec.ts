import { RequestContext, RequestContextEnvelopeMissingError } from '@aurorajs.dev/core-back';
import { Logger } from '@nestjs/common';
import { QueueManagerLoadSweepWorker } from './queue-manager-load-sweep.worker.js';

// What the real scheduler template writes: the system actor and a null correlation id per run.
const jobWithEnvelope = () =>
  ({ data: RequestContext.toScheduledJobData({}, 'queue-manager.load-sweep') }) as never;

describe('QueueManagerLoadSweepWorker', () => {
  it('runs one sweep per job', async () => {
    const sweep = { main: vi.fn().mockResolvedValue(undefined) };
    const worker = new QueueManagerLoadSweepWorker(sweep as never);

    await worker.process(jobWithEnvelope());

    expect(sweep.main).toHaveBeenCalledTimes(1);
  });

  it('runs the sweep inside the context of the job envelope, with a fresh id when it carries null', async () => {
    const observed: unknown[] = [];
    const sweep = {
      main: vi.fn().mockImplementation(async () => {
        observed.push({ actor: RequestContext.actor, correlationId: RequestContext.correlationId });
      }),
    };
    const worker = new QueueManagerLoadSweepWorker(sweep as never);

    await worker.process(jobWithEnvelope());
    await worker.process(jobWithEnvelope());

    expect(observed).toEqual([
      {
        actor: { kind: 'system', id: 'queue-manager.load-sweep' },
        correlationId: expect.any(String),
      },
      {
        actor: { kind: 'system', id: 'queue-manager.load-sweep' },
        correlationId: expect.any(String),
      },
    ]);
    const [first, second] = observed as { correlationId: string }[];
    expect(first.correlationId).not.toBe(second.correlationId);
  });

  it('rejects a job without envelope and runs no sweep', async () => {
    const sweep = { main: vi.fn() };
    const worker = new QueueManagerLoadSweepWorker(sweep as never);

    await expect(worker.process({ data: {} } as never)).rejects.toThrow(
      RequestContextEnvelopeMissingError,
    );

    expect(sweep.main).not.toHaveBeenCalled();
  });

  it('lets a sweep failure fail the job instead of swallowing it', async () => {
    const sweep = { main: vi.fn().mockRejectedValue(new Error('boom')) };
    const worker = new QueueManagerLoadSweepWorker(sweep as never);

    await expect(worker.process(jobWithEnvelope())).rejects.toThrow('boom');
  });

  it('logs a failed job with its reason', () => {
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const worker = new QueueManagerLoadSweepWorker({ main: vi.fn() } as never);

    worker.onWorkerFailed({ id: '7' } as never, new Error('boom'));

    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0][0])).toContain('boom');
  });
});
