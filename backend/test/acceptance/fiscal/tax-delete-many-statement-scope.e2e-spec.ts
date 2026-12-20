/**
 * E2E — bulk delete (`fiscalDeleteTaxes`) with `limit` / `offset` / `aggregation` in the client
 * query (T-515, reproduction).
 *
 * The SQL DELETE removes every row matching `where` and ignores `limit` / `offset` / `aggregation`.
 * The tests assert the CORRECT behaviour, so they FAIL while these two defects exist:
 *   1. the pivot audit (`deletingAggregateHook`) reads the rows with the whole client statement, so
 *      the `FiscalTaxPosition` links of the rows outside the window are deleted but never audited;
 *   2. the response and the `fiscal.tax.deleted` event are built from the same windowed read, so
 *      they list fewer rows than were deleted.
 *
 * Fixture: `fiscal/tax` is the smallest module with a bulk delete AND an audited many-to-many pivot
 * (`FiscalTaxPosition`). Nothing in `fiscal_tax` is shared with other tests: every run seeds its own
 * `external_id` and removes only what it created.
 */
import { EventEmitter2 } from '@nestjs/event-emitter';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import {
  bootAuditingApp,
  insertAccount,
  type AuditingE2eApp,
} from '../auditing/auditing-e2e.fixture.js';

const ACCOUNT_ID = randomUUID();
const RUN_KEY = randomUUID().slice(0, 8);
const TAX_COUNT = 5;
const TAX_GROUP_ID = randomUUID();
const DELETE_MANY = `mutation ($query: QueryStatementInput, $constraint: QueryStatementInput) {
  fiscalDeleteTaxes(query: $query, constraint: $constraint) { id externalId code taxGroup { id code } }
}`;

interface DeletedEventPayload {
  payload: Array<{ id?: string; externalId?: string; taxGroup?: { id?: string } | null }>;
}

