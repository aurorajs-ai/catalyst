/**
 * E2E — the links of an audited many-to-many pivot are recorded when the parent is updated
 * (change `add-transactional-data-auditing`, design D3).
 *
 * Boots the real `AppModule` and updates the permissions of a role through GraphQL, the way the
 * panel does: [p1, p2] -> [p2, p3] must record one BULK_DELETED for p1 and one BULK_CREATED for p3
 * under the pivot model `IamPermissionRole`, and nothing for p2 (it stayed linked).
 *
 * FIXTURE ISOLATION. The account, the role, the permissions, their links and the records of the
 * suite are removed in `afterAll`; nothing else is read or deleted.
 */
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { bootAuditingApp, insertAccount, type AuditingE2eApp } from './auditing-e2e.fixture.js';

const ACCOUNT_ID = randomUUID();
const ROLE_ID = randomUUID();
const [P1, P2, P3] = [randomUUID(), randomUUID(), randomUUID()];
const RUN_KEY = ROLE_ID.slice(0, 8);
const PERMISSION_NAMES = [0, 1, 2].map((index) => `e2e.pivot.${RUN_KEY}.${index}`);
const CORRELATION_ID = `e2e-pivot-${randomUUID()}`;
const DELETE_CORRELATION_ID = `e2e-pivot-delete-${randomUUID()}`;

describe('auditing data-change — pivot links of an updated role (e2e)', () => {
  let e2e: AuditingE2eApp;

  const pivotRecords = async (correlationId = CORRELATION_ID) =>
    (
      await e2e.db.execute<{
        event: string;
        old_value: Record<string, string> | null;
        new_value: Record<string, string> | null;
      }>(
        sql`SELECT event, old_value, new_value FROM auditing_data_change WHERE model_name = 'IamPermissionRole' AND correlation_id = ${correlationId} ORDER BY event`,
      )
    ).rows;

  beforeAll(async () => {
    e2e = await bootAuditingApp();
    await insertAccount(e2e.db, ACCOUNT_ID, 'pivot', [
      'iam.role.update',
      'iam.role.delete',
      ...PERMISSION_NAMES,
    ]);
    await e2e.db.execute(
      sql`INSERT INTO iam_role (id, name, is_master, created_at) VALUES (${ROLE_ID}, ${`e2e-pivot-${RUN_KEY}`}, false, NOW())`,
    );
    for (const [index, id] of [P1, P2, P3].entries()) {
      // `bounded_context_id` carries no foreign key, so a per-run id needs no real bounded context.
      await e2e.db.execute(
        sql`INSERT INTO iam_permission (id, name, bounded_context_id, created_at) VALUES (${id}, ${PERMISSION_NAMES[index]}, ${randomUUID()}, NOW())`,
      );
    }
    for (const id of [P1, P2]) {
      await e2e.db.execute(
        sql`INSERT INTO iam_permission_role (permission_id, role_id) VALUES (${id}, ${ROLE_ID})`,
      );
    }
  }, 60_000);

  afterAll(async () => {
    if (e2e) {
      await e2e.db.execute(
        sql`DELETE FROM auditing_data_change WHERE correlation_id IN (${CORRELATION_ID}, ${DELETE_CORRELATION_ID}) OR auditable_id = ${ROLE_ID}`,
      );
      await e2e.db.execute(sql`DELETE FROM iam_permission_role WHERE role_id = ${ROLE_ID}`);
      await e2e.db.execute(sql`DELETE FROM iam_role WHERE id = ${ROLE_ID}`);
      for (const id of [P1, P2, P3]) {
        await e2e.db.execute(sql`DELETE FROM iam_permission WHERE id = ${id}`);
      }
      await e2e.db.execute(sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`);
    }
    await e2e?.close();
  }, 30_000);

  it('records one BULK_DELETED for the removed permission and one BULK_CREATED for the added one', async () => {
    const token = await e2e.tokenFor(ACCOUNT_ID);

    const response = await e2e.graphql(
      token,
      'mutation ($payload: IamUpdateRoleByIdInput!) { iamUpdateRoleById(payload: $payload) { id } }',
      { payload: { id: ROLE_ID, permissionIds: [P2, P3] } },
      { 'x-correlation-id': CORRELATION_ID },
    );

    expect(response.body.errors).toBeUndefined();
    const links = (
      await e2e.db.execute<{ permission_id: string }>(
        sql`SELECT permission_id FROM iam_permission_role WHERE role_id = ${ROLE_ID}`,
      )
    ).rows.map((row) => row.permission_id);
    expect(links.sort()).toEqual([P2, P3].sort());

    const records = await pivotRecords();
    expect(records).toHaveLength(2);
    const created = records.find((record) => record.event === 'BULK_CREATED');
    const deleted = records.find((record) => record.event === 'BULK_DELETED');
    expect(created?.new_value).toMatchObject({ permissionId: P3, roleId: ROLE_ID });
    expect(deleted?.old_value).toMatchObject({ permissionId: P1, roleId: ROLE_ID });
    const recordedIds = records.flatMap((record) => [
      record.new_value?.permissionId,
      record.old_value?.permissionId,
    ]);
    expect(recordedIds).not.toContain(P2);
  });

  it('records one BULK_DELETED per link the role delete cascades', async () => {
    const token = await e2e.tokenFor(ACCOUNT_ID);

    const response = await e2e.graphql(
      token,
      'mutation ($id: ID!) { iamDeleteRoleById(id: $id) { id } }',
      { id: ROLE_ID },
      { 'x-correlation-id': DELETE_CORRELATION_ID },
    );

    expect(response.body.errors).toBeUndefined();
    const records = await pivotRecords(DELETE_CORRELATION_ID);
    expect(records.map((record) => record.event)).toEqual(['BULK_DELETED', 'BULK_DELETED']);
    expect(records.map((record) => record.old_value?.permissionId).sort()).toEqual([P2, P3].sort());
    expect(records.every((record) => record.old_value?.roleId === ROLE_ID)).toBe(true);
  });
});
