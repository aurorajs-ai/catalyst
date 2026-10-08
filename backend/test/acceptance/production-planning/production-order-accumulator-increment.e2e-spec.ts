/**
 * E2E acceptance test — atomic, null-safe accumulator increments on the production order lot
 * (position) and campaign (header) repositories, plus the event repository's locked read, per
 * `openspec/changes/event-edit-cascade-recompute/design.md` D3 and tasks 2.1 / 2.3.
 *
 * Strategy: boot the full `AppModule` (real DB, real Drizzle) like the fixture capability suites
 * and exercise the repositories directly. Rows are seeded by raw SQL with this run's own ids and
 * removed in `afterAll` (events, then positions, then headers): the dev database is shared with
 * other worktrees.
 *
 * "No write issued" is observed through the row's `xmin` system column, which changes on ANY
 * UPDATE of the row — even one that rewrites identical values.
 */
import { ProductionPlanningDrizzleProductionOrderHeaderRepository } from '@app/production-planning/production-order-header/infrastructure/drizzle/production-planning-drizzle-production-order-header.repository.js';
import { ProductionPlanningDrizzleProductionOrderPositionEventRepository } from '@app/production-planning/production-order-position-event/infrastructure/drizzle/production-planning-drizzle-production-order-position-event.repository.js';
import { ProductionPlanningDrizzleProductionOrderPositionRepository } from '@app/production-planning/production-order-position/infrastructure/drizzle/production-planning-drizzle-production-order-position.repository.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AppModule } from '../../../src/app.module.js';

type Row = Record<string, unknown>;

const ROLLBACK = new Error('rollback on purpose');

const HEADER_IDS = {
  nullTotals: randomUUID(),
  multi: randomUUID(),
  noop: randomUUID(),
  tx: randomUUID(),
};
const POSITION_IDS = {
  nullTotals: randomUUID(),
  multi: randomUUID(),
  noop: randomUUID(),
  tx: randomUUID(),
};
const EVENT_IDS = { read: randomUUID(), lock: randomUUID() };

