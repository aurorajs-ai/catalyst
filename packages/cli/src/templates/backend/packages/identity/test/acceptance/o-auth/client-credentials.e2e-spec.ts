/**
 * E2E — OAuth 2.0 client credentials grant (change `add-oauth-client-credentials-grant`, T-279).
 *
 * Proves, through a fully-booted `AppModule`, a real database and the real HTTP pipeline, that a
 * confidential client can exchange its credentials for an access token that acts as its SERVICE
 * account:
 *
 *   - the token is issued over `POST /o-auth/token` with HTTP Basic, with no refresh token
 *   - the bearer authorizes by the SERVICE account's permissions (allowed vs Forbidden on real `@Auth` GraphQL operations)
 *   - wrong secret and unknown client are indistinguishable, and carry `WWW-Authenticate: Basic`
 *   - an application without the grant, a public application, a client with no SERVICE account and
 *     a client with two are all refused, and a refusal never persists a credential or token row
 *
 * FIXTURE ISOLATION. Everything the suite touches is owned by it (own applications, clients,
 * accounts, role, tokens) and keyed to ids generated per run; `afterAll` removes it. The SERVICE
 * account gets its permission through a ROLE: the issuance recomputes `dPermissions` from the
 * account's roles, so a raw `d_permissions` seed alone is overwritten with an empty snapshot. The
 * only borrowed row is the seeded `iam.tag.get` permission, looked up by name, never modified.
 */

// Hoisted above the imports: the throttle limit is read when its module loads. The token endpoint
// allows 5 requests per minute per IP by default, below what this suite issues from one address.
vi.hoisted(() => {
  process.env.THROTTLE_OAUTH_TOKEN_LIMIT = '1000';
});

