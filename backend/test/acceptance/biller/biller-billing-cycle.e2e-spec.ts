/**
 * E2E acceptance test — biller billing-cycle master: create + paginate through the REAL
 * handlers, and the REAL Postgres unique index on `code` (`biller_billing_cycle_code`, see
 * `biller-drizzle-billing-cycle.schema.ts`). A mocked repository could not prove the
 * duplicate-code rejection: the claim under test is that the DATABASE, not application code,
 * refuses the second insert — `BillerCreateBillingCycleService` runs a plain
 * `repository.create()` with no uniqueness check of its own. The repository does carry one, but it
 * looks up the `id` only, so the duplicate below takes a fresh `id` on purpose: that is what lets
 * the insert reach the database and hit the `code` index. The raw pg error never reaches the
 * caller either — `DrizzleBaseRepository.mapUniqueConstraintError` turns SQLSTATE 23505 into a
 * `ConflictException` carrying `translation` + `params`, so that payload is what to assert, and
 * `params.field` is the column the violated index actually covers.
 *
 * Bootstrap recipe (real `AppModule`, real DB, real Drizzle connection) and the
 * `DRIZZLE_CONNECTION` pattern are taken verbatim from the sibling
 * `biller-billing-run-reservation-index.e2e-spec.ts` in this same directory.
 *
 * Jest + @Auth ESM limitation: `AuroraHubConsumerAdapter` is mocked BEFORE any import — same mock
 * every full-AppModule e2e in this repo carries. Calling handlers directly via DI (not through
 * supertest) never crosses a guard, so no auth/permission setup is needed here either.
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

import {
  BillerCreateBillingCycleHandler,
  BillerPaginateBillingCyclesHandler,
} from '@app/biller/billing-cycle';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { ConflictException, INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../../../src/app.module';

describe('biller_billing_cycle — create + paginate + unique code index (e2e)', () => {
  let app: INestApplication;
  let db: NodePgDatabase;
  let createHandler: BillerCreateBillingCycleHandler;
  let paginateHandler: BillerPaginateBillingCyclesHandler;

  const handlerMeta = { timezone: 'UTC' };
  // Fits varchar(8): 'E2E' + 5 uppercase hex chars, unique per run.
  const testCode = `E2E${randomUUID().replace(/-/g, '').slice(0, 5).toUpperCase()}`;
  const cycleId = randomUUID();

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    createHandler = app.get(BillerCreateBillingCycleHandler);
    paginateHandler = app.get(BillerPaginateBillingCyclesHandler);

    // `testCode` is random per run, so a row orphaned by a killed process carries a code no later
    // run would recognise; the prefix is the only handle left on it. The age bound is what keeps
    // that sweep safe: this is a master table operators edit, and another run may be in flight
    // against the same database — neither a real `E2E…` code nor a live run's row is an hour old.
    await db.execute(
      sql`DELETE FROM biller_billing_cycle WHERE code LIKE 'E2E%' AND created_at < now() - interval '1 hour'`,
    );
  }, 60_000);

  afterAll(async () => {
    // `db` is unassigned if `app.init()` throws, and `app.close()` must still run.
    await db?.execute(sql`DELETE FROM biller_billing_cycle WHERE code = ${testCode}`);
    await app?.close();
  });

  it('creates a billing cycle and lists it back through paginated read', async () => {
    const created = await createHandler.main(
      { id: cycleId, code: testCode, name: 'E2E billing cycle', isActive: true },
      handlerMeta,
    );

    expect(created).toMatchObject({ id: cycleId, code: testCode });

    const page = await paginateHandler.main(
      { where: { code: { eq: testCode } } },
      undefined,
      handlerMeta,
    );

    // The length matters as much as the membership: the table holds other cycles, so `toContain`
    // alone still passes when the `where` is dropped and every row comes back.
    expect(page.rows).toHaveLength(1);
    expect(page.rows.map((row) => row.id)).toContain(cycleId);
  });

  it('rejects a second billing cycle created with the same code — the Postgres unique index, not application logic', async () => {
    // Mutation this catches: a dropped or renamed `biller_billing_cycle_code` index — either way
    // the second insert would succeed instead of being rejected. The assertion reads `params`
    // rather than the message, because `field`/`value` are parsed from the `detail` of the REAL
    // pg violation: they also fail if the index moves to a different column.
    let rejection: unknown;

    try {
      await createHandler.main(
        { id: randomUUID(), code: testCode, name: 'Duplicate E2E cycle', isActive: true },
        handlerMeta,
      );
    } catch (error) {
      rejection = error;
    }

    expect(rejection).toBeInstanceOf(ConflictException);
    expect((rejection as ConflictException).getResponse()).toMatchObject({
      statusCode: 409,
      translation: 'Errors.UniqueConstraint',
      params: { field: 'code', value: testCode },
    });
  });
});