describe('production-planning — accumulator increments and locked event read (e2e)', () => {
  let moduleRef: TestingModule;
  let db: NodePgDatabase;
  let tmpKeysDir: string;
  let positionRepository: ProductionPlanningDrizzleProductionOrderPositionRepository;
  let headerRepository: ProductionPlanningDrizzleProductionOrderHeaderRepository;
  let eventRepository: ProductionPlanningDrizzleProductionOrderPositionEventRepository;

  const rows = async (query: ReturnType<typeof sql>): Promise<Row[]> =>
    (await db.execute<Row>(query)).rows;

  const totalsOf = async (table: string, id: string) =>
    (
      await rows(sql`SELECT total_duration AS "totalDuration", total_weight AS "totalWeight",
        total_processed_weight AS "totalProcessedWeight", xmin::text AS xmin
        FROM ${sql.identifier(table)} WHERE id = ${id}`)
    )[0];

  async function seedHeader(id: string, totals: Partial<Record<string, number>> = {}) {
    await db.execute(sql`INSERT INTO production_planning_production_order_header
      (id, production_center_id, product_id, status, total_duration, total_weight, total_processed_weight, created_at)
      VALUES (${id}, ${randomUUID()}, ${randomUUID()}, 'PENDING', ${totals.totalDuration ?? null},
        ${totals.totalWeight ?? null}, ${totals.totalProcessedWeight ?? null}, NOW())`);
  }

  async function seedPosition(
    id: string,
    headerId: string,
    totals: Partial<Record<string, number>> = {},
  ) {
    await db.execute(sql`INSERT INTO production_planning_production_order_position
      (id, production_order_header_id, status, total_duration, total_weight, total_processed_weight, created_at)
      VALUES (${id}, ${headerId}, 'PENDING', ${totals.totalDuration ?? null},
        ${totals.totalWeight ?? null}, ${totals.totalProcessedWeight ?? null}, NOW())`);
  }

  async function seedEvent(id: string, positionId: string, totalDuration: number) {
    await db.execute(sql`INSERT INTO production_planning_production_order_position_event
      (id, production_order_position_id, status, process_id, total_duration, created_at)
      VALUES (${id}, ${positionId}, 'DONE', ${randomUUID()}, ${totalDuration}, NOW())`);
  }

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-accumulator-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    const publicKeyPath = join(tmpKeysDir, 'oauth-public.key');
    writeFileSync(privateKeyPath, privateKey);
    writeFileSync(publicKeyPath, publicKey);
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;
    process.env.OAUTH_PUBLIC_KEY_PATH = publicKeyPath;

    moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    await moduleRef.createNestApplication().init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    positionRepository = moduleRef.get(ProductionPlanningDrizzleProductionOrderPositionRepository, {
      strict: false,
    });
    headerRepository = moduleRef.get(ProductionPlanningDrizzleProductionOrderHeaderRepository, {
      strict: false,
    });
    eventRepository = moduleRef.get(
      ProductionPlanningDrizzleProductionOrderPositionEventRepository,
      {
        strict: false,
      },
    );

    // null accumulators on the `nullTotals` pair, populated ones elsewhere
    await seedHeader(HEADER_IDS.nullTotals);
    await seedHeader(HEADER_IDS.multi, {
      totalDuration: 100,
      totalWeight: 1000,
      totalProcessedWeight: 500,
    });
    await seedHeader(HEADER_IDS.noop, { totalDuration: 7, totalWeight: 70 });
    await seedHeader(HEADER_IDS.tx, { totalDuration: 10, totalWeight: 20 });
    await seedPosition(POSITION_IDS.nullTotals, HEADER_IDS.nullTotals);
    await seedPosition(POSITION_IDS.multi, HEADER_IDS.multi, {
      totalDuration: 100,
      totalWeight: 1000,
      totalProcessedWeight: 500,
    });
    await seedPosition(POSITION_IDS.noop, HEADER_IDS.noop, { totalDuration: 7, totalWeight: 70 });
    await seedPosition(POSITION_IDS.tx, HEADER_IDS.tx, { totalDuration: 10, totalWeight: 20 });
    await seedEvent(EVENT_IDS.read, POSITION_IDS.noop, 5);
    await seedEvent(EVENT_IDS.lock, POSITION_IDS.noop, 6);
  }, 120_000);

  afterAll(async () => {
    if (db) {
      await db.execute(sql`DELETE FROM production_planning_production_order_position_event
        WHERE id IN (${EVENT_IDS.read}, ${EVENT_IDS.lock})`);
      for (const id of Object.values(POSITION_IDS)) {
        await db.execute(
          sql`DELETE FROM production_planning_production_order_position WHERE id = ${id}`,
        );
      }
      for (const id of Object.values(HEADER_IDS)) {
        await db.execute(
          sql`DELETE FROM production_planning_production_order_header WHERE id = ${id}`,
        );
      }
    }
    await moduleRef?.close();
    if (tmpKeysDir) rmSync(tmpKeysDir, { recursive: true, force: true });
    delete process.env.OAUTH_STRATEGY;
  });

  describe.each([
    {
      label: 'position',
      table: 'production_planning_production_order_position',
      ids: POSITION_IDS,
      repository: () => positionRepository,
    },
    {
      label: 'header',
      table: 'production_planning_production_order_header',
      ids: HEADER_IDS,
      repository: () => headerRepository,
    },
  ])('$label repository incrementAccumulators', ({ table, ids, repository }) => {
    test('a null accumulator plus a delta equals the delta (COALESCE)', async () => {
      await repository().incrementAccumulators(ids.nullTotals, { totalDuration: 42 });

      const row = await totalsOf(table, ids.nullTotals);
      expect(row.totalDuration).toBe(42);
      expect(row.totalWeight).toBeNull();
      expect(row.totalProcessedWeight).toBeNull();
    });

    test('several columns move together, negative deltas included', async () => {
      await repository().incrementAccumulators(ids.multi, {
        totalDuration: 30,
        totalWeight: -250,
        totalProcessedWeight: 125,
      });

      const row = await totalsOf(table, ids.multi);
      expect(row.totalDuration).toBe(130);
      expect(row.totalWeight).toBe(750);
      expect(row.totalProcessedWeight).toBe(625);
    });

    test('an empty map and zero deltas issue no write', async () => {
      const before = await totalsOf(table, ids.noop);

      await repository().incrementAccumulators(ids.noop, {});
      await repository().incrementAccumulators(ids.noop, { totalDuration: 0, totalWeight: 0 });

      expect(await totalsOf(table, ids.noop)).toEqual(before);
    });

    test('a zero delta alongside a real one only moves the real column', async () => {
      await repository().incrementAccumulators(ids.noop, { totalDuration: 0, totalWeight: 5 });

      const row = await totalsOf(table, ids.noop);
      expect(row.totalDuration).toBe(7);
      expect(row.totalWeight).toBe(75);
    });

    test('a write inside a transaction that rolls back leaves the row unchanged', async () => {
      const before = await totalsOf(table, ids.tx);
      let seenInsideTransaction: Row | undefined;

      await expect(
        db.transaction(async (tx) => {
          await repository().incrementAccumulators(
            ids.tx,
            { totalDuration: 99, totalWeight: 99 },
            { transaction: tx },
          );
          seenInsideTransaction = (
            await tx.execute<Row>(sql`SELECT total_duration AS "totalDuration",
              total_weight AS "totalWeight" FROM ${sql.identifier(table)} WHERE id = ${ids.tx}`)
          ).rows[0];
          throw ROLLBACK;
        }),
      ).rejects.toBe(ROLLBACK);

      // the increment joined the transaction (visible inside it) ...
      expect(seenInsideTransaction).toEqual({ totalDuration: 109, totalWeight: 119 });
      // ... and vanished with the rollback
      expect(await totalsOf(table, ids.tx)).toEqual(before);
    });
  });

  describe('event repository findByIdForUpdate', () => {
    test('returns the row, or undefined when it does not exist', async () => {
      const found = await db.transaction((tx) =>
        eventRepository.findByIdForUpdate(EVENT_IDS.read, { transaction: tx }),
      );
      const missing = await db.transaction((tx) =>
        eventRepository.findByIdForUpdate(randomUUID(), { transaction: tx }),
      );

      expect(found).toMatchObject({ id: EVENT_IDS.read, status: 'DONE', totalDuration: 5 });
      expect(missing).toBeUndefined();
    });

    test('joins the caller transaction: it sees an uncommitted change made earlier in it', async () => {
      let seen: { totalDuration?: number | null } | undefined;

      await expect(
        db.transaction(async (tx) => {
          await tx.execute(sql`UPDATE production_planning_production_order_position_event
            SET total_duration = 777 WHERE id = ${EVENT_IDS.read}`);
          seen = await eventRepository.findByIdForUpdate(EVENT_IDS.read, { transaction: tx });
          throw ROLLBACK;
        }),
      ).rejects.toBe(ROLLBACK);

      expect(seen?.totalDuration).toBe(777);
      const [after] = await rows(sql`SELECT total_duration AS "totalDuration"
        FROM production_planning_production_order_position_event WHERE id = ${EVENT_IDS.read}`);
      expect(after.totalDuration).toBe(5);
    });

    test('holds a row lock until the transaction ends (FOR UPDATE)', async () => {
      let lockAttemptCode: string | undefined;

      await expect(
        db.transaction(async (tx) => {
          await eventRepository.findByIdForUpdate(EVENT_IDS.lock, { transaction: tx });
          // another pooled connection cannot take the same row lock
          try {
            await db.execute(sql`SELECT id FROM production_planning_production_order_position_event
              WHERE id = ${EVENT_IDS.lock} FOR UPDATE NOWAIT`);
          } catch (error) {
            const cause =
              (error as { cause?: { code?: string } }).cause ?? (error as { code?: string });
            lockAttemptCode = (cause as { code?: string }).code;
          }
          throw ROLLBACK;
        }),
      ).rejects.toBe(ROLLBACK);

      expect(lockAttemptCode).toBe('55P03'); // lock_not_available
    });
  });
});
