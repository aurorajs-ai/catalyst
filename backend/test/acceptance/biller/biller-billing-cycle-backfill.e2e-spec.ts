/**
 * E2E acceptance test — the billing-cycle backfill (step 4) of
 * `20260914212920_add-biller-billing-cycle-master/migration.sql`, guarded against regression.
 *
 * The test neither re-runs the migration nor copies its SQL. It READS each backfill statement out
 * of `migration.sql` and executes it against a probe table it creates itself. That indirection is
 * the whole point: editing the real statement turns this test red, whereas a copied one would stay
 * green. Re-running the migration is not an option — it already ran against this database and
 * dropped its own source columns (`biller_customer.billing_cycle`, `biller_billing_run.cycle`), so
 * the "before" state it operated on no longer exists. The file is still live for any fresh
 * deployment, which is what makes guarding it worth a test.
 *
 * Bootstrap recipe (real `AppModule`, `DRIZZLE_CONNECTION`) taken from the sibling
 * `biller-billing-run-reservation-index.e2e-spec.ts` in this same directory.
 *
 * Jest + @Auth ESM limitation: `AuroraHubConsumerAdapter` is mocked BEFORE any import — same mock
 * every full-AppModule e2e in this repo carries. Without it the `jwks-rsa` -> `jose` chain reaches
 * jest as untransformed ESM and the whole suite fails to run.
 */

// Mock ESM-importing module BEFORE imports (jwks-rsa ESM blocker — project memory).
jest.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter',
  () => ({
    AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
      getPassportOptions() {
        return { jwtFromRequest: () => null, secretOrKey: 'mock' };
      }
      validate(): Promise<Record<string, never>> {
        return Promise.resolve({});
      }
    },
  }),
);

import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Pool, PoolClient } from 'pg';
import { AppModule } from '../../../src/app.module';

const MIGRATION_SQL = join(
  __dirname,
  '../../../src/database/migrations/drizzle',
  '20260914212920_add-biller-billing-cycle-master',
  'migration.sql',
);

/** Name the probe table takes in place of the real one each statement updates. */
const PROBE_TABLE = 'billing_cycle_backfill_probe';

/**
 * Lifts ONE statement out of the migration and retargets it at the probe table.
 *
 * `--> statement-breakpoint` is drizzle-kit's own delimiter, so splitting on it yields exactly one
 * statement per chunk. The table name alone does not identify the statement — `biller_billing_run`
 * is updated twice in this migration, here and in the later `reserved_period` backfill — so the
 * assigned column is part of the selector. Anything but a single match throws: a migration
 * restructured out from under this test must fail loudly, never silently match the wrong statement.
 */
function backfillStatementFor(table: string, assignedColumn: string): string {
  const matches = readFileSync(MIGRATION_SQL, 'utf8')
    .split('--> statement-breakpoint')
    .filter(
      (chunk) =>
        new RegExp(`UPDATE\\s+"${table}"\\s+AS\\s`).test(chunk) &&
        new RegExp(`SET\\s+"${assignedColumn}"\\s*=`).test(chunk),
    );

  if (matches.length !== 1) {
    throw new Error(
      `Expected exactly 1 statement updating "${table}"."${assignedColumn}" in ${MIGRATION_SQL}, found ${matches.length}`,
    );
  }

  return matches[0]!.replaceAll(`"${table}"`, PROBE_TABLE);
}

/** The code a backfill statement falls back to for orphans, read out of the statement itself. */
function fallbackCodeOf(statement: string): string {
  // Two subqueries compare `bc.code`; only the fallback one compares it against a literal.
  const match = /WHERE\s+bc\.code\s*=\s*'([^']+)'/.exec(statement);

  if (!match) {
    throw new Error(`No literal fallback code in the statement lifted from ${MIGRATION_SQL}`);
  }

  return match[1]!;
}

