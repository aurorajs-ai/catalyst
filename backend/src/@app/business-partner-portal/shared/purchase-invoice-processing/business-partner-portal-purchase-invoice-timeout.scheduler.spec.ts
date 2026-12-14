import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import { RequestContext } from '@aurorajs.dev/core-back';
import { Logger } from '@nestjs/common';
import { BusinessPartnerPortalPurchaseInvoiceTimeoutScheduler } from './business-partner-portal-purchase-invoice-timeout.scheduler.js';

describe('BusinessPartnerPortalPurchaseInvoiceTimeoutScheduler', () => {
  const NOW = new Date('2026-10-24T10:00:00.000Z');
  const STATE_IDS: Record<string, string> = {
    RECEIVED: 'id-received',
    EXTENDING: 'id-extending',
    PROCESSING: 'id-processing',
    EXTRACTED: 'id-extracted',
  };

  // Every collaborator call lands here, in order, so "inside the lock" is a real position.
  const calls: string[] = [];
  let lockAcquired: boolean;
  let stuck: { id: string; stateId: string }[];

  const tx = { execute: vi.fn() };
  const db = { transaction: vi.fn() };
  const keyValueConfig = { getKeyValue: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const getInvoicesService = { main: vi.fn() };
  const stateMover = { moveToIfIn: vi.fn() };
  const processingProducer = { enqueue: vi.fn() };

  let scheduler: BusinessPartnerPortalPurchaseInvoiceTimeoutScheduler;

  beforeEach(() => {
    calls.length = 0;
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);

    lockAcquired = true;
    stuck = [];
    keyValueConfig.getKeyValue.mockImplementation(async () => {
      calls.push('read-key');
      return 30;
    });
    stateReader.findStateByCode.mockImplementation(
      async (_type: string, _field: string, code: string) => ({
        id: STATE_IDS[code],
        code,
      }),
    );
    tx.execute.mockImplementation(async () => {
      calls.push('lock');
      return { rows: [{ acquired: lockAcquired }] };
    });
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) => {
      calls.push('transaction:start');
      const result = await callback(tx);
      calls.push('transaction:end');
      return result;
    });
    getInvoicesService.main.mockImplementation(async () => {
      calls.push('read-invoices');
      return stuck;
    });
    stateMover.moveToIfIn.mockImplementation(async (id: string) => {
      calls.push(`timeout:${id}`);
      return { invoice: {}, state: {} };
    });
    processingProducer.enqueue.mockImplementation(async (id: string) => {
      calls.push(`enqueue:${id}`);
    });

    scheduler = new BusinessPartnerPortalPurchaseInvoiceTimeoutScheduler(
      db as never,
      keyValueConfig as never,
      stateReader as never,
      getInvoicesService as never,
      stateMover as never,
      processingProducer as never,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs hourly, in UTC, under its own name', () => {
    const options = Reflect.getMetadata('SCHEDULE_CRON_OPTIONS', scheduler.run);

    expect(options).toMatchObject({
      cronTime: '0 * * * *',
      name: 'business-partner-portal-purchase-invoice-timeout',
      timeZone: 'UTC',
    });
  });

  it('runs under its declared system actor when called with no context open', async () => {
    const observed: unknown[] = [];
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) => {
      observed.push({
        actor: RequestContext.actor,
        tenants: [...RequestContext.tenants],
        correlationId: RequestContext.correlationId,
      });
      return callback(tx);
    });

    await scheduler.run();
    await scheduler.run();

    expect(observed).toEqual([
      {
        actor: { kind: 'system', id: 'business-partner-portal.purchase-invoice-timeout' },
        tenants: [],
        correlationId: expect.any(String),
      },
      {
        actor: { kind: 'system', id: 'business-partner-portal.purchase-invoice-timeout' },
        tenants: [],
        correlationId: expect.any(String),
      },
    ]);
    const [first, second] = observed as { correlationId: string }[];
    expect(first.correlationId).not.toBe(second.correlationId);
  });

  describe('the lock', () => {
    it('acts on nothing when another instance holds the advisory lock: no key read, no invoice read, no move, no job', async () => {
      lockAcquired = false;

      await scheduler.run();

      expect(calls).toEqual(['transaction:start', 'lock', 'transaction:end']);
      expect(keyValueConfig.getKeyValue).not.toHaveBeenCalled();
      expect(stateMover.moveToIfIn).not.toHaveBeenCalled();
      expect(processingProducer.enqueue).not.toHaveBeenCalled();
    });

    it('reads the invoices on the transaction that holds the lock: no second pooled connection', async () => {
      await scheduler.run();

      for (const [, , handlerMeta] of getInvoicesService.main.mock.calls) {
        expect(handlerMeta).toEqual({ repositoryOptions: { transaction: tx } });
      }
    });
  });

  describe('the timeout', () => {
    it('is read from the key on every pass: a value changed between two passes applies to the next', async () => {
      await scheduler.run();
      keyValueConfig.getKeyValue.mockResolvedValue(15);
      await scheduler.run();

      expect(keyValueConfig.getKeyValue).toHaveBeenCalledTimes(2);
      expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith(
        BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_PROCESSING_TIMEOUT_MINUTES,
      );
      const threshold = (pass: number) =>
        JSON.stringify(getInvoicesService.main.mock.calls[pass * 2][0]);
      expect(threshold(0)).toContain('2026-10-24T09:30:00.000Z');
      expect(threshold(1)).toContain('2026-10-24T09:45:00.000Z');
    });

    it('is 60 minutes when the key has no value', async () => {
      keyValueConfig.getKeyValue.mockResolvedValue(null);

      await scheduler.run();

      expect(JSON.stringify(getInvoicesService.main.mock.calls[0][0])).toContain(
        '2026-10-24T09:00:00.000Z',
      );
    });
  });

  describe('invoices stuck in RECEIVED, EXTENDING or PROCESSING', () => {
    beforeEach(() => {
      stuck = [
        { id: 'a', stateId: STATE_IDS.RECEIVED },
        { id: 'b', stateId: STATE_IDS.EXTENDING },
        { id: 'c', stateId: STATE_IDS.PROCESSING },
      ];
      getInvoicesService.main.mockImplementation(async (query: { where: object }) => {
        calls.push('read-invoices');
        const wantsExtracted = JSON.stringify(query).includes(STATE_IDS.EXTRACTED);

        return wantsExtracted ? [] : stuck;
      });
    });

    it('are asked for by state and last write older than the timeout, and nothing else', async () => {
      await scheduler.run();

      expect(getInvoicesService.main.mock.calls[0][0]).toEqual({
        where: {
          and: [
            {
              stateId: {
                in: [STATE_IDS.RECEIVED, STATE_IDS.EXTENDING, STATE_IDS.PROCESSING],
              },
            },
            { updatedAt: { lt: '2026-10-24T09:30:00.000Z' } },
          ],
        },
      });
    });

    it('each one moves to ERROR holding exactly TIMEOUT (replacing any other issue) from its own state, which the mover re-reads under lock', async () => {
      await scheduler.run();

      expect(stateMover.moveToIfIn.mock.calls).toEqual([
        ['a', 'RECEIVED', 'ERROR', { invoiceChanges: { issues: ['TIMEOUT'] } }],
        ['b', 'EXTENDING', 'ERROR', { invoiceChanges: { issues: ['TIMEOUT'] } }],
        ['c', 'PROCESSING', 'ERROR', { invoiceChanges: { issues: ['TIMEOUT'] } }],
      ]);
      expect(processingProducer.enqueue).not.toHaveBeenCalled();
    });

    it('leaves an invoice that left its state meanwhile alone: the mover answers null and the sweep goes on', async () => {
      stateMover.moveToIfIn.mockResolvedValueOnce(null);

      await scheduler.run();

      expect(stateMover.moveToIfIn).toHaveBeenCalledTimes(3);
    });

    it('logs a failing invoice and still handles the next one', async () => {
      stateMover.moveToIfIn.mockRejectedValueOnce(new Error('edge rejected'));

      await scheduler.run();

      expect(Logger.prototype.error).toHaveBeenCalledWith(
        expect.stringContaining('Purchase invoice a stuck in RECEIVED'),
      );
      expect(stateMover.moveToIfIn).toHaveBeenCalledTimes(3);
    });
  });

  describe('invoices waiting in EXTRACTED', () => {
    beforeEach(() => {
      getInvoicesService.main.mockImplementation(async (query: object) =>
        JSON.stringify(query).includes(STATE_IDS.EXTRACTED)
          ? [
              { id: 'x', stateId: STATE_IDS.EXTRACTED },
              { id: 'y', stateId: STATE_IDS.EXTRACTED },
            ]
          : [],
      );
    });

    it('are asked for by state and last write older than the timeout', async () => {
      await scheduler.run();

      expect(getInvoicesService.main.mock.calls[1][0]).toEqual({
        where: {
          and: [
            { stateId: { eq: STATE_IDS.EXTRACTED } },
            { updatedAt: { lt: '2026-10-24T09:30:00.000Z' } },
          ],
        },
      });
    });

    it('get their processing job enqueued again and are not moved', async () => {
      await scheduler.run();

      expect(processingProducer.enqueue.mock.calls).toEqual([['x'], ['y']]);
      expect(stateMover.moveToIfIn).not.toHaveBeenCalled();
    });
  });

  it('never asks for SENT nor any other state: only the four states of the flow are looked up', async () => {
    await scheduler.run();

    expect(stateReader.findStateByCode.mock.calls.map(([, , code]) => code).sort()).toEqual([
      'EXTENDING',
      'EXTRACTED',
      'PROCESSING',
      'RECEIVED',
    ]);
  });
});
