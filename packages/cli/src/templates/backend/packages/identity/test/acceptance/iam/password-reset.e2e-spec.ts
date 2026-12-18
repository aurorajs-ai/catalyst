/**
 * E2E — password reset by emailed link (change `add-iam-password-reset`, T-230).
 *
 * Proves, through a fully-booted `AppModule`, a real database and the real HTTP pipeline, that a
 * user without a session can recover a forgotten password and nothing else:
 *
 *   - only the SHA-256 digest of the token is stored, never the token
 *   - an existing and an unknown email get the same answer (and only the existing one gets mail)
 *   - a superseded, an expired and an already used link are refused with the same translated 400
 *   - two concurrent uses of one link succeed exactly once
 *   - a too-short password is refused BEFORE the link is consumed, so the link stays usable
 *   - a reset unlocks a locked user, who can then sign in with the new password
 *   - a reset ends the access token, the refresh token and the hub session
 *   - the sixth link request from one client in the window is 429
 *   - GraphQL exposes neither mutation, and filtering users by `rememberToken` (through `account.user`) stays 403
 *
 * MAIL. The app keeps its real `MailerService`; only its options are replaced (`MAILER_OPTIONS`)
 * so the transport is the library's `TestMailbox`, and the link is read from the captured mail's
 * context, so no SMTP server is involved. PRECONDITION: `MAILER_ENABLED=true` in the environment —
 * with the mailer off the module is not mounted, `IamSendPasswordResetEmailService` cannot be
 * resolved and the app does not boot. The mailer is replaced through its options because
 * `MailerTestModule` cannot stand in for the `forRootAsync()` module of the app graph.
 *
 * FIXTURE ISOLATION. Everything the suite touches is owned by it (own application, client,
 * accounts, users, tokens, sessions), keyed to ids generated per run, and `afterAll` removes it.
 * Runs against the shared database: it is executed by the owner, not by CI.
 */

// Hoisted above the imports: the throttle limits are read when their modules load, so a plain
// assignment in `beforeAll` would be too late. The reset limit is pinned to the documented default
// so a value in `.env` cannot change the sixth-request scenario. The OAuth endpoints allow 5 per
// minute per IP by default, far below what this suite issues from one address.
vi.hoisted(() => {
  process.env.THROTTLE_IAM_PASSWORD_RESET_LIMIT = '5';
  process.env.THROTTLE_IAM_PASSWORD_RESET_TTL_MS = '60000';
  process.env.THROTTLE_OAUTH_TOKEN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_AUTHORIZE_LIMIT = '1000';
});

// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import { IamPasswordResetMail } from '@app/iam/user/index.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { MAILER_OPTIONS, TestMailbox } from '@nestjs-modules/mailer';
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

const ADMIN_PERMISSIONS = ['iam.account.get'];
const INVALID_TOKEN_KEY = 'iam.error.invalidPasswordResetToken';

const ALLOWED_ORIGIN = 'https://hub.e2e-password-reset.test';
const REDIRECT_URI = 'https://app.e2e-password-reset.test/auth/callback';

