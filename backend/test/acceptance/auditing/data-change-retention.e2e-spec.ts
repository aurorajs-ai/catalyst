/**
 * E2E — retention of the data-change audit log (change `add-transactional-data-auditing`, tasks
 * 8.1 and 8.4).
 *
 * Boots the real `AppModule` and proves: the seeded `auditing.retentionDays` survives a reboot of
 * its seeder with an operator value; the purge deletes the records older than the retention and
 * only those.
 *
 * FIXTURE ISOLATION. The suite owns the records it inserts (marked by a per-run correlation id) and
 * removes them in `afterAll`. The purge deletes EVERY record older than the retention, so the
 * records it ages are 400 days old against the default of 365: nothing real is that old.
 */
import { AuditingSeeder } from '@api/auditing/auditing.seeder.js';
import { AuditingDataChangeRetentionService } from '@app/auditing/data-change/shared/services/auditing-data-change-retention.service.js';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { bootAuditingApp, insertDataChange, type AuditingE2eApp } from './auditing-e2e.fixture.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const RUN_CORRELATION = `e2e-retention-${randomUUID()}`;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS);

describe('auditing data-change — retention (e2e)', () => {
  let e2e: AuditingE2eApp;

  const retentionValue = async () => {
    const { rows } = await e2e.db.execute<{ value: string | null }>(
      sql`SELECT value FROM tools_key_value WHERE key = 'auditing.retentionDays'`,
    );
    return rows[0]?.value;
  };

  const remainingIds = async () => {
    const { rows } = await e2e.db.execute<{ id: string }>(
      sql`SELECT id FROM auditing_data_change WHERE correlation_id = ${RUN_CORRELATION}`,
    );
    return rows.map((row) => row.id);
  };

  beforeAll(async () => {
    e2e = await bootAuditingApp();
  }, 60_000);

  afterAll(async () => {
    if (!e2e) return;
    try {
      await e2e.db.execute(
        sql`DELETE FROM auditing_data_change WHERE correlation_id = ${RUN_CORRELATION}`,
      );
      await e2e.db.execute(
        sql`UPDATE tools_key_value SET value = '365' WHERE key = 'auditing.retentionDays'`,
      );
    } finally {
      await e2e.close();
    }
  }, 30_000);

  it('seeds auditing.retentionDays as 365 and keeps an operator value across a reboot of the seeder', async () => {
    expect(await retentionValue()).toBe('365');

    await e2e.db.execute(
      sql`UPDATE tools_key_value SET value = '700' WHERE key = 'auditing.retentionDays'`,
    );
    await e2e.app.get(AuditingSeeder).onApplicationBootstrap();

    expect(await retentionValue()).toBe('700');

    await e2e.db.execute(
      sql`UPDATE tools_key_value SET value = '365' WHERE key = 'auditing.retentionDays'`,
    );
  });

  it('purges the records older than the retention and keeps the newer ones', async () => {
    const expired = [
      await insertDataChange(e2e.db, { correlationId: RUN_CORRELATION, createdAt: daysAgo(400) }),
      await insertDataChange(e2e.db, { correlationId: RUN_CORRELATION, createdAt: daysAgo(366) }),
    ];
    const kept = [
      await insertDataChange(e2e.db, { correlationId: RUN_CORRELATION, createdAt: daysAgo(364) }),
      await insertDataChange(e2e.db, { correlationId: RUN_CORRELATION, createdAt: daysAgo(1) }),
      await insertDataChange(e2e.db, { correlationId: RUN_CORRELATION }),
    ];

    const deleted = await e2e.app.get(AuditingDataChangeRetentionService).purge();

    expect(deleted).toBeGreaterThanOrEqual(expired.length);
    const remaining = await remainingIds();
    expect(remaining.sort()).toEqual([...kept].sort());
    expect(remaining).not.toEqual(expect.arrayContaining(expired));
  });
});
