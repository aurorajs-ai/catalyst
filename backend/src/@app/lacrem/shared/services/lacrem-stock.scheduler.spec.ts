// TDD RED phase (F3 correctness fix) — the previous version of this scheduler wrapped
// the ENTIRE syncStock() call (~45 min: 3 retries x 15 min backoff, see
// LacremShipmentSyncService) inside a single `db.transaction(...)` guarding a
// `pg_try_advisory_xact_lock`. That held a Postgres transaction — and its pooled
// connection — idle-in-transaction for ~45 minutes just to guard mutual exclusion:
// a connection-pool exhaustion / replication-lag / vacuum-bloat risk that defeats the
// point of using a transaction-scoped lock for non-transactional work.
//
// This spec pins the fixed contract: a SESSION-level advisory lock
// (`pg_try_advisory_lock` / `pg_advisory_unlock`, NOT the `_xact_` variant) acquired on
// a DEDICATED `pg` client checked out via `db.$client.connect()` (Drizzle's escape
// hatch to the underlying `pg.Pool`, see DrizzleConfigModule.forRoot). The lock
// acquisition is a short, un-transacted decision; `syncStock()` then runs OUTSIDE any
// transaction wrapper while the session-level lock (held by that same dedicated
// client) still guarantees mutual exclusion; the client is unlocked + released in a
// `finally`, including on the failure path.
import { DRIZZLE_CONNECTION, RequestContext } from '@aurorajs.dev/core-back';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';

import { LacremShipmentSyncService } from './lacrem-shipment-sync.service.js';
import { LacremStockScheduler } from './lacrem-stock.scheduler.js';

