/**
 * E2E — retention of the HTTP communication log (change `add-http-communication-monitoring`, task
 * 5.5).
 *
 * Boots the real `AppModule` and proves: `auditing.httpCommunication.retentionDays` is seeded as
 * NUMBER 30 and keeps an operator value across a reboot of its seeder; the purge deletes the records
 * older than the retention and only those, also with `AUDITING_HTTP_COMMUNICATION_ENABLED=false`.
 *
 * FIXTURE ISOLATION. The suite owns the records it inserts (marked by a per-run correlation id) and
 * removes them in `afterAll`. The purge deletes EVERY record older than the retention, so the
 * records it ages are 31 days old against the default of 30.
 */
import { AuditingSeeder } from '@api/auditing/auditing.seeder.js';
import { AuditingHttpCommunicationRetentionService } from '@app/auditing/http-communication/index.js';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import {
  bootAuditingApp,
  insertHttpCommunication,
  type AuditingE2eApp,
} from './auditing-e2e.fixture.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const KEY = 'auditing.httpCommunication.retentionDays';
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS);

describe.each([
  ['the default switch', {}],
  ['AUDITING_HTTP_COMMUNICATION_ENABLED=false', { AUDITING_HTTP_COMMUNICATION_ENABLED: 'false' }],
])('auditing http-communication — retention with %s (e2e)', (_label, env) => {
  let e2e: AuditingE2eApp;
  const correlationId = `e2e-http-retention-${randomUUID()}`;

  const keyRow = async () => {
    const { rows } = await e2e.db.execute<{ value: string | null; type: string }>(
      sql`SELECT value, type FROM tools_key_value WHERE key = ${KEY}`,
    );
    return rows[0];
  };

  const remainingIds = async () => {
    const { rows } = await e2e.db.execute<{ id: string }>(
      sql`SELECT id FROM auditing_http_communication WHERE correlation_id = ${correlationId}`,
    );
    return rows.map((row) => row.id);
  };

  beforeAll(async () => {
    e2e = await bootAuditingApp(env);
  }, 60_000);

  afterAll(async () => {
    if (!e2e) return;
    try {
      await e2e.db.execute(
        sql`DELETE FROM auditing_http_communication WHERE correlation_id = ${correlationId}`,
      );
      await e2e.db.execute(sql`UPDATE tools_key_value SET value = '30' WHERE key = ${KEY}`);
    } finally {
      await e2e.close();
    }
  }, 30_000);

  it('seeds the key as NUMBER 30 and keeps an operator value across a reboot of the seeder', async () => {
    expect(await keyRow()).toEqual({ value: '30', type: 'NUMBER' });

    await e2e.db.execute(sql`UPDATE tools_key_value SET value = '7' WHERE key = ${KEY}`);
    await e2e.app.get(AuditingSeeder).onApplicationBootstrap();

    expect((await keyRow())?.value).toBe('7');

    await e2e.db.execute(sql`UPDATE tools_key_value SET value = '30' WHERE key = ${KEY}`);
  });

  it('purges the records older than the retention and keeps the newer ones', async () => {
    const expired = [
      await insertHttpCommunication(e2e.db, { correlationId, createdAt: daysAgo(45) }),
      await insertHttpCommunication(e2e.db, { correlationId, createdAt: daysAgo(31) }),
    ];
    const kept = [
      await insertHttpCommunication(e2e.db, { correlationId, createdAt: daysAgo(29) }),
      await insertHttpCommunication(e2e.db, { correlationId, createdAt: daysAgo(1) }),
      await insertHttpCommunication(e2e.db, { correlationId }),
    ];

    const deleted = await e2e.app.get(AuditingHttpCommunicationRetentionService).purge();

    expect(deleted).toBeGreaterThanOrEqual(expired.length);
    const remaining = await remainingIds();
    expect(remaining.sort()).toEqual([...kept].sort());
    expect(remaining).not.toEqual(expect.arrayContaining(expired));
  });
});
