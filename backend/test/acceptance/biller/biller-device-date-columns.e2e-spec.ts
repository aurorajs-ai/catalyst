/**
 * E2E acceptance test — the `type: date` columns of `biller_device` are REAL Postgres `date`
 * columns, so a read hands the calculator a bare calendar day.
 *
 * The production defect this pins: `delivered_at` was a `timestamptz`, a read returned
 * `'2026-06-10 15:20:41+00'`, and `parseDate` inside
 * `biller-calendar-arithmetic.function.ts` rejected it with
 * `'…' is not a calendar date in YYYY-MM-DD format.`, stopping a billing run. Every unit fixture
 * in `billing-run` hands the calculators a bare day it wrote itself (`deliveredAt: '2020-03-01'`),
 * so the whole suite stayed green while production was broken — and would stay green if the column
 * regressed. Only a read through the REAL database can tell the two apart.
 *
 * What makes the assertion honest. `DateTypeHandler` declares no `format()` and no `sanitize()`
 * (`packages/core-back/src/modules/type-handlers/handlers/date.type-handler.ts`), and drizzle's
 * node-postgres session parses DATE, TIMESTAMP and TIMESTAMPTZ with `noop`
 * (`drizzle-orm/node-postgres/session.js`) — nothing between the wire and the handler's return
 * value reshapes a temporal column. The string asserted below is therefore Postgres's own
 * rendering of the column, and its shape is decided by the column's type. `createdAt` is the
 * control: a `timestamptz` in the SAME row, read through the SAME pipeline, which must NOT look
 * like a calendar day — without it, a driver that flattened every temporal column to `YYYY-MM-DD`
 * would keep this suite green for the wrong reason.
 *
 * Bootstrap recipe (real `AppModule`, real DB, real Drizzle connection), the `DRIZZLE_CONNECTION`
 * lookup and the stale-row sweep are taken verbatim from the sibling
 * `biller-billing-cycle.e2e-spec.ts` in this same directory. `biller_device` carries no foreign
 * key (its only constraint is the primary key), so a random `customerId`/`tariffId` is a valid
 * device for this suite's purposes.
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

import { BillerDeviceFeeModeEnum, BillerDeviceStatusEnum } from '@api/graphql';
import { billerCountWholeMonths } from '@app/biller/billing-run/shared';
import { BillerCreateDeviceHandler, BillerFindDeviceByIdHandler } from '@app/biller/device';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../../../src/app.module';

/** A bare calendar day — what a Postgres `date` column renders and what `parseDate` accepts. */
const CALENDAR_DAY = /^\d{4}-\d{2}-\d{2}$/;

describe('biller_device — type: date columns read back as calendar days (e2e)', () => {
  let app: INestApplication;
  let db: NodePgDatabase;
  let createHandler: BillerCreateDeviceHandler;
  let findByIdHandler: BillerFindDeviceByIdHandler;

  const handlerMeta = { timezone: 'UTC' };
  const deviceId = randomUUID();
  const deviceCode = `E2E-DATE-${randomUUID()}`;
  const deliveredAt = '2020-03-01';
  const deregisteredAt = '2024-11-30';

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    createHandler = app.get(BillerCreateDeviceHandler);
    findByIdHandler = app.get(BillerFindDeviceByIdHandler);

    // `deviceCode` is random per run, so a row orphaned by a killed process carries a code no
    // later run would recognise; the prefix is the only handle left on it. The age bound keeps the
    // sweep safe when another run is in flight against the same database — no live run's row is an
    // hour old, and no real device code starts with `E2E-DATE-`.
    await db.execute(
      sql`DELETE FROM biller_device WHERE code LIKE 'E2E-DATE-%' AND created_at < now() - interval '1 hour'`,
    );
  }, 60_000);

  afterAll(async () => {
    // `db` is unassigned if `app.init()` throws, and `app.close()` must still run.
    await db?.execute(sql`DELETE FROM biller_device WHERE id = ${deviceId}`);
    await app?.close();
  });

  it('writes a device and reads its date fields back as bare YYYY-MM-DD days', async () => {
    // Mutation this catches: `delivered_at` / `deregistered_at` back to a `timestamptz` COLUMN,
    // whose read renders '2020-03-01 00:00:00+00' — the exact string production choked on. What is
    // pinned is the column, not the drizzle declaration: with the column already `date`, flipping
    // the declaration alone to `timestamp(…, { withTimezone: true })` changes nothing here
    // (measured), because both `PgDateString` and `PgTimestampString` map to and from the driver by
    // identity and the session parses all three temporal OIDs with `noop`. The declaration reaches
    // this assertion only through the migration it generates.
    await createHandler.main(
      {
        id: deviceId,
        customerId: randomUUID(),
        code: deviceCode,
        tariffId: randomUUID(),
        feeMode: BillerDeviceFeeModeEnum.ANNUAL,
        status: BillerDeviceStatusEnum.ACTIVE,
        deliveredAt,
        deregisteredAt,
      },
      handlerMeta,
    );

    const device = await findByIdHandler.main(deviceId, undefined, handlerMeta);

    expect(device.deliveredAt).toMatch(CALENDAR_DAY);
    expect(device.deregisteredAt).toMatch(CALENDAR_DAY);
    // Equality, not just shape: a column that truncated or shifted the day would still match the
    // regex. `deliveredAt` is the first day of a month, so any negative offset also moves it.
    expect(device.deliveredAt).toBe(deliveredAt);
    expect(device.deregisteredAt).toBe(deregisteredAt);

    // Control — `created_at` IS a `timestamptz` in this same row, read through this same pipeline.
    // If it looked like a calendar day, the assertions above would be proving nothing about the
    // column type.
    expect(device.createdAt).not.toMatch(CALENDAR_DAY);
  });

  it('feeds the stored delivery day straight into the calculator arithmetic that rejected it', async () => {
    // `billerCountWholeMonths` is the caller whose `parseDate` threw
    // "is not a calendar date in YYYY-MM-DD format" and stopped the billing run. Reading the value
    // back and handing it over unmodified is the only way to prove the two ends agree.
    const device = await findByIdHandler.main(deviceId, undefined, handlerMeta);

    expect(() => billerCountWholeMonths(device.deliveredAt, '2020-06-01')).not.toThrow();
    expect(billerCountWholeMonths(device.deliveredAt, '2020-06-01')).toBe(3);
  });
});
