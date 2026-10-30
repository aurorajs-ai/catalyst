/**
 * E2E — hourly and daily occupancy history of the queue load snapshots (design D5).
 *
 * The roll-up is hand-written SQL on the generated repository (`date_trunc` plus a two-level
 * max), which the Query DSL cannot express, so it can only be proven against Postgres. The suite
 * boots the real `AppModule`, inserts snapshot rows for queue names of its own and reads them
 * back through the repository method. Rows are deleted in `afterAll`.
 */

import { QueueManagerDrizzleQueueLoadSnapshotRepository } from '@app/queue-manager/queue-load-snapshot/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AppModule } from '../../../src/app.module.js';

const BUCKET_MS = 300_000;
const NOW = new Date('2026-01-16T10:20:00.000Z');

describe('queue load history — hourly and daily roll-up (e2e)', () => {
  let app: INestApplication;
  let db: NodePgDatabase;
  let repository: QueueManagerDrizzleQueueLoadSnapshotRepository;
  let tmpKeysDir: string;

  const RUN = randomUUID().slice(0, 8);
  const HOURLY_QUEUE = `e2e-load-hourly-${RUN}`;
  const GAP_QUEUE = `e2e-load-gap-${RUN}`;
  const NO_WORKERS_QUEUE = `e2e-load-no-workers-${RUN}`;
  const DAILY_QUEUE = `e2e-load-daily-${RUN}`;
  const WINDOW_QUEUE = `e2e-load-window-${RUN}`;
  const DST_QUEUE = `e2e-load-dst-${RUN}`;

  interface RowInput {
    queueName: string;
    start: string;
    busyMs: number;
    capacityMs?: number;
  }

  const insertRow = async ({ queueName, start, busyMs, capacityMs = BUCKET_MS }: RowInput) => {
    const bucketStart = new Date(start);
    const bucketEnd = new Date(bucketStart.getTime() + BUCKET_MS);
    const slots = capacityMs === 0 ? 0 : 1;
    await db.execute(sql`
      INSERT INTO queue_manager_queue_load_snapshot (
        id, queue_name, bucket_start, bucket_end, completed_jobs, failed_jobs,
        completed_busy_ms, failed_busy_ms, queue_wait_ms, retried_jobs, retry_attempts,
        stalled_jobs, has_possible_retention_loss, waiting_jobs, prioritized_jobs, active_jobs,
        delayed_jobs, waiting_children_jobs, paused_jobs, retained_completed_jobs,
        retained_failed_jobs, is_paused, concurrency, workers, slots, capacity_ms, created_at
      ) VALUES (
        ${randomUUID()}, ${queueName}, ${bucketStart.toISOString()}::timestamptz,
        ${bucketEnd.toISOString()}::timestamptz, 0, 0, ${busyMs}, 0, 0, 0, 0, 0, false, 0, 0, 0,
        0, 0, 0, 0, 0, false, 1, ${slots}, ${slots}, ${capacityMs}, NOW()
      )
    `);
  };

  /** The 12 five-minute rows of the clock hour starting at `hourStart`, `busyMs` in total. */
  const insertHour = async (
    queueName: string,
    hourStart: string,
    totalBusyMs: number,
    capacityMs = BUCKET_MS,
  ) => {
    for (let index = 0; index < 12; index++) {
      const start = new Date(new Date(hourStart).getTime() + index * BUCKET_MS).toISOString();
      await insertRow({ queueName, start, busyMs: totalBusyMs / 12, capacityMs });
    }
  };

  const history = async (
    resolution: 'HOUR' | 'DAY',
    timezone: string,
    queueName: string,
    { now = NOW, days = 30 }: { now?: Date; days?: number } = {},
  ) => {
    const rows = await repository.getOccupancyHistory({ now, days, resolution, timezone });
    return rows.filter((row) => row.queueName === queueName);
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-queue-load-history-keys-'));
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

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    repository = moduleRef.get(QueueManagerDrizzleQueueLoadSnapshotRepository, { strict: false });

    // 1800 s of busy time over 3600 s of one slot: 50 %
    await insertHour(HOURLY_QUEUE, '2026-01-15T10:00:00.000Z', 1_800_000);
    // Hours 10 and 12 have rows, hour 11 has none (application stopped)
    await insertHour(GAP_QUEUE, '2026-01-15T10:00:00.000Z', 1_800_000);
    await insertHour(GAP_QUEUE, '2026-01-15T12:00:00.000Z', 3_600_000);
    // An hour of rows with no workers: capacity 0, so nothing to divide by
    await insertHour(NO_WORKERS_QUEUE, '2026-01-15T13:00:00.000Z', 0, 0);
    // Hourly ratios 0.5, 0.9 and 0.2 (23:00Z is already 16 Jan in Madrid, UTC+1 in winter)
    await insertHour(DAILY_QUEUE, '2026-01-15T10:00:00.000Z', 1_800_000);
    await insertHour(DAILY_QUEUE, '2026-01-15T12:00:00.000Z', 3_240_000);
    await insertHour(DAILY_QUEUE, '2026-01-15T23:00:00.000Z', 720_000);
    // One row at :30 of every hour from 14 Jan 00:00Z to NOW, so a window that starts mid-hour
    // would show a partial first hour
    for (let hour = 0; hour < 59; hour++) {
      const start = new Date(Date.UTC(2026, 0, 14, hour, 30)).toISOString();
      await insertRow({ queueName: WINDOW_QUEUE, start, busyMs: BUCKET_MS / 2 });
    }
    // Madrid leaves summer time on 25 Oct 2026 (CEST +2 to CET +1): 26 Oct local midnight is
    // 25 Oct 23:00Z, while 25 Oct itself starts at 24 Oct 22:00Z.
    for (const start of [
      '2026-10-24T21:30:00.000Z', // 24 Oct 23:30 CEST: before the window
      '2026-10-24T22:30:00.000Z', // 25 Oct 00:30 CEST: first local day of the window
      '2026-10-25T23:30:00.000Z', // 26 Oct 00:30 CET: second local day
    ]) {
      await insertRow({ queueName: DST_QUEUE, start, busyMs: BUCKET_MS / 2 });
    }
  });

  afterAll(async () => {
    await db.execute(
      sql`DELETE FROM queue_manager_queue_load_snapshot WHERE queue_name LIKE ${`e2e-load-%-${RUN}`}`,
    );
    await app?.close();
    if (tmpKeysDir) rmSync(tmpKeysDir, { recursive: true, force: true });
  });

  it('yields one hourly point: sum of busy time over sum of capacity of the hour', async () => {
    const points = await history('HOUR', 'UTC', HOURLY_QUEUE);

    expect(points).toEqual([
      { queueName: HOURLY_QUEUE, at: '2026-01-15T10:00:00.000Z', occupancy: 0.5 },
    ]);
  });

  it('yields no point for an hour without rows', async () => {
    const points = await history('HOUR', 'UTC', GAP_QUEUE);

    expect(points.map((point) => point.at)).toEqual([
      '2026-01-15T10:00:00.000Z',
      '2026-01-15T12:00:00.000Z',
    ]);
  });

  it('yields a null occupancy for an hour of only no-workers rows, without dividing by zero', async () => {
    const points = await history('HOUR', 'UTC', NO_WORKERS_QUEUE);

    expect(points).toEqual([
      { queueName: NO_WORKERS_QUEUE, at: '2026-01-15T13:00:00.000Z', occupancy: null },
    ]);
  });

  it('daily point is the PEAK hourly ratio of the day, never the average', async () => {
    const points = await history('DAY', 'UTC', DAILY_QUEUE);

    expect(points).toHaveLength(1);
    expect(points[0].at).toBe('2026-01-15T00:00:00.000Z');
    expect(points[0].occupancy).toBeCloseTo(0.9, 10);
  });

  it('draws the day boundary in the request timezone', async () => {
    const points = await history('DAY', 'Europe/Madrid', DAILY_QUEUE);

    expect(points.map((point) => point.at)).toEqual([
      '2026-01-14T23:00:00.000Z', // 15 Jan 00:00 Madrid: hours 10 and 12
      '2026-01-15T23:00:00.000Z', // 16 Jan 00:00 Madrid: hour 23Z
    ]);
    expect(points[0].occupancy).toBeCloseTo(0.9, 10);
    expect(points[1].occupancy).toBeCloseTo(0.2, 10);
  });

  it('1 day yields at most 24 hourly points: the current hour back 23 hours, no partial hour', async () => {
    // NOW is 10:20Z on 16 Jan, so the window starts at 11:00Z on 15 Jan; the 10:30Z row of
    // 15 Jan falls before it
    const points = await history('HOUR', 'UTC', WINDOW_QUEUE, { days: 1 });

    expect(points).toHaveLength(24);
    expect(points[0].at).toBe('2026-01-15T11:00:00.000Z');
    expect(points[23].at).toBe('2026-01-16T10:00:00.000Z');
  });

  it('2 daily periods are the current local day and the one before it, nothing earlier', async () => {
    const points = await history('DAY', 'UTC', WINDOW_QUEUE, { days: 2 });

    expect(points.map((point) => point.at)).toEqual([
      '2026-01-15T00:00:00.000Z',
      '2026-01-16T00:00:00.000Z',
    ]);
  });

  it('daily window starts at the local midnight N - 1 days back, across a DST change', async () => {
    // now is 26 Oct in Madrid: 2 daily periods are 25 Oct (a 25 hour day) and 26 Oct
    const now = new Date('2026-10-26T10:00:00.000Z');
    const points = await history('DAY', 'Europe/Madrid', DST_QUEUE, { now, days: 2 });

    expect(points.map((point) => point.at)).toEqual([
      '2026-10-24T22:00:00.000Z',
      '2026-10-25T23:00:00.000Z',
    ]);
  });

  it('does not read the timezone as SQL: a hostile value is rejected, not executed', async () => {
    await expect(history('DAY', `UTC'; DROP TABLE iam_account; --`, DAILY_QUEUE)).rejects.toThrow(
      /Failed query/,
    );

    const [{ count }] = (
      await db.execute<{ count: string }>(sql`SELECT count(*) AS count FROM iam_account`)
    ).rows;
    expect(Number(count)).toBeGreaterThanOrEqual(0);
  });
});
