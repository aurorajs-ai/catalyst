/**
 * E2E — who a data-change record is attributed to (change `add-transactional-data-auditing`,
 * task 10.2, design D10).
 *
 * Boots the real `AppModule`; the identity comes from the real mechanisms of the request-context
 * change: the correlation-id middleware, the authentication guard writing the actor, the tenants
 * and the impersonator into the context, and `@WithSystemContext` for scheduled work.
 *
 * FIXTURE ISOLATION. The accounts, the roles and the records of the suite are removed in
 * `afterAll`; nothing else is read or deleted.
 */
import { IamDrizzleRoleRepository } from '@app/iam/role/infrastructure/drizzle/iam-drizzle-role.repository.js';
import { WithSystemContext } from '@aurorajs.dev/core-back';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { bootAuditingApp, insertAccount, type AuditingE2eApp } from './auditing-e2e.fixture.js';

const ACCOUNT_ID = randomUUID();
const IMPERSONATOR_ID = randomUUID();
const TENANT_IDS = [randomUUID(), randomUUID()];
const ROLE_IDS = {
  plain: randomUUID(),
  impersonated: randomUUID(),
  cron: randomUUID(),
};
const CRON_ACTOR_ID = 'e2e.identity-cron';
const CORRELATION_ID = `e2e-identity-${randomUUID()}`;
const IMPERSONATED_CORRELATION_ID = `e2e-identity-imp-${randomUUID()}`;

/** A scheduled job in miniature: the declared system context is the only identity it has. */
class E2eRoleCron {
  constructor(private readonly roles: IamDrizzleRoleRepository) {}

  @WithSystemContext(CRON_ACTOR_ID)
  async run(roleId: string): Promise<void> {
    await this.roles.updateById({ id: roleId, name: 'e2e-identity-cron-renamed' });
  }
}

describe('auditing data-change — identity of the record (e2e)', () => {
  let e2e: AuditingE2eApp;

  const UPDATE_ROLE =
    'mutation ($payload: IamUpdateRoleByIdInput!) { iamUpdateRoleById(payload: $payload) { id } }';

  const updateRecord = async (roleId: string) =>
    (
      await e2e.db.execute<{
        actor_kind: string | null;
        actor_id: string | null;
        impersonated_by: string | null;
        tenant_ids: string[];
        correlation_id: string;
      }>(
        sql`SELECT actor_kind, actor_id, impersonated_by, tenant_ids, correlation_id FROM auditing_data_change WHERE model_name = 'IamRole' AND auditable_id = ${roleId} AND event = 'UPDATED'`,
      )
    ).rows;

  beforeAll(async () => {
    e2e = await bootAuditingApp();
    await insertAccount(e2e.db, ACCOUNT_ID, 'identity', ['iam.role.update'], TENANT_IDS);
    for (const id of Object.values(ROLE_IDS)) {
      await e2e.db.execute(
        sql`INSERT INTO iam_role (id, name, is_master, created_at) VALUES (${id}, 'e2e-identity-original', false, NOW())`,
      );
    }
  }, 60_000);

  afterAll(async () => {
    if (e2e) {
      for (const id of Object.values(ROLE_IDS)) {
        await e2e.db.execute(sql`DELETE FROM auditing_data_change WHERE auditable_id = ${id}`);
        await e2e.db.execute(sql`DELETE FROM iam_role WHERE id = ${id}`);
      }
      await e2e.db.execute(sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`);
    }
    await e2e?.close();
  }, 30_000);

  it('records the actor, the tenants and the correlation id sent with a GraphQL update', async () => {
    const token = await e2e.tokenFor(ACCOUNT_ID);

    const response = await e2e.graphql(
      token,
      UPDATE_ROLE,
      { payload: { id: ROLE_IDS.plain, name: 'e2e-identity-renamed' } },
      { 'x-correlation-id': CORRELATION_ID },
    );

    expect(response.body.errors).toBeUndefined();
    expect(response.headers['x-correlation-id']).toBe(CORRELATION_ID);
    expect(await updateRecord(ROLE_IDS.plain)).toEqual([
      {
        actor_kind: 'ACCOUNT',
        actor_id: ACCOUNT_ID,
        impersonated_by: null,
        tenant_ids: TENANT_IDS,
        correlation_id: CORRELATION_ID,
      },
    ]);
  });

  it('records the impersonator of an impersonated session', async () => {
    const token = await e2e.tokenFor(ACCOUNT_ID, IMPERSONATOR_ID);

    const response = await e2e.graphql(
      token,
      UPDATE_ROLE,
      { payload: { id: ROLE_IDS.impersonated, name: 'e2e-identity-impersonated' } },
      { 'x-correlation-id': IMPERSONATED_CORRELATION_ID },
    );

    expect(response.body.errors).toBeUndefined();
    const [record] = await updateRecord(ROLE_IDS.impersonated);
    expect(record).toMatchObject({
      actor_kind: 'ACCOUNT',
      actor_id: ACCOUNT_ID,
      impersonated_by: IMPERSONATOR_ID,
    });
  });

  it('records a scheduled job as the declared system actor with no tenants', async () => {
    const roles = e2e.app.get(IamDrizzleRoleRepository, { strict: false });

    await new E2eRoleCron(roles).run(ROLE_IDS.cron);

    const [record] = await updateRecord(ROLE_IDS.cron);
    expect(record).toMatchObject({
      actor_kind: 'SYSTEM',
      actor_id: CRON_ACTOR_ID,
      impersonated_by: null,
      tenant_ids: [],
    });
    expect(record.correlation_id).toMatch(/^[0-9a-f-]{36}$/);
  });
});
