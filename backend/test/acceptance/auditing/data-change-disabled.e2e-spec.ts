/**
 * E2E — the global switch `AUDITING_DATA_CHANGE_ENABLED` (change `add-transactional-data-auditing`, task 8.5,
 * design D15).
 *
 * Boots the real `AppModule` twice, the variable set before the testing module compiles. With
 * `false`, create, update and delete of an audited entity (`iam/role`) succeed and leave no record,
 * and the purge still deletes expired records. With `true` (control), the same writes do leave
 * their records, so the disabled assertions cannot pass for the wrong reason.
 *
 * FIXTURE ISOLATION. The roles, the account and the records are owned by the suite and removed in
 * `afterAll`. The purge only meets records of this suite: it ages them to 400 days against the
 * default retention of 365.
 */
import { AuditingDataChangeRetentionService } from '@app/auditing/data-change/shared/services/auditing-data-change-retention.service.js';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import {
  bootAuditingApp,
  insertAccount,
  insertDataChange,
  type AuditingE2eApp,
} from './auditing-e2e.fixture.js';

const OFF_ACCOUNT_ID = randomUUID();
const ON_ACCOUNT_ID = randomUUID();
const OFF_ROLE_ID = randomUUID();
const ON_ROLE_ID = randomUUID();
const RUN_CORRELATION = `e2e-disabled-${randomUUID()}`;
const DAY_MS = 24 * 60 * 60 * 1000;

const ROLE_PERMISSIONS = ['iam.role.create', 'iam.role.update', 'iam.role.delete'];

describe('auditing data-change — AUDITING_DATA_CHANGE_ENABLED (e2e)', () => {
  const records = async (db: AuditingE2eApp['db'], roleId: string) => {
    const { rows } = await db.execute<{ event: string; actor_kind: string | null }>(
      sql`SELECT event, actor_kind FROM auditing_data_change WHERE model_name = 'IamRole' AND auditable_id = ${roleId} ORDER BY row_id`,
    );
    return rows;
  };

  const roleRows = async (db: AuditingE2eApp['db'], roleId: string) =>
    (await db.execute<{ id: string }>(sql`SELECT id FROM iam_role WHERE id = ${roleId}`)).rows;

  const cleanUp = async (e2e: AuditingE2eApp | undefined, accountId: string, roleId: string) => {
    if (!e2e) return;
    await e2e.db.execute(
      sql`DELETE FROM auditing_data_change WHERE auditable_id = ${roleId} OR correlation_id = ${RUN_CORRELATION}`,
    );
    await e2e.db.execute(sql`DELETE FROM iam_role WHERE id = ${roleId}`);
    await e2e.db.execute(sql`DELETE FROM iam_account WHERE id = ${accountId}`);
  };

  /** Create, rename and delete a role through the real GraphQL pipeline. */
  const runRoleLifecycle = async (
    e2e: AuditingE2eApp,
    accountId: string,
    roleId: string,
    name: string,
  ) => {
    const token = await e2e.tokenFor(accountId);

    const created = await e2e.graphql(
      token,
      'mutation ($payload: IamCreateRoleInput!) { iamCreateRole(payload: $payload) { id } }',
      { payload: { id: roleId, name, isMaster: false } },
    );
    expect(created.body.errors).toBeUndefined();
    expect(await roleRows(e2e.db, roleId)).toHaveLength(1);

    const updated = await e2e.graphql(
      token,
      'mutation ($payload: IamUpdateRoleByIdInput!) { iamUpdateRoleById(payload: $payload) { id } }',
      { payload: { id: roleId, name: `${name}-renamed` } },
    );
    expect(updated.body.errors).toBeUndefined();

    const deleted = await e2e.graphql(
      token,
      'mutation ($id: ID!) { iamDeleteRoleById(id: $id) { id } }',
      { id: roleId },
    );
    expect(deleted.body.errors).toBeUndefined();
    expect(await roleRows(e2e.db, roleId)).toHaveLength(0);
  };

  describe('AUDITING_DATA_CHANGE_ENABLED=false', () => {
    let e2e: AuditingE2eApp;

    beforeAll(async () => {
      e2e = await bootAuditingApp({ AUDITING_DATA_CHANGE_ENABLED: 'false' });
      await insertAccount(e2e.db, OFF_ACCOUNT_ID, 'off', ROLE_PERMISSIONS);
    }, 60_000);

    afterAll(async () => {
      await cleanUp(e2e, OFF_ACCOUNT_ID, OFF_ROLE_ID);
      await e2e?.close();
    }, 30_000);

    it('lets create, update and delete of an audited entity succeed and leaves no record', async () => {
      await runRoleLifecycle(
        e2e,
        OFF_ACCOUNT_ID,
        OFF_ROLE_ID,
        `e2e-disabled-${OFF_ROLE_ID.slice(0, 8)}`,
      );

      expect(await records(e2e.db, OFF_ROLE_ID)).toEqual([]);
    });

    it('still purges the expired records', async () => {
      const expired = await insertDataChange(e2e.db, {
        correlationId: RUN_CORRELATION,
        createdAt: new Date(Date.now() - 400 * DAY_MS),
      });
      const recent = await insertDataChange(e2e.db, { correlationId: RUN_CORRELATION });

      await e2e.app.get(AuditingDataChangeRetentionService).purge();

      const { rows } = await e2e.db.execute<{ id: string }>(
        sql`SELECT id FROM auditing_data_change WHERE correlation_id = ${RUN_CORRELATION}`,
      );
      expect(rows.map((row) => row.id)).toEqual([recent]);
      expect(rows.map((row) => row.id)).not.toContain(expired);
    });
  });

  describe('AUDITING_DATA_CHANGE_ENABLED=true (control)', () => {
    let e2e: AuditingE2eApp;

    beforeAll(async () => {
      e2e = await bootAuditingApp({ AUDITING_DATA_CHANGE_ENABLED: 'true' });
      await insertAccount(e2e.db, ON_ACCOUNT_ID, 'on', ROLE_PERMISSIONS);
    }, 60_000);

    afterAll(async () => {
      await cleanUp(e2e, ON_ACCOUNT_ID, ON_ROLE_ID);
      await e2e?.close();
    }, 30_000);

    it('records the same lifecycle, attributed to the account', async () => {
      await runRoleLifecycle(
        e2e,
        ON_ACCOUNT_ID,
        ON_ROLE_ID,
        `e2e-enabled-${ON_ROLE_ID.slice(0, 8)}`,
      );

      expect(await records(e2e.db, ON_ROLE_ID)).toEqual([
        { event: 'CREATED', actor_kind: 'ACCOUNT' },
        { event: 'UPDATED', actor_kind: 'ACCOUNT' },
        { event: 'DELETED', actor_kind: 'ACCOUNT' },
      ]);
    });
  });
});