import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { sql, type SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';

const GRANTED_PERMISSION = 'iam.tag.get';
const SECRET = 'e2e-client-credentials-secret';

const basic = (clientId: string, secret: string): string =>
  `Basic ${Buffer.from(`${clientId}:${secret}`).toString('base64')}`;

describe('o-auth — client credentials grant (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let tmpKeysDir: string;

  const RUN_KEY = randomUUID().slice(0, 8);
  const ROLE_ID = randomUUID();

  const applicationIds: string[] = [];
  const clientIds: string[] = [];
  const accountIds: string[] = [];

  interface Provisioned {
    code: string;
    applicationId: string;
    /** `CLIENT_CREDENTIALS` client; `null` when the application only holds an authorization-code one. */
    clientId: string | null;
  }

  let confidential: Provisioned;
  let serviceId: string;

  const deleteAllScoped = async (statements: SQL[]): Promise<void> => {
    const failures: string[] = [];
    for (const statement of statements) {
      try {
        await db.execute(statement);
      } catch (error) {
        failures.push(error instanceof Error ? error.message : String(error));
      }
    }
    if (failures.length > 0) {
      throw new Error(`e2e cleanup left rows behind:\n- ${failures.join('\n- ')}`);
    }
  };

  const ids = (values: string[]): SQL =>
    sql.join(
      values.map((id) => sql`${id}`),
      sql`, `,
    );

  /**
   * One application with one client of `grantType`, bound by the pivot. `row_id` is omitted, as in
   * the sibling suites.
   */
  const provisionApplication = async (options: {
    method: 'CLIENT_SECRET_BASIC' | 'NONE';
    grantType: 'CLIENT_CREDENTIALS' | 'AUTHORIZATION_CODE';
    label: string;
    clientIsActive?: boolean;
  }): Promise<Provisioned> => {
    const applicationId = randomUUID();
    const code = `e2e-cc-${options.label}-${RUN_KEY}`;
    const clientId = randomUUID();
    const secretHash = options.method === 'NONE' ? null : bcrypt.hashSync(SECRET, 10);

    await db.execute(sql`
      INSERT INTO o_auth_application (id, code, name, token_endpoint_auth_method, secret, created_at)
      VALUES (${applicationId}, ${code}, ${`E2E CC ${options.label}`}, ${options.method}, ${secretHash}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, created_at)
      VALUES (${clientId}, ${options.grantType}, ${`E2E CC ${options.label} client`}, false, ${options.clientIsActive ?? true}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_application_client (application_id, client_id)
      VALUES (${applicationId}, ${clientId})
    `);

    applicationIds.push(applicationId);
    clientIds.push(clientId);
    return {
      code,
      applicationId,
      clientId: options.grantType === 'CLIENT_CREDENTIALS' ? clientId : null,
    };
  };

  /** A SERVICE account with no user, bound to `clientId`, holding `GRANTED_PERMISSION` via the role. */
  const insertServiceAccount = async (clientId: string, isActive = true): Promise<string> => {
    const id = randomUUID();
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, 'SERVICE', ${`e2e-cc-${id}@test.local`}, ${`e2e-cc-${id}`},
        ${isActive}, ${clientId}, ARRAY[]::varchar[], '{"all":[]}'::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
    await db.execute(sql`
      INSERT INTO iam_role_account (role_id, account_id) VALUES (${ROLE_ID}, ${id})
    `);
    accountIds.push(id);
    return id;
  };

  const tokenRequest = (authorization: string | null, fields: Record<string, string>) => {
    const req = request(app.getHttpServer())
      .post('/o-auth/token')
      .set('Content-Type', 'application/x-www-form-urlencoded');
    if (authorization) req.set('Authorization', authorization);
    return req.send(new URLSearchParams(fields).toString());
  };

  const clientCredentials = (code: string, secret = SECRET, extra: Record<string, string> = {}) =>
    tokenRequest(basic(code, secret), { grant_type: 'client_credentials', ...extra });

  const countRows = async (statement: SQL): Promise<number> => {
    const result = await db.execute<{ count: string | number }>(statement);
    return Number(result.rows[0].count);
  };

  const credentialRowsOf = (accountIdsToCount: string[]) =>
    countRows(
      sql`SELECT COUNT(*)::int AS count FROM o_auth_credential WHERE account_id IN (${ids(accountIdsToCount)})`,
    );

  const accessRowsOf = (clientIdsToCount: string[]) =>
    countRows(
      sql`SELECT COUNT(*)::int AS count FROM o_auth_access_token WHERE client_id IN (${ids(clientIdsToCount)})`,
    );

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-client-credentials-keys-'));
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

    // The role carries the only permission the SERVICE accounts hold. The permission row is the
    // seeded one: looked up, never created or removed here.
    const permission = await db.execute<{ id: string }>(
      sql`SELECT id FROM iam_permission WHERE name = ${GRANTED_PERMISSION}`,
    );
    const permissionId = permission.rows[0]?.id;
    if (!permissionId) {
      throw new Error(
        `Seeded permission "${GRANTED_PERMISSION}" not found; boot the seeders first`,
      );
    }
    await db.execute(sql`
      INSERT INTO iam_role (id, name, is_master, created_at)
      VALUES (${ROLE_ID}, ${`e2e-cc-role-${RUN_KEY}`}, false, NOW())
    `);
    await db.execute(sql`
      INSERT INTO iam_permission_role (permission_id, role_id) VALUES (${permissionId}, ${ROLE_ID})
    `);

    confidential = await provisionApplication({
      method: 'CLIENT_SECRET_BASIC',
      grantType: 'CLIENT_CREDENTIALS',
      label: 'main',
    });
    serviceId = await insertServiceAccount(confidential.clientId as string);
  }, 60_000);

  afterAll(async () => {
    try {
      if (db) {
        const accounts = ids(accountIds.length > 0 ? accountIds : [randomUUID()]);
        const clients = ids(clientIds.length > 0 ? clientIds : [randomUUID()]);
        const applications = ids(applicationIds.length > 0 ? applicationIds : [randomUUID()]);
        await deleteAllScoped([
          sql`DELETE FROM o_auth_credential WHERE account_id IN (${accounts})`,
          sql`DELETE FROM o_auth_access_token WHERE client_id IN (${clients})`,
          sql`DELETE FROM iam_role_account WHERE role_id = ${ROLE_ID}`,
          sql`DELETE FROM iam_account WHERE id IN (${accounts})`,
          sql`DELETE FROM iam_permission_role WHERE role_id = ${ROLE_ID}`,
          sql`DELETE FROM iam_role WHERE id = ${ROLE_ID}`,
          sql`DELETE FROM o_auth_application_client WHERE application_id IN (${applications})`,
          sql`DELETE FROM o_auth_client WHERE id IN (${clients})`,
          sql`DELETE FROM o_auth_application WHERE id IN (${applications})`,
        ]);
      }
    } finally {
      delete process.env.OAUTH_STRATEGY;
      delete process.env.OAUTH_PRIVATE_KEY_PATH;
      delete process.env.OAUTH_PUBLIC_KEY_PATH;
      rmSync(tmpKeysDir, { recursive: true, force: true });
      await app?.close();
    }
  }, 30_000);

  describe('request budget', () => {
    it('gives the confidential budget to a registered confidential application only', async () => {
      const publicApplication = await provisionApplication({
        method: 'NONE',
        grantType: 'CLIENT_CREDENTIALS',
        label: 'budget',
      });
      const limitOf = async (code: string) =>
        (await clientCredentials(code, 'wrong')).headers['x-ratelimit-limit'];

      expect(await limitOf(confidential.code)).toBe('120');
      expect(await limitOf(publicApplication.code)).toBe('1000');
      expect(await limitOf(`invented-${RUN_KEY}`)).toBe('1000');
      expect(await limitOf('nul\0byte')).toBe('1000');
    });
  });

  describe('token issuance', () => {
    it('issues an access token with no refresh token and writes the audit rows', async () => {
      const res = await clientCredentials(confidential.code);

      expect(res.status).toBe(200);
      expect(res.body.token_type).toBe('Bearer');
      expect(res.body.expires_in).toBeGreaterThan(0);
      expect(res.body.access_token).toEqual(expect.any(String));
      expect(res.body).not.toHaveProperty('refresh_token');
      expect(res.headers['cache-control']).toBe('no-store');

      const [, payload] = (res.body.access_token as string).split('.');
      const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
        sub: string;
        jti: string;
        client_id: string;
        aud: string;
      };
      expect(claims.sub).toBe(serviceId);
      expect(claims.client_id).toBe(confidential.code);
      expect(claims.aud).toBe(confidential.code);

      const access = await db.execute<{ account_id: string; client_id: string }>(
        sql`SELECT account_id, client_id FROM o_auth_access_token WHERE id = ${claims.jti}`,
      );
      expect(access.rows).toEqual([{ account_id: serviceId, client_id: confidential.clientId }]);

      const refresh = await db.execute<{ id: string }>(
        sql`SELECT id FROM o_auth_refresh_token WHERE access_token_id = ${claims.jti}`,
      );
      expect(refresh.rows).toHaveLength(0);

      const credential = await db.execute<Record<string, unknown>>(
        sql`SELECT grant_type, account_id, refresh_token_id, impersonator_account_id
            FROM o_auth_credential WHERE access_token_id = ${claims.jti}`,
      );
      expect(credential.rows).toEqual([
        {
          grant_type: 'CLIENT_CREDENTIALS',
          account_id: serviceId,
          refresh_token_id: null,
          impersonator_account_id: null,
        },
      ]);
    });

    it('ignores a scope parameter', async () => {
      const res = await clientCredentials(confidential.code, SECRET, { scope: 'invoices:read' });

      expect(res.status).toBe(200);
      expect(res.body).not.toHaveProperty('scope');
      const [, payload] = (res.body.access_token as string).split('.');
      const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      expect(claims).not.toHaveProperty('scope');
    });
  });

  describe('the token acts as the SERVICE account', () => {
    const PAGINATE_TAGS = `query ($query: QueryStatementInput) { iamPaginateTags(query: $query) { total } }`;
    const PAGINATE_ROLES = `query ($query: QueryStatementInput) { iamPaginateRoles(query: $query) { total } }`;

    it('is accepted by an operation whose permission the account holds through its role', async () => {
      const issued = await clientCredentials(confidential.code);

      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${issued.body.access_token}`)
        .set('Content-Type', 'application/json')
        .send({ query: PAGINATE_TAGS, variables: { query: { limit: 1 } } })
        .expect(200);

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.iamPaginateTags).toEqual({ total: expect.any(Number) });
    });

    it('is refused as Forbidden by an operation requiring a permission the account lacks', async () => {
      const issued = await clientCredentials(confidential.code);

      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${issued.body.access_token}`)
        .set('Content-Type', 'application/json')
        .send({ query: PAGINATE_ROLES, variables: { query: { limit: 1 } } })
        .expect(200); // GraphQL transport: errors travel in the body, HTTP status stays 200

      // 403 proves the bearer was accepted and only the permission check refused it; an `invalid_token` is a 401.
      expect(res.body.data?.iamPaginateRoles).toBeFalsy();
      expect(res.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(403);
      expect(res.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
    });
  });

  describe('client authentication', () => {
    it('answers a wrong secret and an unknown client with the same 401 body and a Basic challenge', async () => {
      const credentialsBefore = await credentialRowsOf([serviceId]);
      const accessBefore = await accessRowsOf([confidential.clientId as string]);

      const wrongSecret = await clientCredentials(confidential.code, 'not-the-secret');
      const unknownClient = await clientCredentials(`ghost-${RUN_KEY}`);

      for (const res of [wrongSecret, unknownClient]) {
        expect(res.status).toBe(401);
        expect(res.body.error).toBe('invalid_client');
        expect(res.headers['www-authenticate']).toMatch(/^Basic /);
      }
      expect(wrongSecret.body).toEqual(unknownClient.body);
      expect(await credentialRowsOf([serviceId])).toBe(credentialsBefore);
      expect(await accessRowsOf([confidential.clientId as string])).toBe(accessBefore);
    });

    it('sends no Basic challenge when the client is identified only by the client_id parameter', async () => {
      const res = await tokenRequest(null, {
        grant_type: 'client_credentials',
        client_id: confidential.code,
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('invalid_client');
      expect(res.headers['www-authenticate']).toBeUndefined();
    });
  });

  describe('refusals that persist nothing', () => {
    it('refuses an application without a CLIENT_CREDENTIALS client with unauthorized_client', async () => {
      const noGrant = await provisionApplication({
        method: 'CLIENT_SECRET_BASIC',
        grantType: 'AUTHORIZATION_CODE',
        label: 'nogrant',
      });

      const res = await clientCredentials(noGrant.code);

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('unauthorized_client');
    });

    it('refuses a public (NONE) application even though it holds a client and a SERVICE account', async () => {
      const publicApp = await provisionApplication({
        method: 'NONE',
        grantType: 'CLIENT_CREDENTIALS',
        label: 'public',
      });
      const publicServiceId = await insertServiceAccount(publicApp.clientId as string);

      const res = await tokenRequest(null, {
        grant_type: 'client_credentials',
        client_id: publicApp.code,
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('unauthorized_client');
      expect(await credentialRowsOf([publicServiceId])).toBe(0);
      expect(await accessRowsOf([publicApp.clientId as string])).toBe(0);
    });

    it('refuses a client with no SERVICE account with unauthorized_client', async () => {
      const lonely = await provisionApplication({
        method: 'CLIENT_SECRET_BASIC',
        grantType: 'CLIENT_CREDENTIALS',
        label: 'noservice',
      });
      // Neither an inactive SERVICE account nor a USER account may stand in for the missing one.
      const inactiveId = await insertServiceAccount(lonely.clientId as string, false);
      const userId = randomUUID();
      await db.execute(sql`
        INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
        VALUES (
          ${userId}, 'USER', ${`e2e-cc-${userId}@test.local`}, ${`e2e-cc-${userId}`},
          true, ${lonely.clientId}, ARRAY[]::varchar[], '{"all":[]}'::jsonb, ARRAY[]::uuid[], NOW()
        )
      `);
      accountIds.push(userId);

      const res = await clientCredentials(lonely.code);

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('unauthorized_client');
      expect(await credentialRowsOf([inactiveId, userId])).toBe(0);
      expect(await accessRowsOf([lonely.clientId as string])).toBe(0);
    });

    it('treats an inactive CLIENT_CREDENTIALS client as nonexistent even with an active SERVICE account', async () => {
      const dormant = await provisionApplication({
        method: 'CLIENT_SECRET_BASIC',
        grantType: 'CLIENT_CREDENTIALS',
        label: 'inactiveclient',
        clientIsActive: false,
      });
      const dormantServiceId = await insertServiceAccount(dormant.clientId as string);

      const res = await clientCredentials(dormant.code);

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('unauthorized_client');
      expect(await credentialRowsOf([dormantServiceId])).toBe(0);
      expect(await accessRowsOf([dormant.clientId as string])).toBe(0);
    });

    it('fails closed with a 500 when the client has two active SERVICE accounts', async () => {
      const crowded = await provisionApplication({
        method: 'CLIENT_SECRET_BASIC',
        grantType: 'CLIENT_CREDENTIALS',
        label: 'twoservice',
      });
      const first = await insertServiceAccount(crowded.clientId as string);
      const second = await insertServiceAccount(crowded.clientId as string);

      const res = await clientCredentials(crowded.code);

      expect(res.status).toBe(500);
      expect(await credentialRowsOf([first, second])).toBe(0);
      expect(await accessRowsOf([crowded.clientId as string])).toBe(0);
    });
  });
});
