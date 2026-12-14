/**
 * Unit tests for SapEventMeshScheduler.drainQueue().
 *
 * Strategy: direct instantiation with mock deps — do NOT use TestingModule, so this
 * unit test needs no real BullMQ/Redis connection (same pattern as sap-sync-worker.spec.ts).
 *
 * connectionId sourcing (D3): the scheduler reads SAP_CONNECTION_ID from
 * ConfigService once per drainQueue() tick and threads it into every pull()
 * call in the batch. No DB / SapConnection lookup is performed.
 */
import { RequestContext } from '@aurorajs.dev/core-back';
import { ConfigService } from '@nestjs/config';
import type { Mock } from 'vitest';
import { SapEventMeshConsumer } from './sap-event-mesh.consumer.js';
import { SapEventMeshScheduler } from './sap-event-mesh.scheduler.js';

describe('SapEventMeshScheduler', () => {
  let consumer: Pick<SapEventMeshConsumer, 'pull'> & { pull: Mock };
  let configService: { get: Mock };
  let scheduler: SapEventMeshScheduler;

  beforeEach(() => {
    vi.clearAllMocks();

    consumer = { pull: vi.fn() };
    configService = { get: vi.fn() };

    scheduler = new SapEventMeshScheduler(
      consumer as unknown as SapEventMeshConsumer,
      configService as unknown as ConfigService,
    );
  });

  // -------------------------------------------------------------------------
  // drain-a: connectionId resolved ONCE per tick regardless of message count
  // -------------------------------------------------------------------------

  it('(drain-a) reads SAP_CONNECTION_ID once per tick even when multiple messages are drained', async () => {
    configService.get.mockReturnValue('conn-1');
    // Two messages present, then queue empty.
    consumer.pull
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);

    await scheduler.drainQueue();

    expect(configService.get).toHaveBeenCalledWith('SAP_CONNECTION_ID');
    expect(configService.get).toHaveBeenCalledTimes(1);
    expect(consumer.pull).toHaveBeenCalledTimes(3);
    for (const call of consumer.pull.mock.calls) {
      expect(call[0]).toBe('conn-1');
    }
  });

  // -------------------------------------------------------------------------
  // context: the tick runs under its declared system actor, one correlation id per tick
  // -------------------------------------------------------------------------

  it('(context) runs each tick under its declared system actor when called with no context open', async () => {
    configService.get.mockReturnValue(null);
    const observed: unknown[] = [];
    consumer.pull.mockImplementation(async () => {
      observed.push({
        actor: RequestContext.actor,
        tenants: [...RequestContext.tenants],
        correlationId: RequestContext.correlationId,
      });
      return false;
    });

    await scheduler.drainQueue();
    await scheduler.drainQueue();

    expect(observed).toEqual([
      {
        actor: { kind: 'system', id: 'sap-integration.event-mesh-poll' },
        tenants: [],
        correlationId: expect.any(String),
      },
      {
        actor: { kind: 'system', id: 'sap-integration.event-mesh-poll' },
        tenants: [],
        correlationId: expect.any(String),
      },
    ]);
    const [first, second] = observed as { correlationId: string }[];
    expect(first.correlationId).not.toBe(second.correlationId);
  });

  // -------------------------------------------------------------------------
  // drain-b: SAP_CONNECTION_ID unset → null threaded into pull()
  // -------------------------------------------------------------------------

  it('(drain-b) SAP_CONNECTION_ID unset → threads null into every pull() call', async () => {
    configService.get.mockReturnValue(undefined);
    consumer.pull.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

    await scheduler.drainQueue();

    expect(consumer.pull).toHaveBeenCalledTimes(2);
    for (const call of consumer.pull.mock.calls) {
      expect(call[0]).toBeNull();
    }
  });

  // -------------------------------------------------------------------------
  // drain-c: pull() throw is swallowed — tick does not reject
  // -------------------------------------------------------------------------

  it('(drain-c) swallows a pull() throw — drainQueue() resolves without propagating', async () => {
    configService.get.mockReturnValue(null);
    consumer.pull.mockRejectedValue(new Error('network error'));

    await expect(scheduler.drainQueue()).resolves.toBeUndefined();
  });

  // -------------------------------------------------------------------------
  // drain-d: drain loop stops after the first pull() throw
  // -------------------------------------------------------------------------

  it('(drain-d) stops the drain loop after pull() throws — no further pull calls', async () => {
    configService.get.mockReturnValue(null);
    consumer.pull.mockRejectedValue(new Error('network error'));

    await scheduler.drainQueue();

    expect(consumer.pull).toHaveBeenCalledTimes(1);
  });
});
