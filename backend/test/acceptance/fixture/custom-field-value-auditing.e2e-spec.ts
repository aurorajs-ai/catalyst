/**
 * E2E — the custom-field values of an audited entity are recorded like the entity, with the
 * encrypted value masked (change `add-transactional-data-auditing`, design D3: companion rows follow
 * their module's declaration).
 *
 * `fixture/custom-field-parent` is audited. An upsert of a value records one UPSERTED and a delete
 * by definition records one BULK_DELETED under the value model; neither carries the ciphertext.
 *
 * FIXTURE ISOLATION. The parent row (its values cascade) and the records of the suite are removed in
 * `afterAll`.
 */
import { FixtureDrizzleCustomFieldParentCustomFieldValueRepository } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent-custom-field-value.repository.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { bootAuditingApp, type AuditingE2eApp } from '../auditing/auditing-e2e.fixture.js';

const PARENT_ID = randomUUID();
const VALUE_ID = randomUUID();
const DEFINITION_ID = randomUUID();
const CIPHERTEXT = `e2e-custom-field-ciphertext-${randomUUID()}`;
const CORRELATION_ID = `e2e-custom-field-value-${randomUUID()}`;

describe('auditing data-change — custom-field values of an audited entity (e2e)', () => {
  let e2e: AuditingE2eApp;

  const inSystemContext = <T>(fn: () => Promise<T>): Promise<T> =>
    RequestContext.run(
      {
        correlationId: CORRELATION_ID,
        actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM, id: 'e2e.custom-field-value' },
        impersonatedBy: null,
        tenants: [],
      },
      fn,
    );

  beforeAll(async () => {
    e2e = await bootAuditingApp();
    await e2e.db.execute(
      sql`INSERT INTO fixture_custom_field_parent (id, code, created_at) VALUES (${PARENT_ID}, ${`e2e-${PARENT_ID.slice(0, 8)}`}, NOW())`,
    );
  }, 60_000);

  afterAll(async () => {
    if (e2e) {
      await e2e.db.execute(
        sql`DELETE FROM auditing_data_change WHERE correlation_id = ${CORRELATION_ID}`,
      );
      await e2e.db.execute(sql`DELETE FROM fixture_custom_field_parent WHERE id = ${PARENT_ID}`);
    }
    await e2e?.close();
  }, 30_000);

  it('records the upsert and the delete of a value with the encrypted column masked', async () => {
    const repository = e2e.app.get(FixtureDrizzleCustomFieldParentCustomFieldValueRepository, {
      strict: false,
    });
    const now = Date.now();

    await inSystemContext(() =>
      repository.upsert(PARENT_ID, {
        id: VALUE_ID,
        definitionId: DEFINITION_ID,
        valueEncrypted: CIPHERTEXT,
        createdAt: now,
        updatedAt: now,
      } as never),
    );
    await inSystemContext(() => repository.deleteByDefinitionId(PARENT_ID, DEFINITION_ID));

    const records = (
      await e2e.db.execute<{
        event: string;
        model_name: string;
        auditable_id: string;
        old_value: Record<string, unknown> | null;
        new_value: Record<string, unknown> | null;
      }>(
        sql`SELECT event, model_name, auditable_id, old_value, new_value FROM auditing_data_change WHERE correlation_id = ${CORRELATION_ID} ORDER BY created_at, event DESC`,
      )
    ).rows;

    expect(records.map((record) => record.event)).toEqual(['UPSERTED', 'BULK_DELETED']);
    const [upserted, deleted] = records;
    expect(upserted.auditable_id).toBe(VALUE_ID);
    expect(upserted.new_value).toMatchObject({
      customFieldParentId: PARENT_ID,
      valueEncrypted: '[masked]',
    });
    expect(deleted.auditable_id).toBe(VALUE_ID);
    expect(deleted.old_value).toMatchObject({
      definitionId: DEFINITION_ID,
      valueEncrypted: '[masked]',
    });
    expect(new Set(records.map((record) => record.model_name)).size).toBe(1);
    expect(JSON.stringify(records)).not.toContain(CIPHERTEXT);
  });
});
