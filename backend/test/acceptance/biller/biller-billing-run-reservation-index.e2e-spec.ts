/**
 * E2E acceptance test — the REAL Postgres composite unique index over (`reserved_period`,
 * `billing_cycle_id`) on `biller_billing_run` (design D1/D3, task 5.3). A mocked repository cannot
 * reproduce this: the claim under test is that the DATABASE, not application code, rejects the
 * duplicate under a race — exactly what a mock would have to fake rather than prove.
 *
 * Bootstrap recipe (real `AppModule`, real DB, real Drizzle connection) and the `DRIZZLE_CONNECTION`
 * + `db.execute(sql\`...\`)` pattern for raw SQL against a real database are taken verbatim from
 * `oauth-bootstrap-seeder-idempotency.e2e-spec.ts` — no auth/JWT setup is needed here, since this
 * suite calls no protected endpoint and no handler; it only needs the real Drizzle connection the
 * fully-booted `AppModule` wires up.
 *
 * Every row this suite creates uses a period ('9999xx') and a fresh random `billing_cycle_id` no
 * real launch would ever use, and is deleted in a `finally`/`afterAll` — `biller_billing_run` has
 * no FK to the cycle master (`avoidConstraint: true`), so an arbitrary UUID is a valid
 * `billing_cycle_id` for this test's purposes.
 *
 * Jest + @Auth ESM limitation: `AuroraHubConsumerAdapter` is mocked BEFORE any import — same mock
 * every full-AppModule e2e in this repo carries.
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
import { AppModule } from '../../../src/app.module';

/** Postgres error shape for a unique-violation (SQLSTATE 23505). */
interface PgUniqueViolationError {
  code: string;
  constraint?: string;
}

/**
 * `NodePgSession.prepareQuery` wraps every driver error in a `DrizzleQueryError`, whose real `pg`
 * error — the one carrying `.code`/`.constraint` — sits at `.cause` (drizzle-orm 1.0.0-rc.4,
 * `drizzle-orm/errors.cjs`). Unwrap one level before reading either field.
 */
function pgErrorOf(error: unknown): PgUniqueViolationError | undefined {
  const candidate = (error as { cause?: unknown })?.cause ?? error;
  return typeof candidate === 'object' && candidate !== null && 'code' in candidate
    ? (candidate as PgUniqueViolationError)
    : undefined;
}

function isUniqueViolation(error: unknown): boolean {
  return pgErrorOf(error)?.code === '23505';
}

async function insertRun(
  db: NodePgDatabase,
  id: string,
  period: string,
  billingCycleId: string,
  reservedPeriod: string | null,
  state: string,
): Promise<void> {
  await db.execute(sql`
    INSERT INTO biller_billing_run
      (id, period, billing_cycle_id, reserved_period, state, launched_by_account_id, parameters)
    VALUES (${id}, ${period}, ${billingCycleId}, ${reservedPeriod}, ${state}, ${randomUUID()}, '{}'::jsonb)
  `);
}

describe('biller_billing_run — composite unique index on (reserved_period, billing_cycle_id) (e2e)', () => {
  let app: INestApplication;
  let db: NodePgDatabase;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
  }, 60_000);

  afterAll(async () => {
    await app?.close();
  });

  it('lets exactly one of two concurrent inserts for the same free period+cycle succeed', async () => {
    // Mutation this catches: a missing or dropped index, or one declared NULLS NOT DISTINCT
    // instead of the default (D3) — either way both inserts would succeed, or the wrong
    // constraint would be the one reported.
    const period = '999901';
    const billingCycleId = randomUUID();
    const runIdA = randomUUID();
    const runIdB = randomUUID();

    try {
      const results = await Promise.allSettled([
        insertRun(db, runIdA, period, billingCycleId, period, 'CREATED'),
        insertRun(db, runIdB, period, billingCycleId, period, 'CREATED'),
      ]);

      const fulfilled = results.filter((result) => result.status === 'fulfilled');
      const rejected = results.filter((result) => result.status === 'rejected');

      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);

      const rejection = (rejected[0] as PromiseRejectedResult).reason;
      expect(isUniqueViolation(rejection)).toBe(true);
      expect(pgErrorOf(rejection)?.constraint).toBe(
        'biller_billing_run_reserved_period_billing_cycle_id',
      );

      const { rows } = await db.execute(
        sql`SELECT id FROM biller_billing_run WHERE period = ${period}`,
      );
      expect(rows).toHaveLength(1);
    } finally {
      await db.execute(sql`DELETE FROM biller_billing_run WHERE id IN (${runIdA}, ${runIdB})`);
    }
  });

  it('lets two RELEASED runs of the same period+cycle coexist — NULLS DISTINCT (D3)', async () => {
    // Mutation this catches: `NULLS NOT DISTINCT` on the index — it would collapse every
    // released (reserved_period = NULL) run of a pair into one collision, making a month billable
    // only once in the whole history instead of once AT A TIME.
    const period = '999902';
    const billingCycleId = randomUUID();
    const runIdA = randomUUID();
    const runIdB = randomUUID();

    try {
      await insertRun(db, runIdA, period, billingCycleId, null, 'CANCELLED');
      await insertRun(db, runIdB, period, billingCycleId, null, 'FAILED');

      const { rows } = await db.execute(
        sql`SELECT id FROM biller_billing_run WHERE period = ${period}`,
      );
      expect(rows).toHaveLength(2);
    } finally {
      await db.execute(sql`DELETE FROM biller_billing_run WHERE id IN (${runIdA}, ${runIdB})`);
    }
  });
});
