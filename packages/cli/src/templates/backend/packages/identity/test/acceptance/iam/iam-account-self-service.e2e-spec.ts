/**
 * E2E — account self-service profile (change `add-iam-account-self-service-profile`, T-229).
 *
 * Proves, through a fully-booted `AppModule`, a real database and the real HTTP pipeline, that an
 * authenticated account manages its own data, photo and password and nothing else:
 *
 *   - a REST body `id` never selects the target, and privileged keys are never written
 *   - a principal WITHOUT any `iam.account.*` permission succeeds (`@Auth()` carries no permission)
 *   - a wrong current password is the translated 400 and counts as a failed login attempt
 *   - a successful change ends the calling access token, the refresh token and the hub session
 *   - a `managedBy` account edits its own profile, while `iamUpdateAccountById` on itself stays 409
 *   - an SVG data URI is refused; a valid WebP data URI is read back through `iamMeAvatarAccount`
 *   - `iamMeAccount` shows the new name right after `iamUpdateMeAccount` (principal cache evicted)
 *   - an account page that loads the user carries no `avatar`
 *
 * FIXTURE ISOLATION. Everything the suite touches is owned by it (own application, client,
 * accounts, tokens, sessions) and keyed to ids generated per run; `afterAll` removes it. The
 * principals under test authenticate through the real flow (`POST /o-auth/sign-in` ->
 * `GET /o-auth/authorize` -> `POST /o-auth/token`), so their bearers are real, revocable tokens;
 * the administrator that reads the listings gets a bearer from the shared access-token fixture.
 *
 * Runs against the shared database: it is executed by the owner, not by CI.
 */

// Hoisted above the imports: the throttle limits are read when their modules load, so a plain
// assignment in `beforeAll` would be too late. The token endpoint allows 5 requests per minute
// per IP by default, far below what this suite issues from one address.
vi.hoisted(() => {
  process.env.THROTTLE_OAUTH_TOKEN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_AUTHORIZE_LIMIT = '1000';
});

// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { sql, type SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createHash, generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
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

const ADMIN_PERMISSIONS = ['iam.user.get', 'iam.account.get'];
const ACCOUNT_UPDATE_PERMISSION = 'iam.account.update';

const ALLOWED_ORIGIN = 'https://hub.e2e-self-service.test';
const REDIRECT_URI = 'https://app.e2e-self-service.test/auth/callback';

// Real 8x8 images (encoded by sips / cwebp).
const WEBP_DATA_URI =
  'data:image/webp;base64,UklGRjgAAABXRUJQVlA4ICwAAACQAQCdASoIAAgAAgA0JaACdLoAA5gA/u3O39ahGHM5v/rgP/nAf/OA/lYAAA==';
const SVG_DATA_URI = `data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>').toString('base64')}`;

const base64Url = (buffer: Buffer): string => buffer.toString('base64url');