describe('LacremStockScheduler', () => {
  let scheduler: LacremStockScheduler;
  let client: { query: Mock; release: Mock };
  let db: { $client: { connect: Mock } };
  let syncService: { syncStock: Mock };

  const ORIGINAL_ENABLED = process.env['LACREM_SCHEDULER_ENABLED'];
  afterEach(() => {
    if (ORIGINAL_ENABLED === undefined) {
      delete process.env['LACREM_SCHEDULER_ENABLED'];
    } else {
      process.env['LACREM_SCHEDULER_ENABLED'] = ORIGINAL_ENABLED;
    }
  });

  const buildModule = async (options: { lockAcquired?: boolean } = {}): Promise<void> => {
    const lockAcquired = options.lockAcquired !== false;

    client = {
      query: vi.fn().mockResolvedValue({ rows: [{ acquired: lockAcquired }] }),
      release: vi.fn(),
    };
    db = { $client: { connect: vi.fn().mockResolvedValue(client) } };
    syncService = { syncStock: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LacremStockScheduler,
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: LacremShipmentSyncService, useValue: syncService },
      ],
    }).compile();

    scheduler = module.get(LacremStockScheduler);
  };

  describe('Scenario: LACREM_SCHEDULER_ENABLED is not "true"', () => {
    it('skips entirely — never checks out a client, never calls syncStock', async () => {
      delete process.env['LACREM_SCHEDULER_ENABLED'];
      await buildModule();

      await scheduler.run();

      expect(db.$client.connect).not.toHaveBeenCalled();
      expect(syncService.syncStock).not.toHaveBeenCalled();
    });
  });

  describe('Scenario: request context', () => {
    it('runs under its declared system actor when called with no context open', async () => {
      process.env['LACREM_SCHEDULER_ENABLED'] = 'true';
      await buildModule({ lockAcquired: true });
      const observed: unknown[] = [];
      syncService.syncStock.mockImplementation(async () => {
        observed.push({
          actor: RequestContext.actor,
          tenants: [...RequestContext.tenants],
          correlationId: RequestContext.correlationId,
        });
      });

      await scheduler.run();
      await scheduler.run();

      expect(observed).toEqual([
        {
          actor: { kind: 'system', id: 'lacrem.stock-sync' },
          tenants: [],
          correlationId: expect.any(String),
        },
        {
          actor: { kind: 'system', id: 'lacrem.stock-sync' },
          tenants: [],
          correlationId: expect.any(String),
        },
      ]);
      const [first, second] = observed as { correlationId: string }[];
      expect(first.correlationId).not.toBe(second.correlationId);
    });
  });

  describe('Scenario: advisory lock acquired — mutual exclusion preserved WITHOUT a long-lived transaction', () => {
    it('acquires a SESSION-level lock on a dedicated client, runs syncStock outside any transaction, then unlocks + releases', async () => {
      process.env['LACREM_SCHEDULER_ENABLED'] = 'true';
      await buildModule({ lockAcquired: true });

      await scheduler.run();

      expect(db.$client.connect).toHaveBeenCalledTimes(1);
      // Exactly 2 raw queries on the dedicated client: lock, then unlock. No BEGIN/COMMIT,
      // no transaction wrapper — the long syncStock() work never sits inside a transaction.
      expect(client.query).toHaveBeenCalledTimes(2);

      const [lockSql, lockParams] = client.query.mock.calls[0];
      expect(lockSql).toEqual(expect.stringContaining('pg_try_advisory_lock'));
      // NOT the transaction-scoped variant — that was the bug.
      expect(lockSql).not.toEqual(expect.stringContaining('pg_try_advisory_xact_lock'));
      expect(lockParams).toEqual([expect.any(Number)]);

      expect(syncService.syncStock).toHaveBeenCalledTimes(1);

      // Ordering: lock -> syncStock -> unlock -> release.
      const lockOrder = client.query.mock.invocationCallOrder[0];
      const syncOrder = syncService.syncStock.mock.invocationCallOrder[0];
      const [unlockSql] = client.query.mock.calls[1];
      const unlockOrder = client.query.mock.invocationCallOrder[1];
      const releaseOrder = client.release.mock.invocationCallOrder[0];

      expect(unlockSql).toEqual(expect.stringContaining('pg_advisory_unlock'));
      expect(lockOrder).toBeLessThan(syncOrder);
      expect(syncOrder).toBeLessThan(unlockOrder);
      expect(unlockOrder).toBeLessThan(releaseOrder);

      expect(client.release).toHaveBeenCalledTimes(1);
    });
  });

  describe('Scenario: another instance holds the advisory lock', () => {
    it('does NOT call syncStock, does NOT attempt to unlock a lock it never held, but still releases the client', async () => {
      process.env['LACREM_SCHEDULER_ENABLED'] = 'true';
      await buildModule({ lockAcquired: false });

      await scheduler.run();

      expect(syncService.syncStock).not.toHaveBeenCalled();
      // Only the lock-acquisition SELECT ran.
      expect(client.query).toHaveBeenCalledTimes(1);
      expect(client.release).toHaveBeenCalledTimes(1);
    });
  });

  describe('Scenario: syncStock throws mid-way', () => {
    it('still unlocks and releases the client in a finally, then re-throws', async () => {
      process.env['LACREM_SCHEDULER_ENABLED'] = 'true';
      await buildModule({ lockAcquired: true });
      const boom = new Error('sap datasphere unreachable');
      syncService.syncStock.mockRejectedValue(boom);

      await expect(scheduler.run()).rejects.toThrow(boom);

      expect(client.query).toHaveBeenCalledTimes(2); // lock + unlock, even on failure
      expect(client.query.mock.calls[1][0]).toEqual(expect.stringContaining('pg_advisory_unlock'));
      expect(client.release).toHaveBeenCalledTimes(1);
    });
  });

  describe('Scenario: the unlock query itself throws', () => {
    it('destroys the connection (release WITH the error) instead of pooling a client that may still hold the session lock', async () => {
      process.env['LACREM_SCHEDULER_ENABLED'] = 'true';
      await buildModule({ lockAcquired: true });
      const unlockBoom = new Error('connection reset while unlocking');
      client.query
        .mockResolvedValueOnce({ rows: [{ acquired: true }] }) // lock
        .mockRejectedValueOnce(unlockBoom); // unlock

      await expect(scheduler.run()).rejects.toThrow(unlockBoom);

      expect(client.query).toHaveBeenCalledTimes(2);
      expect(client.release).toHaveBeenCalledTimes(1);
      // Destructive release: `pg.PoolClient.release(err)` tells the pool to
      // DESTROY the client instead of returning it healthy — a healthy-looking
      // pooled client here would silently still hold the advisory lock.
      const releaseArg = client.release.mock.calls[0][0];
      expect(releaseArg).toBeTruthy();
      expect(releaseArg).toBe(unlockBoom);
    });
  });

  describe('Scenario: BOTH syncStock() and the unlock query throw', () => {
    it('surfaces the ORIGINAL syncStock error (not the unlock error) and still destroys the connection', async () => {
      process.env['LACREM_SCHEDULER_ENABLED'] = 'true';
      await buildModule({ lockAcquired: true });
      const syncBoom = new Error('sap datasphere unreachable');
      const unlockBoom = new Error('connection reset while unlocking');
      syncService.syncStock.mockRejectedValue(syncBoom);
      client.query
        .mockResolvedValueOnce({ rows: [{ acquired: true }] }) // lock
        .mockRejectedValueOnce(unlockBoom); // unlock

      // The root cause (syncStock's failure) must win — a naive `finally { throw }`
      // shape would let the LATER unlock error silently replace it.
      await expect(scheduler.run()).rejects.toThrow(syncBoom);

      // Still destroys the connection: the unlock failed too, so the session may
      // still hold the advisory lock.
      expect(client.release).toHaveBeenCalledTimes(1);
      expect(client.release.mock.calls[0][0]).toBe(unlockBoom);
    });
  });

  describe('Scenario: two concurrent syncStock() calls — second is turned away without holding a long transaction', () => {
    it('the second call sees lockAcquired=false and returns immediately while the first "holds" the lock', async () => {
      process.env['LACREM_SCHEDULER_ENABLED'] = 'true';

      const firstClient = { query: vi.fn(), release: vi.fn() };
      const secondClient = { query: vi.fn(), release: vi.fn() };
      db = {
        $client: {
          connect: vi.fn().mockResolvedValueOnce(firstClient).mockResolvedValueOnce(secondClient),
        },
      };

      let resolveLock!: (value: { rows: Array<{ acquired: boolean }> }) => void;
      const lockCalled = new Promise<void>((resolveCalled) => {
        firstClient.query
          // First call (the lock SELECT) hangs until we let it resolve — simulates the
          // long in-flight sync holding the session lock.
          .mockImplementationOnce(() => {
            resolveCalled();
            return new Promise((resolve) => {
              resolveLock = resolve;
            });
          })
          // Any subsequent call (the unlock, once syncStock resolves) settles immediately.
          .mockResolvedValue({ rows: [] });
      });
      // Second client sees the lock refused — never blocks on the first client's hang.
      secondClient.query.mockResolvedValue({ rows: [{ acquired: false }] });

      syncService = { syncStock: vi.fn().mockResolvedValue(undefined) };
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          LacremStockScheduler,
          { provide: DRIZZLE_CONNECTION, useValue: db },
          { provide: LacremShipmentSyncService, useValue: syncService },
        ],
      }).compile();
      scheduler = module.get(LacremStockScheduler);

      const firstRun = scheduler.run();
      await lockCalled;

      const secondRun = scheduler.run();
      await secondRun;

      // Second caller was turned away without ever calling syncStock and without
      // blocking on the first caller's long-held session lock.
      expect(secondClient.query).toHaveBeenCalledTimes(1);
      expect(secondClient.release).toHaveBeenCalledTimes(1);

      resolveLock({ rows: [{ acquired: true }] });
      await firstRun;
      expect(syncService.syncStock).toHaveBeenCalledTimes(1);
    });
  });
});
