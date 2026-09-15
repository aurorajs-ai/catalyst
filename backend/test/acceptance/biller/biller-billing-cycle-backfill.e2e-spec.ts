/**
 * E2E acceptance test — fixes the CONTRACT of the billing-cycle backfill (step 4) in
 * `20260914212920_add-biller-billing-cycle-master/migration.sql` against regression. That
 * migration already ran against this database and dropped its source columns
 * (`biller_customer.billing_cycle`, `biller_billing_run.cycle`), so the "before" state it
 * operated on no longer exists to re-run against; this test replays the identical `UPDATE ...
 * COALESCE(...)` pattern against a temp table it creates itself, instead of the migration.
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
import type { Pool, PoolClient } from 'pg';
import { AppModule } from '../../../src/app.module';

describe('biller_billing_cycle backfill contract — COALESCE(matching code, GENERAL) (e2e)', () => {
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
    c01Id = c01Rows[0]!.id;
    generalId = generalRows[0]!.id;

    // A TEMP TABLE lives on ONE Postgres session; `db` is backed by a pg.Pool, so its `.execute()`
    // may run each statement on a different pooled connection. Pin one connection for the whole
    // temp-table lifecycle instead.
    const pool = (db as unknown as { $client: Pool }).$client;
    client = await pool.connect();
  }, 60_000);

  afterAll(async () => {
    client.release();
    await app?.close();
  });

  it('maps a known code to its cycle, and an unknown or NULL code to GENERAL', async () => {
    const knownId = randomUUID();
    const unknownId = randomUUID();
    const nullId = randomUUID();

    await client.query(`
      CREATE TEMP TABLE biller_customer_backfill_probe (
        id uuid PRIMARY KEY,
        billing_cycle varchar(8),
        billing_cycle_id uuid
      )
    `);

    try {
      await client.query(
        `INSERT INTO biller_customer_backfill_probe (id, billing_cycle, billing_cycle_id) VALUES
          ($1, 'C01', NULL), ($2, 'NOPE', NULL), ($3, NULL, NULL)`,
        [knownId, unknownId, nullId],
      );

      // Copied verbatim from migration.sql's step-4 UPDATE, only the table/column names adapted.
      await client.query(`
        UPDATE biller_customer_backfill_probe AS c
        SET billing_cycle_id = COALESCE(
          (SELECT bc.id FROM biller_billing_cycle AS bc WHERE bc.code = c.billing_cycle),
          (SELECT bc.id FROM biller_billing_cycle AS bc WHERE bc.code = 'GENERAL')
        )
        WHERE c.billing_cycle_id IS NULL
      `);

      const { rows } = await client.query<{ id: string; billing_cycle_id: string }>(
        `SELECT id, billing_cycle_id FROM biller_customer_backfill_probe ORDER BY id`,
      );

      const byId = new Map(rows.map((row) => [row.id, row.billing_cycle_id]));
      expect(byId.get(knownId)).toBe(c01Id);
      expect(byId.get(unknownId)).toBe(generalId);
      expect(byId.get(nullId)).toBe(generalId);
    } finally {
      // Explicit DROP: this client goes back into the pool's live rotation, not to the OS — a
      // leftover TEMP TABLE would collide with the next run reusing this same connection.
      await client.query('DROP TABLE biller_customer_backfill_probe');
    }
  });
});