describe('iam/account — self-service profile (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const RUN_KEY = randomUUID().slice(0, 8);
  const APP_ID = randomUUID();
  const CODE_CLIENT_ID = randomUUID();
  const APP_CODE = `e2e-self-service-${RUN_KEY}`;
  const PASSWORD = 'e2e-self-service-password-123';
  const NEW_PASSWORD = 'e2e-self-service-password-456';

  const ADMIN_ID = randomUUID();
  let adminToken: string;

  interface Principal {
    accountId: string;
    userId: string;
    username: string;
  }
  const principals: Principal[] = [];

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

  const insertAccount = async (
    id: string,
    permissions: string[],
    managedBy: string | null = null,
  ) => {
    const dPermissions = JSON.stringify({ all: permissions });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, managed_by, created_at)
      VALUES (
        ${id}, 'USER', ${`e2e-self-service-${id}@test.local`}, ${`e2e-self-service-${id}`},
        true, ${CODE_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], ${managedBy}, NOW()
      )
    `);
  };

  /** A fresh account + user with a known password; one per test so no state leaks between them. */
  const createPrincipal = async (
    options: { permissions?: string[]; managedBy?: string } = {},
  ): Promise<Principal> => {
    const accountId = randomUUID();
    const userId = randomUUID();
    const username = `e2e-self-service-${accountId}`;
    await insertAccount(accountId, options.permissions ?? [], options.managedBy ?? null);
    await db.execute(sql`
      INSERT INTO iam_user (id, account_id, name, password, created_at)
      VALUES (${userId}, ${accountId}, 'E2E Self Service', ${bcrypt.hashSync(PASSWORD, 10)}, NOW())
    `);
    const principal = { accountId, userId, username };
    principals.push(principal);
    return principal;
  };

  const form = (fields: Record<string, string>) => new URLSearchParams(fields).toString();

  const signIn = (username: string, password: string) =>
    request(app.getHttpServer())
      .post('/o-auth/sign-in')
      .set('Origin', ALLOWED_ORIGIN)
      .send({ username, password });

  const sessionCookieOf = (res: request.Response): string => {
    const cookies = ([] as string[]).concat(res.headers['set-cookie'] ?? []);
    const hubSession = cookies.find((cookie) => cookie.startsWith('hub_session='));
    if (!hubSession) throw new Error('Expected a hub_session cookie on the response');
    return hubSession.split(';')[0];
  };

  const challengeOf = (verifier: string): string =>
    base64Url(createHash('sha256').update(verifier).digest());

  /** `GET /o-auth/authorize` presenting `cookie`; returns the redirect target. */
  const authorize = async (cookie: string, codeChallenge = challengeOf('unused-verifier')) => {
    const res = await request(app.getHttpServer())
      .get('/o-auth/authorize')
      .set('Cookie', cookie)
      .query({
        client_id: APP_CODE,
        redirect_uri: REDIRECT_URI,
        response_type: 'code',
        state: 'e2e-state',
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
      })
      .expect(302);
    return new URL(res.headers.location);
  };

  /** The public client's token call: form body with `client_id`, never an `Authorization` header. */
  const tokenRequest = (fields: Record<string, string>) =>
    request(app.getHttpServer())
      .post('/o-auth/token')
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .send(form({ client_id: APP_CODE, ...fields }));

  const refreshGrant = (refreshToken: string) =>
    tokenRequest({ grant_type: 'refresh_token', refresh_token: refreshToken });

  /** The real flow: sign-in, authorize with the cookie and a PKCE challenge, token with the verifier. */
  const login = async (principal: Principal) => {
    const signedIn = await signIn(principal.username, PASSWORD).expect(204);
    const sessionCookie = sessionCookieOf(signedIn);
    const verifier = base64Url(randomBytes(32));
    const code = (await authorize(sessionCookie, challengeOf(verifier))).searchParams.get('code');
    expect(code).toEqual(expect.any(String));
    const res = await tokenRequest({
      grant_type: 'authorization_code',
      code: code as string,
      redirect_uri: REDIRECT_URI,
      code_verifier: verifier,
    });
    expect([200, 201]).toContain(res.status);
    return { ...(res.body as { access_token: string; refresh_token: string }), sessionCookie };
  };

  const bearer = (token: string) => `Bearer ${token}`;

  /** Any bearer-protected endpoint with no permission requirement. */
  const me = (accessToken: string) =>
    request(app.getHttpServer()).get('/iam/account/me').set('Authorization', bearer(accessToken));

  const updateMe = (accessToken: string, body: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/iam/account/update-me')
      .set('Authorization', bearer(accessToken))
      .set('Content-Type', 'application/json')
      .send(body);

  const changePassword = (accessToken: string, body: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/iam/account/change-password-me')
      .set('Authorization', bearer(accessToken))
      .set('Content-Type', 'application/json')
      .send(body);

  const graphql = (accessToken: string, query: string, variables?: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', bearer(accessToken))
      .set('Content-Type', 'application/json')
      .send({ query, variables });

  const accountRow = async (accountId: string) => {
    const { rows } = await db.execute<{
      username: string;
      email: string;
      is_active: boolean;
      scopes: string[] | null;
      managed_by: string | null;
    }>(
      sql`SELECT username, email, is_active, scopes, managed_by FROM iam_account WHERE id = ${accountId}`,
    );
    return rows[0];
  };

  const userRow = async (userId: string) => {
    const { rows } = await db.execute<{
      name: string;
      mobile: string | null;
      avatar: string | null;
      password: string;
      failed_login_attempts: number;
    }>(
      sql`SELECT name, mobile, avatar, password, failed_login_attempts FROM iam_user WHERE id = ${userId}`,
    );
    return rows[0];
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';
    process.env.APP_CORS_ORIGIN = ALLOWED_ORIGIN;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-self-service-keys-'));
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
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    // A public application (no secret) and its AUTHORIZATION_CODE client, bound by the pivot.
    await db.execute(sql`
      INSERT INTO o_auth_application (id, code, name, token_endpoint_auth_method, is_master, created_at)
      VALUES (${APP_ID}, ${APP_CODE}, 'E2E Self Service', 'NONE', false, NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, redirect, created_at)
      VALUES (${CODE_CLIENT_ID}, 'AUTHORIZATION_CODE', 'E2E Self Service Code Grant', false, true, ${REDIRECT_URI}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_application_client (application_id, client_id)
      VALUES (${APP_ID}, ${CODE_CLIENT_ID})
    `);

    await insertAccount(ADMIN_ID, ADMIN_PERMISSIONS);
    adminToken = (
      await createAccessTokenFixture(db, jwtSigner, {
        accountId: ADMIN_ID,
        clientId: CODE_CLIENT_ID,
        clientCode: APP_CODE,
      })
    ).token;
  }, 60_000);

  afterAll(async () => {
    try {
      if (db) {
        await deleteAccessTokenFixtures(db);
        const accountIds = [ADMIN_ID, ...principals.map((principal) => principal.accountId)];
        const accounts = sql.join(
          accountIds.map((id) => sql`${id}`),
          sql`, `,
        );
        await deleteAllScoped([
          sql`DELETE FROM o_auth_credential WHERE account_id IN (${accounts})`,
          sql`DELETE FROM o_auth_refresh_token WHERE access_token_id IN (
            SELECT id FROM o_auth_access_token WHERE account_id IN (${accounts})
          )`,
          sql`DELETE FROM o_auth_access_token WHERE account_id IN (${accounts})`,
          sql`DELETE FROM o_auth_session WHERE account_id IN (${accounts})`,
          sql`DELETE FROM o_auth_authorization_code WHERE client_id = ${CODE_CLIENT_ID}`,
          sql`DELETE FROM iam_user WHERE account_id IN (${accounts})`,
          sql`DELETE FROM iam_account WHERE id IN (${accounts})`,
          sql`DELETE FROM o_auth_application_client WHERE application_id = ${APP_ID}`,
          sql`DELETE FROM o_auth_client WHERE id = ${CODE_CLIENT_ID}`,
          sql`DELETE FROM o_auth_application WHERE id = ${APP_ID}`,
        ]);
      }
    } finally {
      delete process.env.OAUTH_STRATEGY;
      delete process.env.APP_CORS_ORIGIN;
      delete process.env.OAUTH_PRIVATE_KEY_PATH;
      delete process.env.OAUTH_PUBLIC_KEY_PATH;
      rmSync(tmpKeysDir, { recursive: true, force: true });
      await app?.close();
    }
  }, 30_000);

  describe('the token account is the only target', () => {
    it('ignores a REST body id and privileged keys: only the token account changes, and only its personal data', async () => {
      const owner = await createPrincipal();
      const bystander = await createPrincipal();
      const { access_token } = await login(owner);

      await updateMe(access_token, {
        id: bystander.accountId,
        username: `${owner.username}-renamed`,
        isActive: false,
        scopes: ['admin'],
        user: { name: 'Renamed Owner', password: 'Hijacked-password-1!' },
      }).expect(201);

      const ownerAccount = await accountRow(owner.accountId);
      expect(ownerAccount.username).toBe(`${owner.username}-renamed`);
      expect(ownerAccount.is_active).toBe(true);
      expect(ownerAccount.scopes).toBeNull();

      const ownerUser = await userRow(owner.userId);
      expect(ownerUser.name).toBe('Renamed Owner');
      // The password key was dropped: the stored hash still verifies the original password.
      expect(await bcrypt.compare(PASSWORD, ownerUser.password)).toBe(true);

      const bystanderAccount = await accountRow(bystander.accountId);
      expect(bystanderAccount.username).toBe(bystander.username);
      expect((await userRow(bystander.userId)).name).toBe('E2E Self Service');
      // The owner's token still works: nothing was revoked.
      await me(access_token).expect(200);
    });

    it('needs no iam.account.* permission', async () => {
      const owner = await createPrincipal({ permissions: [] });
      const { access_token } = await login(owner);

      const res = await graphql(
        access_token,
        `
          mutation ($payload: IamUpdateMeAccountInput!) {
            iamUpdateMeAccount(payload: $payload) {
              id
              user {
                name
              }
            }
          }
        `,
        { payload: { user: { name: 'No Permissions Needed' } } },
      ).expect(200);

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.iamUpdateMeAccount).toEqual({
        id: owner.accountId,
        user: { name: 'No Permissions Needed' },
      });
    });

    it('rejects an unauthenticated call with 401 and writes nothing', async () => {
      await request(app.getHttpServer())
        .post('/iam/account/update-me')
        .set('Content-Type', 'application/json')
        .send({ username: 'nobody' })
        .expect(401);
      await request(app.getHttpServer()).get('/iam/account/me-avatar').expect(401);
    });
  });

  describe('change password', () => {
    it('refuses a wrong current password with the translated 400 and counts a failed login attempt', async () => {
      const owner = await createPrincipal();
      const { access_token } = await login(owner);
      const before = await userRow(owner.userId);

      const res = await changePassword(access_token, {
        currentPassword: 'not-the-password',
        newPassword: NEW_PASSWORD,
      }).expect(400);

      expect(res.body).toMatchObject({
        statusCode: 400,
        translation: 'iam.error.wrongCurrentPassword',
      });
      expect(res.body).not.toHaveProperty('placeholders');

      const after = await userRow(owner.userId);
      expect(after.password).toBe(before.password);
      expect(after.failed_login_attempts).toBe(1);
      await me(access_token).expect(200);
    });

    it('stores the new hash and ends the access token, the refresh token and the hub session', async () => {
      const owner = await createPrincipal();
      const { access_token, refresh_token, sessionCookie } = await login(owner);
      expect((await authorize(sessionCookie)).searchParams.get('code')).toEqual(expect.any(String));

      const res = await changePassword(access_token, {
        currentPassword: PASSWORD,
        newPassword: NEW_PASSWORD,
      }).expect(201);
      // Nest sends a boolean as its text, not as a JSON document.
      expect(res.text).toBe('true');

      const stored = await userRow(owner.userId);
      expect(stored.password).not.toBe(NEW_PASSWORD);
      expect(await bcrypt.compare(NEW_PASSWORD, stored.password)).toBe(true);
      expect(stored.failed_login_attempts).toBe(0);

      // The calling token is dead on the very next request, like every other session.
      const rejected = await me(access_token).expect(401);
      expect(rejected.body).toMatchObject({ statusCode: 401, error: 'invalid_token' });
      const refreshed = await refreshGrant(refresh_token).expect(400);
      expect(refreshed.body.error).toBe('invalid_grant');
      expect((await authorize(sessionCookie)).searchParams.get('code')).toBeNull();

      await signIn(owner.username, NEW_PASSWORD).expect(204);
    });
  });

  describe('managed accounts', () => {
    it('lets a managed account edit its own profile while iamUpdateAccountById on itself stays 409', async () => {
      const owner = await createPrincipal({ managedBy: 'business-partner-portal' });
      const { access_token } = await login(owner);

      // Granted AFTER the login: the authorization_code grant recomputes `d_permissions` from the
      // account's roles (none here) and persists it, so a permission seeded earlier is wiped.
      // Nothing has used the bearer yet, so no principal is cached and the next request loads this.
      const dPermissions = JSON.stringify({ all: [ACCOUNT_UPDATE_PERMISSION] });
      await db.execute(
        sql`UPDATE iam_account SET d_permissions = ${dPermissions}::jsonb WHERE id = ${owner.accountId}`,
      );

      await updateMe(access_token, { user: { mobile: '+34600111222' } }).expect(201);

      expect((await userRow(owner.userId)).mobile).toBe('+34600111222');
      expect((await accountRow(owner.accountId)).managed_by).toBe('business-partner-portal');

      const adminPath = await graphql(
        access_token,
        `
          mutation ($payload: IamUpdateAccountByIdInput!) {
            iamUpdateAccountById(payload: $payload) {
              id
            }
          }
        `,
        { payload: { id: owner.accountId, email: `admin-path-${owner.accountId}@test.local` } },
      ).expect(200); // GraphQL transport: errors travel in the body, HTTP status stays 200
      const adminPathError = adminPath.body.errors?.[0]?.extensions?.originalError;
      expect(adminPathError?.statusCode).toBe(409);
      expect(adminPathError?.translation).toBe('iam.error.managedRecordLocked');
      expect((await accountRow(owner.accountId)).email).toBe(
        `e2e-self-service-${owner.accountId}@test.local`,
      );
    });
  });

  describe('profile photo', () => {
    it('refuses an SVG data URI with the translated 400 and stores nothing', async () => {
      const owner = await createPrincipal();
      const { access_token } = await login(owner);

      const res = await updateMe(access_token, { user: { avatar: SVG_DATA_URI } }).expect(400);

      expect(res.body).toMatchObject({
        statusCode: 400,
        translation: 'iam.error.avatarInvalidType',
        params: { mimetype: 'image/svg+xml' },
      });
      expect((await userRow(owner.userId)).avatar).toBeNull();
    });

    it('stores a valid WebP data URI as received and returns it through iamMeAvatarAccount and REST', async () => {
      const owner = await createPrincipal();
      const { access_token } = await login(owner);

      await updateMe(access_token, { user: { avatar: WEBP_DATA_URI } }).expect(201);

      expect((await userRow(owner.userId)).avatar).toBe(WEBP_DATA_URI);

      const viaGraphql = await graphql(access_token, 'query { iamMeAvatarAccount }').expect(200);
      expect(viaGraphql.body.errors).toBeUndefined();
      expect(viaGraphql.body.data.iamMeAvatarAccount).toBe(WEBP_DATA_URI);

      const viaRest = await request(app.getHttpServer())
        .get('/iam/account/me-avatar')
        .set('Authorization', bearer(access_token))
        .expect(200);
      expect(viaRest.text).toBe(WEBP_DATA_URI);

      // null removes the photo.
      await updateMe(access_token, { user: { avatar: null } }).expect(201);
      const removed = await graphql(access_token, 'query { iamMeAvatarAccount }').expect(200);
      expect(removed.body.data.iamMeAvatarAccount).toBeNull();
    });
  });

  describe('principal refresh', () => {
    it('shows the new name in iamMeAccount right after iamUpdateMeAccount', async () => {
      const owner = await createPrincipal();
      const { access_token } = await login(owner);
      const meQuery = 'query { iamMeAccount { id user { name mobile } } }';

      // Warms the per-account principal cache with the old name.
      const before = await graphql(access_token, meQuery).expect(200);
      expect(before.body.data.iamMeAccount.user.name).toBe('E2E Self Service');

      await graphql(
        access_token,
        `
          mutation ($payload: IamUpdateMeAccountInput!) {
            iamUpdateMeAccount(payload: $payload) {
              id
            }
          }
        `,
        { payload: { user: { name: 'Freshly Renamed', mobile: '+34600999888' } } },
      ).expect(200);

      const after = await graphql(access_token, meQuery).expect(200);
      expect(after.body.data.iamMeAccount.user).toEqual({
        name: 'Freshly Renamed',
        mobile: '+34600999888',
      });
    });
  });

  describe('light listings', () => {
    it('carries no avatar on an account page that loads the user', async () => {
      const owner = await createPrincipal();
      const { access_token } = await login(owner);
      await updateMe(access_token, { user: { avatar: WEBP_DATA_URI } }).expect(201);
      expect((await userRow(owner.userId)).avatar).toBe(WEBP_DATA_URI);

      // The `iam/user` pages were retired; the account page is the one that carries the user.
      const accounts = await graphql(
        adminToken,
        `
          query ($query: QueryStatementInput) {
            iamPaginateAccounts(query: $query) {
              rows
            }
          }
        `,
        { query: { where: { id: { eq: owner.accountId } }, relations: { user: true } } },
      ).expect(200);
      expect(accounts.body.errors).toBeUndefined();
      const rows = accounts.body.data.iamPaginateAccounts.rows as Array<{
        user: { id: string };
      }>;
      expect(rows).toHaveLength(1);
      expect(rows[0].user.id).toBe(owner.userId);
      expect(rows[0].user).not.toHaveProperty('avatar');
    });
  });
});