describe('fiscal/tax — bulk delete with a windowed query (e2e)', () => {
  let e2e: AuditingE2eApp;
  let events: EventEmitter2;
  let token: string;
  const createdCorrelationIds: string[] = [];
  const seededTaxIds: string[] = [];

  /** Seeds TAX_COUNT taxes sharing one `external_id`, each with one position link. */
  const seed = async (variant: string, taxGroupId: string = randomUUID()) => {
    const externalId = `e2e-${RUN_KEY}-${variant}`;
    const taxIds: string[] = [];
    for (let index = 0; index < TAX_COUNT; index++) {
      const id = randomUUID();
      taxIds.push(id);
      seededTaxIds.push(id);
      await e2e.db.execute(sql`
        INSERT INTO fiscal_tax (id, external_id, code, name, percentage, tax_group_id, category, scope, country_id, is_active, created_at)
        VALUES (${id}, ${externalId}, ${`E2E_${RUN_KEY}_${variant}_${index}`.toUpperCase()}, ${`e2e ${variant} ${index}`}, 21.00,
          ${taxGroupId}, 'STANDARD_VAT', 'PURCHASES', ${randomUUID()}, true, NOW())
      `);
      await e2e.db.execute(
        sql`INSERT INTO fiscal_tax_position (tax_id, position_id) VALUES (${id}, ${randomUUID()})`,
      );
    }
    return { externalId, taxIds };
  };

  const remaining = async (taxIds: string[]) =>
    (
      await e2e.db.execute<{ id: string }>(
        sql`SELECT id FROM fiscal_tax WHERE id IN (${sql.join(
          taxIds.map((id) => sql`${id}`),
          sql`, `,
        )})`,
      )
    ).rows.length;

  const auditedLinks = async (correlationId: string) =>
    (
      await e2e.db.execute<{ id: string }>(
        sql`SELECT id FROM auditing_data_change WHERE model_name = 'FiscalTaxPosition' AND event = 'BULK_DELETED' AND correlation_id = ${correlationId}`,
      )
    ).rows.length;

  /** Runs the bulk delete and returns what each observer saw. */
  const run = async (variant: string, query: Record<string, unknown>, taxGroupId?: string) => {
    const { externalId, taxIds } = await seed(variant, taxGroupId);
    const correlationId = `e2e-tax-delete-${RUN_KEY}-${variant}`;
    createdCorrelationIds.push(correlationId);

    let eventPayload: DeletedEventPayload['payload'] | undefined;
    const listener = (event: DeletedEventPayload) => {
      const rows = event.payload ?? [];
      // Other suites' deletes never carry this run's external id; keep only ours. An aggregated
      // row carries it too, because the aggregation tests group by `externalId`.
      if (rows.some((row) => row?.externalId === externalId)) eventPayload = rows;
    };
    events.on('fiscal.tax.deleted', listener);
    const response = await e2e.graphql(
      token,
      DELETE_MANY,
      { query: { where: { externalId: { eq: externalId } }, ...query } },
      { 'x-correlation-id': correlationId },
    );
    events.off('fiscal.tax.deleted', listener);

    const rowsLeft = await remaining(taxIds);
    const deleted = TAX_COUNT - rowsLeft;
    const auditedCount = await auditedLinks(correlationId);
    const responseRows = response.body.data?.fiscalDeleteTaxes ?? [];
    return {
      matchedByWhere: TAX_COUNT,
      deleted,
      audited: auditedCount,
      inResponse: responseRows.length,
      inEvent: eventPayload?.length,
      groupsInResponse: responseRows.filter(
        (row: { taxGroup?: { id?: string } | null }) => row.taxGroup?.id === taxGroupId,
      ).length,
      groupsInEvent: eventPayload?.filter((row) => row.taxGroup?.id === taxGroupId).length,
      errors: response.body.errors,
    };
  };

  beforeAll(async () => {
    e2e = await bootAuditingApp();
    events = e2e.app.get(EventEmitter2);
    await insertAccount(e2e.db, ACCOUNT_ID, 'tax-delete-many', ['fiscal.tax.delete']);
    token = await e2e.tokenFor(ACCOUNT_ID);
    await e2e.db.execute(
      sql`INSERT INTO fiscal_tax_group (id, code, name, is_active, created_at) VALUES (${TAX_GROUP_ID}, ${`E2E_${RUN_KEY}`.toUpperCase()}, ${`e2e ${RUN_KEY}`}, true, NOW())`,
    );
  }, 60_000);

  afterAll(async () => {
    if (e2e) {
      for (const correlationId of createdCorrelationIds) {
        await e2e.db.execute(
          sql`DELETE FROM auditing_data_change WHERE correlation_id = ${correlationId}`,
        );
      }
      for (const id of seededTaxIds) {
        await e2e.db.execute(sql`DELETE FROM fiscal_tax_position WHERE tax_id = ${id}`);
        await e2e.db.execute(sql`DELETE FROM fiscal_tax WHERE id = ${id}`);
      }
      await e2e.db.execute(sql`DELETE FROM fiscal_tax_group WHERE id = ${TAX_GROUP_ID}`);
      await e2e.db.execute(sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`);
    }
    await e2e?.close();
  }, 30_000);

  it('control: a plain bulk delete audits, returns and emits every deleted row', async () => {
    const result = await run('control', {});

    expect(result.errors).toBeUndefined();
    expect(result.deleted).toBe(TAX_COUNT);
    expect(result.audited).toBe(TAX_COUNT);
    expect(result.inResponse).toBe(TAX_COUNT);
    expect(result.inEvent).toBe(TAX_COUNT);
  });

  describe.each([
    ['limit', { order: [{ field: 'code', dir: 'asc' }], limit: 2 }],
    ['offset', { order: [{ field: 'code', dir: 'asc' }], offset: 3 }],
    [
      'aggregation',
      {
        aggregation: {
          fields: [{ fn: 'count', field: 'id', as: 'total' }],
          groupBy: ['externalId'],
        },
      },
    ],
  ])('client query with %s', (variant, query) => {
    it('defect 1 — the pivot audit records the links of every row actually deleted', async () => {
      const result = await run(`d1-${variant}`, query);

      expect(result.deleted).toBe(TAX_COUNT);
      expect(result.audited).toBe(result.deleted);
    });

    it('defect 2 — the response and the event list every row actually deleted', async () => {
      const result = await run(`d2-${variant}`, query);

      expect(result.deleted).toBe(TAX_COUNT);
      expect(result.inResponse).toBe(result.deleted);
      expect(result.inEvent).toBe(result.deleted);
    });
  });

  it('a bulk delete without where is rejected by the repository (400), not by the Query DSL validator (500)', async () => {
    const { taxIds } = await seed('no-where');

    const response = await e2e.graphql(token, DELETE_MANY, { query: { limit: 2 } });

    expect(response.body.errors?.[0]?.message).toContain(
      'To delete multiple records, you must define a where statement',
    );
    expect(await remaining(taxIds)).toBe(TAX_COUNT);
  });

  it('relations are kept: a limit and a relations block still return and emit every deleted row, each with its tax group', async () => {
    const result = await run(
      'relations',
      { order: [{ field: 'code', dir: 'asc' }], limit: 2, relations: { taxGroup: true } },
      TAX_GROUP_ID,
    );

    expect(result.errors).toBeUndefined();
    expect(result.deleted).toBe(TAX_COUNT);
    expect(result.inResponse).toBe(TAX_COUNT);
    expect(result.inEvent).toBe(TAX_COUNT);
    expect(result.groupsInResponse).toBe(TAX_COUNT);
    expect(result.groupsInEvent).toBe(TAX_COUNT);
  });
});
