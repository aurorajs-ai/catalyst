/**
 * E2E — who a write made while a token is issued is attributed to (change
 * `add-transactional-data-auditing`, design D10).
 *
 * `POST /o-auth/token` is public: no guard sets an actor, yet the refresh grant rewrites the
 * `dPermissions` snapshot of the account while it issues the new pair. The grant sets the account
 * its validated credential names as the actor of the request context before that write.
 *
 * FIXTURE ISOLATION. The application, client, role, account, tokens and records of the suite are
 * removed in `afterAll`; nothing else is read or deleted.
 */
vi.hoisted(() => {
  process.env.THROTTLE_OAUTH_TOKEN_LIMIT = '1000';
});

import { sql } from 'drizzle-orm';
import { createHash, randomUUID } from 'node:crypto';
import request from 'supertest';
import { bootAuditingApp, insertAccount, type AuditingE2eApp } from './auditing-e2e.fixture.js';

const RUN_KEY = randomUUID().slice(0, 8);
const APP_ID = randomUUID();
const CLIENT_ID = randomUUID();
const APP_CODE = `e2e-token-identity-${RUN_KEY}`;
const ACCOUNT_ID = randomUUID();
const ROLE_ID = randomUUID();
const REFRESH_TOKEN = `e2e-refresh-${randomUUID()}`;
const UNKNOWN_REFRESH_TOKEN = `e2e-unknown-${randomUUID()}`;

describe('auditing data-change — identity of a write during token issuance (e2e)', () => {
  let e2e: AuditingE2eApp;

  const refreshGrant = (refreshToken: string) =>
    request(e2e.app.getHttpServer())
      .post('/o-auth/token')
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .send(
        new URLSearchParams({
          client_id: APP_CODE,
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
        }).toString(),
      );

  const accountRecords = async () =>
    (
      await e2e.db.execute<{
        actor_kind: string | null;
        actor_id: string | null;
        new_value: Record<string, unknown>;
      }>(
        sql`SELECT actor_kind, actor_id, new_value FROM auditing_data_change WHERE model_name = 'IamAccount' AND auditable_id = ${ACCOUNT_ID} AND event = 'UPDATED'`,
      )
    ).rows;

  beforeAll(async () => {
    e2e = await bootAuditingApp();

    await e2e.db.execute(sql`
      INSERT INTO o_auth_application (id, code, name, token_endpoint_auth_method, created_at)
      VALUES (${APP_ID}, ${APP_CODE}, 'E2E Token Identity', 'NONE', NOW())
    `);
    await e2e.db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, redirect, created_at)
      VALUES (${CLIENT_ID}, 'AUTHORIZATION_CODE', 'E2E Token Identity', false, true, 'https://app.e2e-token-identity.test/cb', NOW())
    `);
    await e2e.db.execute(
      sql`INSERT INTO o_auth_application_client (application_id, client_id) VALUES (${APP_ID}, ${CLIENT_ID})`,
    );

    // Stored snapshot is empty while the account holds a role: the refresh recomputes and writes.
    await insertAccount(e2e.db, ACCOUNT_ID, 'token-identity', []);
    await e2e.db.execute(
      sql`INSERT INTO iam_role (id, name, is_master, created_at) VALUES (${ROLE_ID}, 'e2e-token-identity', false, NOW())`,
    );
    await e2e.db.execute(
      sql`INSERT INTO iam_role_account (role_id, account_id) VALUES (${ROLE_ID}, ${ACCOUNT_ID})`,
    );
  }, 60_000);

  afterAll(async () => {
    if (e2e) {
      await e2e.db.execute(
        sql`DELETE FROM auditing_data_change WHERE auditable_id = ${ACCOUNT_ID}`,
      );
      await e2e.db.execute(sql`DELETE FROM o_auth_credential WHERE account_id = ${ACCOUNT_ID}`);
      await e2e.db.execute(
        sql`DELETE FROM o_auth_refresh_token WHERE access_token_id IN (SELECT id FROM o_auth_access_token WHERE account_id = ${ACCOUNT_ID})`,
      );
      await e2e.db.execute(sql`DELETE FROM o_auth_access_token WHERE account_id = ${ACCOUNT_ID}`);
      await e2e.db.execute(sql`DELETE FROM iam_role_account WHERE account_id = ${ACCOUNT_ID}`);
      await e2e.db.execute(sql`DELETE FROM iam_role WHERE id = ${ROLE_ID}`);
      await e2e.db.execute(sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`);
      await e2e.db.execute(
        sql`DELETE FROM o_auth_application_client WHERE application_id = ${APP_ID}`,
      );
      await e2e.db.execute(sql`DELETE FROM o_auth_client WHERE id = ${CLIENT_ID}`);
      await e2e.db.execute(sql`DELETE FROM o_auth_application WHERE id = ${APP_ID}`);
    }
    await e2e?.close();
  }, 30_000);

  it('a failed grant (unknown refresh token) writes no record', async () => {
    const response = await refreshGrant(UNKNOWN_REFRESH_TOKEN);

    expect(response.status).toBe(400);
    expect(await accountRecords()).toHaveLength(0);
  });

  it('a refresh grant that rewrites dPermissions records the account as the actor', async () => {
    const accessId = randomUUID();
    await e2e.db.execute(sql`
      INSERT INTO o_auth_access_token (id, client_id, account_id, is_revoked, expires_at, created_at)
      VALUES (${accessId}, ${CLIENT_ID}, ${ACCOUNT_ID}, false, NOW() + interval '1 hour', NOW())
    `);
    const refreshId = randomUUID();
    await e2e.db.execute(sql`
      INSERT INTO o_auth_refresh_token (id, access_token_id, token_hash, family_id, is_revoked, expires_at, created_at)
      VALUES (${refreshId}, ${accessId}, ${createHash('sha256').update(REFRESH_TOKEN).digest('hex')}, ${randomUUID()}, false, NOW() + interval '1 day', NOW())
    `);

    const response = await refreshGrant(REFRESH_TOKEN);

    expect([200, 201]).toContain(response.status);
    const records = await accountRecords();
    expect(records).toHaveLength(1);
    expect(records[0].actor_kind).toBe('ACCOUNT');
    expect(records[0].actor_id).toBe(ACCOUNT_ID);
    expect(Object.keys(records[0].new_value)).toEqual(['dPermissions']);
  });
});
