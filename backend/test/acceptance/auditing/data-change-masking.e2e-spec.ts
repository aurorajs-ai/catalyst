/**
 * E2E — what a data-change record never contains (change `add-transactional-data-auditing`, task
 * 10.3, design D3/D11).
 *
 * Boots the real `AppModule` and reads the persisted rows: a masked field shows the literal mask
 * and never its value, a declared excluded field is absent, and the table has no column that could
 * hold a request body, an ip or a user agent.
 *
 * FIXTURE ISOLATION. The accounts, the user, the key-value rows and the records of the suite are
 * removed in `afterAll`; nothing else is read or deleted.
 */
import { IamDrizzleUserRepository } from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.js';
import { ToolsDrizzleKeyValueRepository } from '@app/tools/key-value/infrastructure/drizzle/tools-drizzle-key-value.repository.js';
import {
  AuditingWriter,
  REQUEST_CONTEXT_ACTOR_KIND,
  RequestContext,
  type DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { bootAuditingApp, insertAccount, type AuditingE2eApp } from './auditing-e2e.fixture.js';

const ACCOUNT_ID = randomUUID();
const USER_ACCOUNT_ID = randomUUID();
const USER_ID = randomUUID();
const SECRET_KEY_ID = randomUUID();
const EXCLUDED_KEY_ID = randomUUID();
const KEY_IDS = [SECRET_KEY_ID, EXCLUDED_KEY_ID];
const CORRELATION_ID = `e2e-masking-${randomUUID()}`;
const NEW_PASSWORD = 'e2e-masking-new-password-hash';
const SECRET_VALUE = 'e2e-masking-secret-plaintext';
const USER_AGENT = `e2e-masking-agent-${randomUUID()}`;
const EXCLUDED_DESCRIPTION = 'e2e-masking-excluded-description';

/** The whole column set of the record: nothing in it can hold a body, an ip or a user agent. */
const RECORD_COLUMNS = [
  'actor_id',
  'actor_kind',
  'auditable_id',
  'correlation_id',
  'created_at',
  'event',
  'id',
  'impersonated_by',
  'model_name',
  'model_path',
  'new_value',
  'old_value',
  'row_id',
  'tenant_ids',
];

/** The shipped repository with the `excludedFields` the generator would emit for `description`. */
class ExcludingKeyValueRepository extends ToolsDrizzleKeyValueRepository {
  constructor(db: DrizzleDatabaseLike, criteria: DrizzleCriteria, writer: AuditingWriter) {
    super(db, criteria, writer);
    this.auditing = { ...this.auditing!, excludedFields: ['description'] };
  }
}

describe('auditing data-change — masking and exclusion (e2e)', () => {
  let e2e: AuditingE2eApp;

  const inContext = <T>(fn: () => Promise<T>): Promise<T> =>
    RequestContext.run(
      {
        correlationId: CORRELATION_ID,
        actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM, id: 'e2e.masking' },
        impersonatedBy: null,
        tenants: [],
      },
      fn,
    );

  const records = async (modelName: string, auditableId: string, event: string) =>
    (
      await e2e.db.execute<{
        old_value: Record<string, unknown> | null;
        new_value: Record<string, unknown> | null;
      }>(
        sql`SELECT old_value, new_value FROM auditing_data_change WHERE model_name = ${modelName} AND auditable_id = ${auditableId} AND event = ${event} ORDER BY row_id`,
      )
    ).rows;

  beforeAll(async () => {
    e2e = await bootAuditingApp();
    await insertAccount(e2e.db, ACCOUNT_ID, 'masking', [
      'tools.keyValue.create',
      'tools.keyValue.update',
    ]);
    await insertAccount(e2e.db, USER_ACCOUNT_ID, 'masking-user', []);
    await e2e.db.execute(
      sql`INSERT INTO iam_user (id, account_id, name, password, created_at) VALUES (${USER_ID}, ${USER_ACCOUNT_ID}, 'e2e-masking', 'e2e-masking-old-password-hash', NOW())`,
    );
  }, 60_000);

  afterAll(async () => {
    if (e2e) {
      const ids = [USER_ID, ...KEY_IDS];
      for (const id of ids) {
        await e2e.db.execute(sql`DELETE FROM auditing_data_change WHERE auditable_id = ${id}`);
      }
      await e2e.db.execute(sql`DELETE FROM iam_user WHERE id = ${USER_ID}`);
      for (const id of KEY_IDS) {
        await e2e.db.execute(sql`DELETE FROM tools_key_value WHERE id = ${id}`);
      }
      for (const id of [ACCOUNT_ID, USER_ACCOUNT_ID]) {
        await e2e.db.execute(sql`DELETE FROM iam_account WHERE id = ${id}`);
      }
    }
    await e2e?.close();
  }, 30_000);

  it('records an iam/user password change as "[masked]", never the hash', async () => {
    const users = e2e.app.get(IamDrizzleUserRepository, { strict: false });

    await inContext(() => users.updateById({ id: USER_ID, password: NEW_PASSWORD }));

    const [record] = await records('IamUser', USER_ID, 'UPDATED');
    expect(record.new_value).toMatchObject({ password: '[masked]' });
    expect(record.old_value).toMatchObject({ password: '[masked]' });
    expect(JSON.stringify(record)).not.toContain(NEW_PASSWORD);
    expect(JSON.stringify(record)).not.toContain('e2e-masking-old-password-hash');
  });

  it('records a tools/key-value SECRET update as "[masked]", never the value', async () => {
    const token = await e2e.tokenFor(ACCOUNT_ID);
    const created = await e2e.graphql(
      token,
      'mutation ($payload: ToolsCreateKeyValueInput!) { toolsCreateKeyValue(payload: $payload) { id } }',
      {
        payload: {
          id: SECRET_KEY_ID,
          key: `e2e.masking.${SECRET_KEY_ID}`,
          type: 'SECRET',
          value: 'e2e-masking-initial-secret',
          isCached: false,
          isActive: true,
        },
      },
    );
    expect(created.body.errors).toBeUndefined();

    const updated = await e2e.graphql(
      token,
      'mutation ($payload: ToolsUpdateKeyValueByIdInput!) { toolsUpdateKeyValueById(payload: $payload) { id } }',
      { payload: { id: SECRET_KEY_ID, value: SECRET_VALUE } },
    );
    expect(updated.body.errors).toBeUndefined();

    const [record] = await records('ToolsKeyValue', SECRET_KEY_ID, 'UPDATED');
    expect(record.new_value).toMatchObject({ value: '[masked]' });
    const rows = JSON.stringify([
      ...(await records('ToolsKeyValue', SECRET_KEY_ID, 'CREATED')),
      record,
    ]);
    expect(rows).not.toContain(SECRET_VALUE);
    expect(rows).not.toContain('e2e-masking-initial-secret');
  });

  it('never shows the excluded fields of a module that declares them', async () => {
    // No shipped module declares `excludedFields` yet: the repository is built with the array the
    // generator would emit from `auditing.excludedFields: [description]`.
    const shipped = e2e.app.get(ToolsDrizzleKeyValueRepository, { strict: false });
    const declared = new ExcludingKeyValueRepository(
      shipped.db,
      shipped.criteria,
      e2e.app.get(AuditingWriter, { strict: false }),
    );

    await inContext(async () => {
      await declared.create({
        id: EXCLUDED_KEY_ID,
        key: `e2e.excluded.${EXCLUDED_KEY_ID}`,
        type: 'TEXT' as never,
        value: 'visible',
        isCached: false,
        isActive: true,
        description: EXCLUDED_DESCRIPTION,
      });
      await declared.updateById({
        id: EXCLUDED_KEY_ID,
        description: `${EXCLUDED_DESCRIPTION}-2`,
        isActive: false,
      });
    });

    const all = [
      ...(await records('ToolsKeyValue', EXCLUDED_KEY_ID, 'CREATED')),
      ...(await records('ToolsKeyValue', EXCLUDED_KEY_ID, 'UPDATED')),
    ];
    expect(all).toHaveLength(2);
    expect(JSON.stringify(all)).not.toContain(EXCLUDED_DESCRIPTION);
    expect(JSON.stringify(all)).toContain('"isActive":false');
    expect(JSON.stringify(all)).not.toContain('description');
  });

  it('has no column for a request body, an ip or a user agent, and stores none of them', async () => {
    const { rows: columns } = await e2e.db.execute<{ column_name: string }>(
      sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'auditing_data_change' ORDER BY column_name`,
    );
    expect(columns.map((column) => column.column_name)).toEqual(RECORD_COLUMNS);

    const token = await e2e.tokenFor(ACCOUNT_ID);
    const response = await e2e.graphql(
      token,
      'mutation ($payload: ToolsUpdateKeyValueByIdInput!) { toolsUpdateKeyValueById(payload: $payload) { id } }',
      { payload: { id: SECRET_KEY_ID, description: 'e2e-masking-body-marker' } },
      { 'User-Agent': USER_AGENT, 'X-Forwarded-For': '203.0.113.77' },
    );
    expect(response.body.errors).toBeUndefined();

    const { rows } = await e2e.db.execute<{ record: string }>(
      sql`SELECT row_to_json(r)::text AS record FROM auditing_data_change r WHERE auditable_id = ${SECRET_KEY_ID}`,
    );
    expect(rows.length).toBeGreaterThan(0);
    for (const { record } of rows) {
      expect(record).not.toContain(USER_AGENT);
      expect(record).not.toContain('203.0.113.77');
      expect(record).not.toContain('toolsUpdateKeyValueById');
    }
  });
});