/** The codes step 2 of the same migration creates in the master table. */
function codesCreatedByTheMaster(): string[] {
  const inserts = readFileSync(MIGRATION_SQL, 'utf8')
    .split('--> statement-breakpoint')
    .filter((chunk) => /INSERT\s+INTO\s+"biller_billing_cycle"/.test(chunk));

  if (inserts.length !== 1) {
    throw new Error(
      `Expected exactly 1 INSERT into "biller_billing_cycle" in ${MIGRATION_SQL}, found ${inserts.length}`,
    );
  }

  // Row shape: ('<id>', '<code>', '<name>', <is_active>).
  return [...inserts[0]!.matchAll(/\(\s*'[^']*'\s*,\s*'([^']*)'/g)].map((row) => row[1]!);
}

describe('biller_billing_cycle backfill — the real step-4 statements of the migration (e2e)', () => {
  let app: INestApplication;
  let db: NodePgDatabase;
  let client: PoolClient;
  let c01Id: string;
  let generalId: string;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });

    const { rows: c01Rows } = await db.execute<{ id: string }>(
      sql`SELECT id FROM biller_billing_cycle WHERE code = 'C01'`,
    );
    const { rows: generalRows } = await db.execute<{ id: string }>(
      sql`SELECT id FROM biller_billing_cycle WHERE code = 'GENERAL'`,
    );

    // Assert before dereferencing: `BillerBillingCycleSeeder` recreates both rows during
    // `app.init()`, so an absent one means its seed no longer declares that code. A named
    // expectation reports that; `rows[0]!.id` would only report a `TypeError`.
    expect(c01Rows).toHaveLength(1);
    expect(generalRows).toHaveLength(1);

    c01Id = c01Rows[0]!.id;
    generalId = generalRows[0]!.id;

    // A TEMP TABLE lives on ONE Postgres session; `db` is backed by a pg.Pool, so its `.execute()`
    // may run each statement on a different pooled connection. Pin one connection for the whole
    // temp-table lifecycle instead.
    const pool = (db as unknown as { $client: Pool }).$client;
    client = await pool.connect();
  }, 60_000);

  afterAll(async () => {
    // Both calls are optional: a failure in `beforeAll` leaves `client` unassigned, and `app` must
    // still be closed. Release before closing — `DrizzleConfigModule.onApplicationShutdown` ends
    // the pool, and `pool.end()` waits on every borrowed client.
    client?.release();
    await app?.close();
  });

  /**
   * Seeds a probe table with one row per given code, runs the migration's own statement over it,
   * and returns the resulting cycle id of each row, in the order the codes were given.
   */
  async function runBackfill(
    sourceColumn: string,
    statement: string,
    codes: (string | null)[],
  ): Promise<(string | undefined)[]> {
    const ids = codes.map(() => randomUUID());

    await client.query(
      `CREATE TEMP TABLE ${PROBE_TABLE} (
        id uuid PRIMARY KEY,
        ${sourceColumn} varchar(8),
        billing_cycle_id uuid
      )`,
    );

    try {
      await client.query(
        `INSERT INTO ${PROBE_TABLE} (id, ${sourceColumn}, billing_cycle_id)
         SELECT id, code, NULL FROM UNNEST($1::uuid[], $2::varchar[]) AS seed(id, code)`,
        [ids, codes],
      );

      await client.query(statement);

      const { rows } = await client.query<{ id: string; billing_cycle_id: string }>(
        `SELECT id, billing_cycle_id FROM ${PROBE_TABLE}`,
      );

      const byId = new Map<string, string>();
      for (const row of rows) byId.set(row.id, row.billing_cycle_id);

      return ids.map((id) => byId.get(id));
    } finally {
      // Explicit DROP: this client goes back into the pool's live rotation, not to the OS — a
      // leftover TEMP TABLE would collide with the next run reusing this same connection.
      await client.query(`DROP TABLE ${PROBE_TABLE}`);
    }
  }

  it('maps the customer side: a known code to its cycle, an unknown, empty or NULL code to GENERAL', async () => {
    const statement = backfillStatementFor('biller_customer', 'billing_cycle_id');

    // The empty string is covered because step 4's own comment names it: it is not NULL, so it
    // reaches the subquery, matches no `code`, and only then falls through to GENERAL.
    const [known, unknown, empty, absent] = await runBackfill('billing_cycle', statement, [
      'C01',
      'NOPE',
      '',
      null,
    ]);

    expect(known).toBe(c01Id);
    expect(unknown).toBe(generalId);
    expect(empty).toBe(generalId);
    expect(absent).toBe(generalId);
  });

  it('maps the run side: a known code to its cycle, an unknown or NULL code to GENERAL', async () => {
    const statement = backfillStatementFor('biller_billing_run', 'billing_cycle_id');

    const [known, unknown, absent] = await runBackfill('cycle', statement, ['C01', 'NOPE', null]);

    expect(known).toBe(c01Id);
    expect(unknown).toBe(generalId);
    expect(absent).toBe(generalId);
  });

  it('falls back to a code step 2 of the same migration actually creates', () => {
    // The two tests above resolve ids against the LIVE master, so they stay green if step 2 stops
    // creating the fallback row. On a fresh deployment that break is fatal and silent here: step 4
    // would match nothing, every orphan would keep a NULL, and step 5's `SET NOT NULL` would abort
    // the migration. The precondition lives in the same file, so assert it from the same file.
    const created = codesCreatedByTheMaster();

    expect(created).toContain(
      fallbackCodeOf(backfillStatementFor('biller_customer', 'billing_cycle_id')),
    );
    expect(created).toContain(
      fallbackCodeOf(backfillStatementFor('biller_billing_run', 'billing_cycle_id')),
    );
  });
});