const base64Url = (buffer: Buffer): string => buffer.toString('base64url');
const sha256Hex = (value: string): string => createHash('sha256').update(value).digest('hex');
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('iam/user — password reset by emailed link (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const RUN_KEY = randomUUID().slice(0, 8);
  const APP_ID = randomUUID();
  const CODE_CLIENT_ID = randomUUID();
  const APP_CODE = `e2e-password-reset-${RUN_KEY}`;
  const PASSWORD = 'e2e-password-reset-old-123';
  const NEW_PASSWORD = 'e2e-password-reset-new-456';

  const ADMIN_ID = randomUUID();
  let adminToken: string;

  interface Principal {
    accountId: string;
    userId: string;
    username: string;
    email: string;
  }
  const principals: Principal[] = [];

  /** Captures every mail the app sends instead of delivering it. */
  const testMailbox = new TestMailbox();
  const tokensFor = (email: string): string[] =>
    testMailbox
      .filter({ to: email })
      .map((captured) => captured.context?.resetLink.split('/auth/reset-password/')[1]);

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

  const insertAccount = async (id: string, email: string, permissions: string[]) => {
    const dPermissions = JSON.stringify({ all: permissions });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, 'USER', ${email}, ${`e2e-password-reset-${id}`},
        true, ${CODE_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
  };

  /** A fresh account + user with a known password and a unique email; one per test. */
  const createPrincipal = async (): Promise<Principal> => {
    const accountId = randomUUID();
    const userId = randomUUID();
    const email = `e2e-password-reset-${accountId}@test.local`;
    await insertAccount(accountId, email, []);
    await db.execute(sql`
      INSERT INTO iam_user (id, account_id, name, password, created_at)
      VALUES (${userId}, ${accountId}, 'E2E Password Reset', ${bcrypt.hashSync(PASSWORD, 10)}, NOW())
    `);
    const principal = { accountId, userId, username: `e2e-password-reset-${accountId}`, email };
    principals.push(principal);
    return principal;
  };

  const userRow = async (userId: string) => {
    const { rows } = await db.execute<{
      password: string;
      remember_token: string | null;
      remember_token_expires_at: string | null;
      token_live: boolean | null;
      failed_login_attempts: number;
      locked_until: string | null;
    }>(sql`
      SELECT password, remember_token, remember_token_expires_at,
             remember_token_expires_at > now() AS token_live,
             failed_login_attempts, locked_until
      FROM iam_user WHERE id = ${userId}
    `);
    return rows[0];
  };

  // Each scenario calls from its own client address, so the per-IP throttler window of one
  // scenario never spends the budget of another. `trust proxy` (set in beforeAll) makes the
  // throttler read this address from X-Forwarded-For; the 429 scenario then owns an address
  // outright. The alternative — a high env limit — could not also prove the default of 5.
  let ipCounter = 0;
  const nextClientIp = (): string => `10.77.${Math.floor(++ipCounter / 250)}.${ipCounter % 250}`;

  const forgot = (body: Record<string, unknown>, ip: string) =>
    request(app.getHttpServer())
      .post('/iam/user/forgot-password')
      .set('X-Forwarded-For', ip)
      .set('Content-Type', 'application/json')
      .send(body);

  const reset = (body: Record<string, unknown>, ip: string) =>
    request(app.getHttpServer())
      .post('/iam/user/reset-password')
      .set('X-Forwarded-For', ip)
      .set('Content-Type', 'application/json')
      .send(body);

  /** Requests a link for `principal` and returns the token the captured mail carried. */
  const requestLink = async (principal: Principal, ip: string): Promise<string> => {
    const before = tokensFor(principal.email).length;
    const res = await forgot({ email: principal.email }, ip).expect(200);
    expect(res.text).toBe('true');
    // The mail is sent without the response waiting for it.
    for (let attempt = 0; attempt < 100; attempt++) {
      const tokens = tokensFor(principal.email);
      if (tokens.length > before) return tokens[tokens.length - 1];
      await sleep(50);
    }
    throw new Error(`No reset mail captured for ${principal.email}`);
  };

  const expectInvalidToken = (res: request.Response) => {
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ statusCode: 400, translation: INVALID_TOKEN_KEY });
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

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';
    process.env.APP_CORS_ORIGIN = ALLOWED_ORIGIN;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-password-reset-keys-'));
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
    })
      .overrideProvider(MAILER_OPTIONS)
      .useValue({
        transport: testMailbox,
        retry: false,
        defaults: { from: 'no-reply@e2e-password-reset.test' },
      })
      .compile();

    app = moduleRef.createNestApplication();
    // See `nextClientIp`: lets each scenario present its own client address to the throttler.
    (app.getHttpAdapter().getInstance() as { set: (key: string, value: unknown) => void }).set(
      'trust proxy',
      true,
    );
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    // A public application (no secret) and its AUTHORIZATION_CODE client, bound by the pivot.
    await db.execute(sql`
      INSERT INTO o_auth_application (id, code, name, token_endpoint_auth_method, created_at)
      VALUES (${APP_ID}, ${APP_CODE}, 'E2E Password Reset', 'NONE', NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, redirect, created_at)
      VALUES (${CODE_CLIENT_ID}, 'AUTHORIZATION_CODE', 'E2E Password Reset Code Grant', false, true, ${REDIRECT_URI}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_application_client (application_id, client_id)
      VALUES (${APP_ID}, ${CODE_CLIENT_ID})
    `);

    await insertAccount(ADMIN_ID, `e2e-password-reset-${ADMIN_ID}@test.local`, ADMIN_PERMISSIONS);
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

  describe('requesting a link', () => {
    it('stores the SHA-256 digest of the emailed token, never the token', async () => {
      const principal = await createPrincipal();

      const token = await requestLink(principal, nextClientIp());

      const row = await userRow(principal.userId);
      expect(row.remember_token).toBe(sha256Hex(token));
      expect(row.remember_token).not.toBe(token);
      expect(row.token_live).toBe(true);
    });

    it('answers an existing and an unknown email identically, and mails only the existing one', async () => {
      const principal = await createPrincipal();
      const unknownEmail = `e2e-password-reset-unknown-${randomUUID()}@test.local`;
      const ip = nextClientIp();

      const existing = await forgot({ email: principal.email }, ip);
      const unknown = await forgot({ email: unknownEmail }, ip);

      expect(existing.status).toBe(200);
      expect(unknown.status).toBe(200);
      expect(existing.text).toBe('true');
      expect(unknown.text).toBe('true');

      // The mail is not awaited by the response: wait for the one that must arrive, then give a
      // stray one the same chance to show up.
      for (let attempt = 0; attempt < 100 && tokensFor(principal.email).length === 0; attempt++) {
        await sleep(50);
      }
      await sleep(250);
      expect(tokensFor(principal.email)).toHaveLength(1);
      expect(testMailbox.filter({ to: unknownEmail })).toHaveLength(0);
      // The mail was sent by the password-reset mail class through the app's MailerService.
      expect(testMailbox.assertSent({ to: principal.email }).mailable).toBe(IamPasswordResetMail);
    });

    it('supersedes the first link when a second one is requested', async () => {
      const principal = await createPrincipal();
      const ip = nextClientIp();
      const first = await requestLink(principal, ip);
      const second = await requestLink(principal, ip);
      expect(second).not.toBe(first);

      expectInvalidToken(await reset({ token: first, password: NEW_PASSWORD }, ip));
      expect(await bcrypt.compare(PASSWORD, (await userRow(principal.userId)).password)).toBe(true);

      const ok = await reset({ token: second, password: NEW_PASSWORD }, ip);
      expect(ok.status).toBe(200);
      expect(ok.text).toBe('true');
    });
  });

  describe('using a link', () => {
    it('refuses an expired link and leaves the password unchanged', async () => {
      const principal = await createPrincipal();
      const ip = nextClientIp();
      const token = await requestLink(principal, ip);
      await db.execute(sql`
        UPDATE iam_user SET remember_token_expires_at = now() - interval '1 minute'
        WHERE id = ${principal.userId}
      `);

      expectInvalidToken(await reset({ token, password: NEW_PASSWORD }, ip));

      expect(await bcrypt.compare(PASSWORD, (await userRow(principal.userId)).password)).toBe(true);
    });

    it('accepts a link once: the stored hash matches the new password and a second use is refused', async () => {
      const principal = await createPrincipal();
      const ip = nextClientIp();
      const token = await requestLink(principal, ip);

      const first = await reset({ token, password: NEW_PASSWORD }, ip);
      expect(first.status).toBe(200);
      expect(first.text).toBe('true');

      const row = await userRow(principal.userId);
      expect(row.password).not.toBe(NEW_PASSWORD);
      expect(await bcrypt.compare(NEW_PASSWORD, row.password)).toBe(true);
      expect(row.remember_token).toBeNull();
      expect(row.remember_token_expires_at).toBeNull();

      expectInvalidToken(await reset({ token, password: `${NEW_PASSWORD}-again` }, ip));
      expect(await bcrypt.compare(NEW_PASSWORD, (await userRow(principal.userId)).password)).toBe(
        true,
      );
    });

    it('lets exactly one of two concurrent uses of the same link succeed', async () => {
      const principal = await createPrincipal();
      const ip = nextClientIp();
      const token = await requestLink(principal, ip);
      const passwords = [`${NEW_PASSWORD}-a`, `${NEW_PASSWORD}-b`];

      const results = await Promise.all(
        passwords.map((password) => reset({ token, password }, ip)),
      );

      const statuses = results.map((res) => res.status).sort();
      expect(statuses).toEqual([200, 400]);
      const winnerIndex = results.findIndex((res) => res.status === 200);
      expectInvalidToken(results[1 - winnerIndex]);
      // The stored hash belongs to the winner only: the loser wrote nothing.
      const stored = (await userRow(principal.userId)).password;
      expect(await bcrypt.compare(passwords[winnerIndex], stored)).toBe(true);
      expect(await bcrypt.compare(passwords[1 - winnerIndex], stored)).toBe(false);
    });

    it('refuses a short password with 400 and keeps the link usable', async () => {
      const principal = await createPrincipal();
      const ip = nextClientIp();
      const token = await requestLink(principal, ip);

      const short = await reset({ token, password: 'short' }, ip);
      expect(short.status).toBe(400);
      const afterShort = await userRow(principal.userId);
      expect(afterShort.remember_token).toBe(sha256Hex(token));
      expect(await bcrypt.compare(PASSWORD, afterShort.password)).toBe(true);

      const ok = await reset({ token, password: NEW_PASSWORD }, ip);
      expect(ok.status).toBe(200);
      expect(ok.text).toBe('true');
    });
  });

  describe('the effects of a successful reset', () => {
    it('unlocks a locked user, who can then sign in with the new password', async () => {
      const principal = await createPrincipal();
      const ip = nextClientIp();
      await db.execute(sql`
        UPDATE iam_user
        SET failed_login_attempts = 5, locked_until = now() + interval '1 hour'
        WHERE id = ${principal.userId}
      `);
      // Precondition: the lock is real, even the right password does not get in.
      const locked = await signIn(principal.username, PASSWORD);
      expect(locked.status).not.toBe(204);

      const token = await requestLink(principal, ip);
      await reset({ token, password: NEW_PASSWORD }, ip).expect(200);

      const row = await userRow(principal.userId);
      expect(row.failed_login_attempts).toBe(0);
      expect(row.locked_until).toBeNull();
      await signIn(principal.username, NEW_PASSWORD).expect(204);
    });

    it('ends the access token, the refresh token and the hub session', async () => {
      const principal = await createPrincipal();
      const ip = nextClientIp();
      const { access_token, refresh_token, sessionCookie } = await login(principal);
      // Precondition: all three work before the reset.
      await me(access_token).expect(200);
      expect((await authorize(sessionCookie)).searchParams.get('code')).toEqual(expect.any(String));

      const token = await requestLink(principal, ip);
      await reset({ token, password: NEW_PASSWORD }, ip).expect(200);

      const rejected = await me(access_token).expect(401);
      expect(rejected.body).toMatchObject({ statusCode: 401, error: 'invalid_token' });
      const refreshed = await refreshGrant(refresh_token).expect(400);
      expect(refreshed.body.error).toBe('invalid_grant');
      expect((await authorize(sessionCookie)).searchParams.get('code')).toBeNull();
    });
  });

  describe('rate limit', () => {
    it('answers the sixth link request from one client within the window with 429', async () => {
      const ip = nextClientIp();
      const email = `e2e-password-reset-throttle-${randomUUID()}@test.local`;

      const statuses: number[] = [];
      for (let attempt = 0; attempt < 6; attempt++) {
        statuses.push((await forgot({ email }, ip)).status);
      }

      expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
      // Another client is not affected by this one's window.
      await forgot({ email }, nextClientIp()).expect(200);
    });
  });

  describe('surface', () => {
    it('exposes neither password-reset operation over GraphQL', async () => {
      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', bearer(adminToken))
        .set('Content-Type', 'application/json')
        .send({
          query: `{
            __schema {
              queryType { fields { name } }
              mutationType { fields { name } }
            }
          }`,
        })
        .expect(200);

      expect(res.body.errors).toBeUndefined();
      const names: string[] = [
        ...res.body.data.__schema.queryType.fields,
        ...res.body.data.__schema.mutationType.fields,
      ].map((field: { name: string }) => field.name);
      // The introspection is really answering: a known IAM operation is there.
      expect(names).toContain('iamUpdateMeAccount');
      expect(names).not.toContain('iamForgotPasswordUser');
      expect(names).not.toContain('iamResetPasswordUser');
    });

    it('keeps filtering users by rememberToken forbidden with 403', async () => {
      // The `iam/user` reads were retired; the user is still reachable through `account.user`.
      const QUERY = `query ($query: QueryStatementInput) {
        iamPaginateAccounts(query: $query) { total }
      }`;
      const send = (query: Record<string, unknown>) =>
        request(app.getHttpServer())
          .post('/graphql')
          .set('Authorization', bearer(adminToken))
          .set('Content-Type', 'application/json')
          .send({ query: QUERY, variables: { query } });

      const where = await send({
        where: { user: { rememberToken: { eq: sha256Hex('anything') } } },
      });
      expect(where.body.errors?.[0]?.extensions?.originalError).toMatchObject({
        statusCode: 403,
        translation: 'Errors.MaskedPropertyNotQueryable',
      });

      const order = await send({ order: [{ field: 'user.rememberToken', dir: 'asc' }] });
      expect(order.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(403);
    });
  });
});
