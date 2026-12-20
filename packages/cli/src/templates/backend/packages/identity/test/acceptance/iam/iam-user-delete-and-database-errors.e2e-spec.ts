/**
 * E2E — database errors never reach a client with SQL, and an account with a user is deleted only
 * after its user (T-510).
 *
 * Real `AppModule`, real database, real HTTP pipeline and real `@Auth` guards (bearer tokens signed
 * by the real signer, see `authentication-access-token.fixture.ts`). Every row it creates is keyed
 * to ids generated per run and removed by `afterAll`.
 *
 * Group A — the global `DatabaseExceptionFilter` (invalid uuid, FK violation, out-of-range value,
 * unique violation raised by the repository), over GraphQL and REST.
 * Group B — `iamDeleteAccountById` refuses an account with a user; `iamDeleteUserById` deletes the
 * user (revoking sessions, honouring the permission and the constraint) and the account follows.
 */
import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

const ADMIN_PERMISSIONS = [
  'iam.account.delete',
  'iam.user.delete',
  'iam.tag.get',
  'iam.tag.create',
  'iam.permission.create',
  'reporting.reportCategory.get',
];

/** Anything a database error could leak: SQL text, table names, the driver's own wording. */
const LEAK_PATTERN =
  /select |insert into|delete from|failed query|params:|iam_tag|iam_permission|iam_account|iam_user|violates|syntax for type|out of range|reporting_report_category/i;

