/**
 * E2E — an upsert whose update set holds a plain `json` column runs against real Postgres
 * (change `add-transactional-data-auditing`, design D16).
 *
 * The conflict guard compares the update fields with `IS DISTINCT FROM excluded`; Postgres has no
 * equality operator for `json`, so the column must be compared as `jsonb`. `sap-event-log.payload`
 * is a plain `json` column of an audited module: the second upsert with a different payload must
 * rewrite the row and record one UPSERTED.
 *
 * FIXTURE ISOLATION. The event log row and the records of the suite are removed in `afterAll`.
 */
import { SapIntegrationDrizzleSapEventLogRepository } from '@app/sap-integration/sap-event-log/infrastructure/drizzle/sap-integration-drizzle-sap-event-log.repository.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { bootAuditingApp, type AuditingE2eApp } from '../auditing/auditing-e2e.fixture.js';

const EVENT_LOG_ID = randomUUID();
const CORRELATION_ID = `e2e-json-upsert-${randomUUID()}`;

describe('auditing data-change — upsert of a json column (e2e)', () => {
  let e2e: AuditingE2eApp;

  const upsert = (payload: Record<string, unknown>) =>
    RequestContext.run(
      {
        correlationId: CORRELATION_ID,
        actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM, id: 'e2e.json-upsert' },
        impersonatedBy: null,
        tenants: [],
      },
      () =>
        e2e.app.get(SapIntegrationDrizzleSapEventLogRepository, { strict: false }).upsert({
          id: EVENT_LOG_ID,
          eventId: `e2e-${EVENT_LOG_ID}`,
          type: 'e2e.json-upsert',
          time: new Date().toISOString(),
          source: 'e2e',
          payload,
        } as never),
    );

  beforeAll(async () => {
    e2e = await bootAuditingApp();
  }, 60_000);

  afterAll(async () => {
    if (e2e) {
      await e2e.db.execute(
        sql`DELETE FROM auditing_data_change WHERE correlation_id = ${CORRELATION_ID}`,
      );
      await e2e.db.execute(
        sql`DELETE FROM sap_integration_sap_event_log WHERE id = ${EVENT_LOG_ID}`,
      );
    }
    await e2e?.close();
  }, 30_000);

  it('rewrites the json payload on conflict and records it as UPSERTED', async () => {
    await upsert({ version: 1 });
    await upsert({ version: 2 });

    const [row] = (
      await e2e.db.execute<{ payload: Record<string, unknown> }>(
        sql`SELECT payload FROM sap_integration_sap_event_log WHERE id = ${EVENT_LOG_ID}`,
      )
    ).rows;
    expect(row.payload).toEqual({ version: 2 });

    const records = (
      await e2e.db.execute<{ event: string; new_value: { payload: unknown } }>(
        sql`SELECT event, new_value FROM auditing_data_change WHERE correlation_id = ${CORRELATION_ID} ORDER BY created_at`,
      )
    ).rows;
    expect(records.map((record) => record.new_value.payload)).toEqual([
      { version: 1 },
      { version: 2 },
    ]);
  });
});