describe('database errors and the account/user delete order (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const RUN_KEY = randomUUID().slice(0, 8);
  const ADMIN_ID = randomUUID();
  let adminToken: string;

  const accountIds: string[] = [ADMIN_ID];
  const tagNames: string[] = [];

  const graphql = (token: string, query: string, variables?: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ query, variables });

  /** The status and translation the global handler reads from `extensions.originalError`. */
  const originalErrorOf = (res: request.Response) => {
    const error = res.body.errors?.[0];
    expect(error).toBeDefined();
    return error.extensions.originalError as {
      statusCode: number;
      translation?: string;
      params?: Record<string, unknown>;
    };
  };

  const insertAccount = async (id: string, permissions: string[]) => {
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, 'USER', ${`e2e-t510-${id}@test.local`}, ${`e2e-t510-${id}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[],
        ${JSON.stringify({ all: permissions })}::jsonb, ARRAY[]::uuid[], NOW()
      )
    `);
  };

  /** An account with a user; `userName` lets a test plant a value in a text column. */
  const createPrincipal = async (options: { permissions?: string[]; userName?: string } = {}) => {
    const accountId = randomUUID();
    const userId = randomUUID();
    accountIds.push(accountId);
    await insertAccount(accountId, options.permissions ?? []);
    await db.execute(sql`
      INSERT INTO iam_user (id, account_id, name, password, created_at)
      VALUES (${userId}, ${accountId}, ${options.userName ?? 'E2E T-510'}, 'not-a-real-hash', NOW())
    `);
    return { accountId, userId };
  };

  const count = async (table: 'iam_user' | 'iam_account', id: string): Promise<number> => {
    const { rows } = await db.execute<{ total: string }>(
      sql`SELECT count(*)::text AS total FROM ${sql.raw(table)} WHERE id = ${id}`,
    );
    return Number(rows[0].total);
  };

  const accountRow = async (id: string) => {
    const { rows } = await db.execute<{ type: string; is_active: boolean; d_tenants: string[] }>(
      sql`SELECT type, is_active, d_tenants FROM iam_account WHERE id = ${id}`,
    );
    return rows[0];
  };

  const DELETE_USER = `mutation ($id: ID!, $constraint: QueryStatementInput) {
    iamDeleteUserById(id: $id, constraint: $constraint) { id }
  }`;
  const DELETE_ACCOUNT = `mutation ($id: ID!) { iamDeleteAccountById(id: $id) { id } }`;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-t510-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    const publicKeyPath = join(tmpKeysDir, 'oauth-public.key');
    writeFileSync(privateKeyPath, privateKey);
    writeFileSync(publicKeyPath, publicKey);
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;
    process.env.OAUTH_PUBLIC_KEY_PATH = publicKeyPath;

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    // Creating a permission with roles requires the caller to hold that same permission name.
    await insertAccount(ADMIN_ID, [...ADMIN_PERMISSIONS, `e2e-t510-${RUN_KEY}`]);
    adminToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: ADMIN_ID })).token;
  }, 60_000);

  afterAll(async () => {
    try {
      if (db) {
        await deleteAccessTokenFixtures(db);
        const accounts = sql.join(
          accountIds.map((id) => sql`${id}`),
          sql`, `,
        );
        await db.execute(sql`DELETE FROM o_auth_session WHERE account_id IN (${accounts})`);
        await db.execute(sql`DELETE FROM o_auth_access_token WHERE account_id IN (${accounts})`);
        await db.execute(sql`DELETE FROM iam_user WHERE account_id IN (${accounts})`);
        await db.execute(sql`DELETE FROM iam_account WHERE id IN (${accounts})`);
        await db.execute(sql`DELETE FROM iam_permission WHERE name LIKE 'e2e-t510-%'`);
        for (const name of tagNames) {
          await db.execute(sql`DELETE FROM iam_tag WHERE name = ${name}`);
        }
      }
    } finally {
      delete process.env.OAUTH_STRATEGY;
      delete process.env.OAUTH_PRIVATE_KEY_PATH;
      delete process.env.OAUTH_PUBLIC_KEY_PATH;
      rmSync(tmpKeysDir, { recursive: true, force: true });
      await app?.close();
    }
  }, 30_000);

  describe('group A — database errors are generic, over GraphQL and REST', () => {
    it('answers 400 without SQL for a malformed uuid (GraphQL)', async () => {
      const res = await graphql(
        adminToken,
        `
          query ($id: ID) {
            iamFindTagById(id: $id) {
              id
            }
          }
        `,
        { id: 'not-a-uuid' },
      );

      expect(originalErrorOf(res)).toMatchObject({
        statusCode: 400,
        translation: 'Errors.DatabaseInvalidInput',
      });
      // The whole body, `extensions.stacktrace` included when GRAPHQL_DEBUG is on.
      expect(JSON.stringify(res.body)).not.toMatch(LEAK_PATTERN);
    });

    it('answers 400 without SQL for a malformed uuid (REST)', async () => {
      const res = await request(app.getHttpServer())
        .post('/reporting/report-category/find/not-a-uuid')
        .set('Authorization', `Bearer ${adminToken}`)
        .set('Content-Type', 'application/json')
        .send({});

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ translation: 'Errors.DatabaseInvalidInput' });
      expect(JSON.stringify(res.body)).not.toMatch(LEAK_PATTERN);
    });

    it('answers a generic 500 carrying the correlation id for a missing relation (GraphQL)', async () => {
      const res = await graphql(
        adminToken,
        `
          mutation ($payload: IamCreatePermissionInput!) {
            iamCreatePermission(payload: $payload) {
              id
            }
          }
        `,
        {
          payload: {
            id: randomUUID(),
            name: `e2e-t510-${RUN_KEY}`,
            boundedContextId: randomUUID(),
            roleIds: [randomUUID()],
          },
        },
      );

      const original = originalErrorOf(res);
      expect(original).toMatchObject({ statusCode: 500, translation: 'Errors.DatabaseError' });
      expect(original.params?.correlationId).toEqual(expect.any(String));
      expect(res.headers['x-correlation-id']).toBe(original.params?.correlationId);
      expect(JSON.stringify(res.body)).not.toMatch(LEAK_PATTERN);
    });

    it('answers a generic 500 carrying the correlation id for an out-of-range value (REST)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/reporting/report-category/find/${randomUUID()}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .set('Content-Type', 'application/json')
        .send({ constraint: { where: { rowId: { eq: '99999999999999999999' } } } });

      expect(res.status).toBe(500);
      expect(res.body).toMatchObject({ translation: 'Errors.DatabaseError' });
      expect(res.body.params.correlationId).toBe(res.headers['x-correlation-id']);
      expect(JSON.stringify(res.body)).not.toMatch(LEAK_PATTERN);
    });

    it('keeps the 409 Errors.UniqueConstraint for a unique violation raised by the repository', async () => {
      const name = `e2e-t510-${RUN_KEY}`;
      tagNames.push(name);
      const create = `mutation ($payload: IamCreateTagInput!) { iamCreateTag(payload: $payload) { id } }`;

      await graphql(adminToken, create, { payload: { id: randomUUID(), name } }).expect(200);
      const res = await graphql(adminToken, create, { payload: { id: randomUUID(), name } });

      expect(originalErrorOf(res)).toMatchObject({
        statusCode: 409,
        translation: 'Errors.UniqueConstraint',
      });
    });
  });

  describe('group B — the user is deleted before its account', () => {
    it('refuses to delete an account that has a user and leaves everything intact', async () => {
      const { accountId, userId } = await createPrincipal();
      const before = await accountRow(accountId);

      const res = await graphql(adminToken, DELETE_ACCOUNT, { id: accountId });

      expect(originalErrorOf(res)).toMatchObject({
        statusCode: 409,
        translation: 'iam.error.accountHasUser',
      });
      expect(await count('iam_account', accountId)).toBe(1);
      expect(await count('iam_user', userId)).toBe(1);
      expect(await accountRow(accountId)).toEqual(before);
    });

    it('deletes the user, keeps the account unchanged and revokes its tokens, then deletes the account', async () => {
      const { accountId, userId } = await createPrincipal();
      const { jti, token } = await createAccessTokenFixture(db, jwtSigner, { accountId });
      const before = await accountRow(accountId);

      await graphql(adminToken, DELETE_USER, { id: userId }).expect(200);

      expect(await count('iam_user', userId)).toBe(0);
      expect(await accountRow(accountId)).toEqual(before);
      const { rows } = await db.execute<{ is_revoked: boolean }>(
        sql`SELECT is_revoked FROM o_auth_access_token WHERE id = ${jti}`,
      );
      expect(rows[0].is_revoked).toBe(true);
      await request(app.getHttpServer())
        .get('/iam/account/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);

      const res = await graphql(adminToken, DELETE_ACCOUNT, { id: accountId });

      expect(res.body.errors).toBeUndefined();
      expect(await count('iam_account', accountId)).toBe(0);
    });

    it('refuses the user delete to a caller without iam.user.delete', async () => {
      const { userId } = await createPrincipal();
      const { accountId: callerId } = await createPrincipal({
        permissions: ['iam.account.delete'],
      });
      const { token } = await createAccessTokenFixture(db, jwtSigner, { accountId: callerId });

      const res = await graphql(token, DELETE_USER, { id: userId });

      expect(res.body.errors).toBeDefined();
      expect(await count('iam_user', userId)).toBe(1);
    });

    it('never deletes a different user when the constraint aliases a column holding its id', async () => {
      const victim = await createPrincipal();
      // The attacker-controlled column: this user's name IS the victim's user id.
      const target = await createPrincipal({ userName: victim.userId });

      await graphql(adminToken, DELETE_USER, {
        id: target.userId,
        constraint: { aggregation: { fields: [{ fn: 'max', field: 'name', as: 'id' }] } },
      });

      expect(await count('iam_user', victim.userId)).toBe(1);
      expect(await count('iam_account', victim.accountId)).toBe(1);
    });
  });
});
