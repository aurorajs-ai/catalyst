/**
 * E2E — revocation and hub sessions (change `harden-o-auth-revocation-and-sessions`, T-227 AC #1-#10).
 *
 * Proves, through a fully-booted `AppModule`, a real database and the real HTTP pipeline, that a
 * principal loses access the moment it loses the right to:
 *
 *   AC #1  deactivation revokes every token; refresh and authorization-code grants refuse inactive accounts
 *   AC #2  concurrent refresh yields one pair; reuse of a rotated token kills the whole chain
 *   BR-OAUTH-AUTHCODE-009  presenting a used authorization code again revokes the tokens its exchange issued
 *   AC #3  a revoked access token is rejected on the very next request (RFC 6750 `invalid_token`)
 *   AC #4  deactivation and a password change end the hub session too
 *   AC #6  the database holds the refresh digest only, never a token value
 *   AC #7  sign-in issues no token: it creates the hub session only
 *   AC #8  N failed logins lock the account, answering the same body as a wrong password
 *   AC #9  `POST /o-auth/sign-in` refuses a foreign or missing `Origin`
 *   AC #10 logout revokes the session row, so a copied cookie is dead
 *   Retention: the purge keeps an expired access row that a live refresh token still references
 *
 * The satellite revocation bound (the 5-minute `jti`-keyed account cache) is covered by unit tests,
 * not here: it needs a second application acting as a satellite.
 *
 * FIXTURE ISOLATION. Everything the suite touches is owned by it (own application, clients,
 * accounts, tokens, sessions) and keyed to ids generated per run; `afterAll` removes it. Bearers for
 * the IAM administrator are minted with the shared access-token fixture; the principals under test
 * authenticate through the real flow: `POST /o-auth/sign-in` -> `GET /o-auth/authorize` (cookie +
 * PKCE) -> `POST /o-auth/token`. The application is a public client (`NONE`): no secret anywhere.
 */

// Hoisted above the imports: the throttle limits and the lockout threshold are read when their
// modules load, so a plain assignment in `beforeAll` would be too late. The token endpoint allows
// 5 requests per minute per IP by default, far below what this suite issues from one address.
vi.hoisted(() => {
  process.env.THROTTLE_OAUTH_TOKEN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_AUTHORIZE_LIMIT = '1000';
  process.env.OAUTH_LOGIN_MAX_ATTEMPTS = '3';
  process.env.OAUTH_LOGIN_LOCK_SECONDS = '900';
});

// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import { OAuthDrizzleAuthorizationCodeRepository } from '@app/o-auth/authorization-code/index.js';
import { OAuthDrizzleRefreshTokenRepository } from '@app/o-auth/refresh-token/index.js';
import { TokenRetentionService } from '@app/o-auth/shared/index.js';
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

const ACCOUNT_UPDATE_PERMISSION = 'iam.account.update';
const USER_DELETE_PERMISSION = 'iam.user.delete';
const AUTHORIZATION_CODE_DELETE_PERMISSION = 'oAuth.authorizationCode.delete';

const ALLOWED_ORIGIN = 'https://hub.e2e-revocation.test';
const FOREIGN_ORIGIN = 'https://evil.e2e-revocation.test';
const REDIRECT_URI = 'https://app.e2e-revocation.test/auth/callback';
const POST_LOGOUT_URI = 'https://app.e2e-revocation.test/signed-out';

const sha256Hex = (value: string): string => createHash('sha256').update(value).digest('hex');
const base64Url = (buffer: Buffer): string => buffer.toString('base64url');

describe('o-auth — revocation and hub sessions (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const RUN_KEY = randomUUID().slice(0, 8);
  const APP_ID = randomUUID();
  const CODE_CLIENT_ID = randomUUID();
  const APP_CODE = `e2e-revocation-${RUN_KEY}`;
  const PASSWORD = 'e2e-revocation-password-123';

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

  const insertAccount = async (id: string, permissions: string[], isActive = true) => {
    const dPermissions = JSON.stringify({ all: permissions });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, 'USER', ${`e2e-revocation-${id}@test.local`}, ${`e2e-revocation-${id}`},
        ${isActive}, ${CODE_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
  };

  /** A fresh account + user with a known password; one per test so no state leaks between them. */
  const createPrincipal = async (): Promise<Principal> => {
    const accountId = randomUUID();
    const userId = randomUUID();
    const username = `e2e-revocation-${accountId}`;
    await insertAccount(accountId, []);
    await db.execute(sql`
      INSERT INTO iam_user (id, account_id, name, password, created_at)
      VALUES (${userId}, ${accountId}, 'E2E Revocation', ${bcrypt.hashSync(PASSWORD, 10)}, NOW())
    `);
    const principal = { accountId, userId, username };
    principals.push(principal);
    return principal;
  };

  const form = (fields: Record<string, string>) => new URLSearchParams(fields).toString();

  const signIn = (username: string, password: string, origin: string | null = ALLOWED_ORIGIN) => {
    const req = request(app.getHttpServer()).post('/o-auth/sign-in');
    if (origin) req.set('Origin', origin);
    return req.send({ username, password });
  };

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

  /** RFC 7009 revocation by the public client: form body with `client_id`, no secret. */
  const revoke = (fields: Record<string, string>) =>
    request(app.getHttpServer())
      .post('/o-auth/revoke')
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .send(form({ client_id: APP_CODE, ...fields }));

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

  /**
   * `login` that also hands back the authorization code and its PKCE verifier, so a test can present
   * the same code a second time.
   */
  const loginKeepingCode = async (principal: Principal) => {
    const signedIn = await signIn(principal.username, PASSWORD).expect(204);
    const sessionCookie = sessionCookieOf(signedIn);
    const verifier = base64Url(randomBytes(32));
    const code = (await authorize(sessionCookie, challengeOf(verifier))).searchParams.get(
      'code',
    ) as string;
    expect(code).toEqual(expect.any(String));
    return { code, verifier, exchange: () => exchangeCode(code, verifier) };
  };

  const exchangeCode = (code: string, verifier: string, redirectUri = REDIRECT_URI) =>
    tokenRequest({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      code_verifier: verifier,
    });

  /** Any bearer-protected endpoint with no permission requirement. */
  const me = (accessToken: string) =>
    request(app.getHttpServer())
      .get('/iam/account/me')
      .set('Authorization', `Bearer ${accessToken}`);

  // The REST CRUD routes of `iam` were retired; the account update travels over GraphQL, which
  // also carries the nested `user` write (a password change) through the same handler.
  const UPDATE_ACCOUNT_BY_ID = `mutation ($payload: IamUpdateAccountByIdInput!) {
    iamUpdateAccountById(payload: $payload) { id }
  }`;

  const updateAccountById = async (payload: Record<string, unknown>) => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Content-Type', 'application/json')
      .send({ query: UPDATE_ACCOUNT_BY_ID, variables: { payload } })
      .expect(200); // GraphQL transport: errors travel in the body, HTTP status stays 200

    expect(res.body.errors).toBeUndefined();
    return res;
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';
    process.env.APP_CORS_ORIGIN = ALLOWED_ORIGIN;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-revocation-keys-'));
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

    // A public application (no secret) and its AUTHORIZATION_CODE client, bound by the pivot.
    // `row_id` is omitted, as in the sibling suites.
    await db.execute(sql`
      INSERT INTO o_auth_application (id, code, name, token_endpoint_auth_method, created_at)
      VALUES (${APP_ID}, ${APP_CODE}, 'E2E Revocation', 'NONE', NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, redirect, created_at)
      VALUES (${CODE_CLIENT_ID}, 'AUTHORIZATION_CODE', 'E2E Revocation Code Grant', false, true, ${REDIRECT_URI}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_application_client (application_id, client_id)
      VALUES (${APP_ID}, ${CODE_CLIENT_ID})
    `);

    await insertAccount(ADMIN_ID, [
      ACCOUNT_UPDATE_PERMISSION,
      USER_DELETE_PERMISSION,
      AUTHORIZATION_CODE_DELETE_PERMISSION,
    ]);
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

  describe('access token revocation (AC #3)', () => {
    it('a revoked token is rejected on the very next request with RFC 6750 invalid_token', async () => {
      const principal = await createPrincipal();
      const { access_token, refresh_token } = await login(principal);
      await me(access_token).expect(200);

      // RFC 7009: revoking the refresh token revokes its paired access token.
      await revoke({ token: refresh_token }).expect(200);

      const res = await me(access_token).expect(401);
      expect(res.body).toMatchObject({ statusCode: 401, error: 'invalid_token' });
      expect(res.headers['www-authenticate']).toBe('Bearer error="invalid_token"');
    });
  });

  describe('access token revocation through RFC 7009 (AC #3)', () => {
    it('revoking an access token directly rejects it on the very next request', async () => {
      const principal = await createPrincipal();
      const { access_token } = await login(principal);
      await me(access_token).expect(200);

      await revoke({ token: access_token, token_type_hint: 'access_token' }).expect(200);

      const res = await me(access_token).expect(401);
      expect(res.body).toMatchObject({ statusCode: 401, error: 'invalid_token' });
    });
  });

  describe('refresh rotation (AC #2)', () => {
    it('concurrent refresh yields exactly one pair, and reusing a rotated token kills the family', async () => {
      const principal = await createPrincipal();
      const { refresh_token: original } = await login(principal);

      // Hold both requests at the rotation: one that reads the token after the other rotated it is
      // reuse, not a lost race, and kills the family.
      const repository = app.get(OAuthDrizzleRefreshTokenRepository, { strict: false });
      const revokeIfActive = repository.revokeIfActive.bind(repository);
      let release: () => void;
      const bothAtRotation = new Promise<void>((resolve) => (release = resolve));
      let arrivals = 0;
      vi.spyOn(repository, 'revokeIfActive').mockImplementation(async (id) => {
        arrivals += 1;
        if (arrivals === 2) release();
        await bothAtRotation;
        return revokeIfActive(id);
      });

      const [first, second] = await Promise.all([refreshGrant(original), refreshGrant(original)]);
      expect(arrivals).toBe(2);
      const outcomes = [first, second];
      const winners = outcomes.filter(({ status }) => [200, 201].includes(status));
      const losers = outcomes.filter(({ status }) => status === 400);
      expect(winners).toHaveLength(1);
      expect(losers).toHaveLength(1);
      expect(losers[0].body.error).toBe('invalid_grant');
      // The loser must not have touched the family: the winner's pair still works end to end.
      await me(winners[0].body.access_token as string).expect(200);
      const winnerRefresh = await refreshGrant(winners[0].body.refresh_token as string);
      expect([200, 201]).toContain(winnerRefresh.status);
      const rotated = winnerRefresh.body.refresh_token as string;

      // Presenting the already-rotated token again is reuse: invalid_grant AND the family dies.
      const reuse = await refreshGrant(original).expect(400);
      expect(reuse.body.error).toBe('invalid_grant');

      const afterReuse = await refreshGrant(rotated).expect(400);
      expect(afterReuse.body.error).toBe('invalid_grant');
    });
  });

  describe('authorization code reuse (BR-OAUTH-AUTHCODE-009)', () => {
    it('presenting a used code again kills the access and refresh tokens, including the rotated ones', async () => {
      const principal = await createPrincipal();
      const { code, verifier, exchange } = await loginKeepingCode(principal);
      const first = await exchange();
      expect([200, 201]).toContain(first.status);
      const original = first.body as { access_token: string; refresh_token: string };
      const rotatedRes = await refreshGrant(original.refresh_token);
      expect([200, 201]).toContain(rotatedRes.status);
      const rotated = rotatedRes.body as { access_token: string; refresh_token: string };
      await me(rotated.access_token).expect(200);

      const replay = await exchangeCode(code, verifier).expect(400);

      expect(replay.body.error).toBe('invalid_grant');
      await me(rotated.access_token).expect(401);
      await me(original.access_token).expect(401);
      expect((await refreshGrant(rotated.refresh_token).expect(400)).body.error).toBe(
        'invalid_grant',
      );
    });

    it('revokes even when the used code has already expired (the 60 s window is over)', async () => {
      const principal = await createPrincipal();
      const { code, verifier, exchange } = await loginKeepingCode(principal);
      const first = await exchange();
      const tokens = first.body as { access_token: string; refresh_token: string };
      await me(tokens.access_token).expect(200);
      await db.execute(
        sql`UPDATE o_auth_authorization_code SET expires_at = NOW() - INTERVAL '1 hour' WHERE code = ${code}`,
      );

      const replay = await exchangeCode(code, verifier).expect(400);

      expect(replay.body.error).toBe('invalid_grant');
      await me(tokens.access_token).expect(401);
      await refreshGrant(tokens.refresh_token).expect(400);
    });

    it('leaves the session alive when the replay fails the PKCE proof or the redirect_uri binding', async () => {
      const principal = await createPrincipal();
      const { code, verifier, exchange } = await loginKeepingCode(principal);
      const first = await exchange();
      const tokens = first.body as { access_token: string; refresh_token: string };

      const wrongVerifier = await exchangeCode(code, base64Url(randomBytes(32))).expect(400);
      const wrongRedirect = await exchangeCode(
        code,
        verifier,
        'https://attacker.e2e-revocation.test/cb',
      ).expect(400);

      expect(wrongVerifier.body.error).toBe('invalid_grant');
      expect(wrongRedirect.body.error).toBe('invalid_grant');
      await me(tokens.access_token).expect(200);
      expect([200, 201]).toContain((await refreshGrant(tokens.refresh_token)).status);
    });

    it('refuses to delete an exchanged code through the API (409) and keeps the row', async () => {
      const principal = await createPrincipal();
      const { code, exchange } = await loginKeepingCode(principal);
      expect([200, 201]).toContain((await exchange()).status);
      const stored = await db.execute<{ id: string }>(
        sql`SELECT id FROM o_auth_authorization_code WHERE code = ${code}`,
      );
      const codeId = stored.rows[0].id;

      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${adminToken}`)
        .set('Content-Type', 'application/json')
        .send({
          query: `mutation ($id: ID!) { oAuthDeleteAuthorizationCodeById(id: $id) { id } }`,
          variables: { id: codeId },
        })
        .expect(200); // GraphQL transport: errors travel in the body, HTTP status stays 200

      expect(res.body.errors[0].extensions.originalError.statusCode).toBe(409);
      expect(JSON.stringify(res.body.errors)).toContain(
        'o-auth.authorization-code.Errors.HasRefreshTokens',
      );
      const remaining = await db.execute<{ id: string }>(
        sql`SELECT id FROM o_auth_authorization_code WHERE id = ${codeId}`,
      );
      expect(remaining.rows).toHaveLength(1);
    });

    it('two concurrent exchanges of one code yield one success, one invalid_grant, and the winner keeps its tokens', async () => {
      const principal = await createPrincipal();
      const { code, verifier } = await loginKeepingCode(principal);

      // The loser must LOSE THE CONSUME RACE, not arrive late and read is_used = true (that would
      // be the replay branch, which revokes). So both lookups are held at a barrier until each has
      // read the unused row: only then may either proceed to the atomic consume.
      const codeRepository = app.get(OAuthDrizzleAuthorizationCodeRepository, { strict: false });
      const originalFind = codeRepository.find.bind(codeRepository);
      let arrivals = 0;
      let openGate: () => void = () => undefined;
      const gate = new Promise<void>((resolve) => {
        openGate = resolve;
      });
      const findSpy = vi.spyOn(codeRepository, 'find').mockImplementation(async (...args) => {
        const row = await originalFind(...args);
        if (row?.code === code) {
          arrivals += 1;
          if (arrivals === 2) openGate();
          await gate;
        }
        return row;
      });

      let outcomes: request.Response[];
      try {
        outcomes = await Promise.all([exchangeCode(code, verifier), exchangeCode(code, verifier)]);
      } finally {
        findSpy.mockRestore();
      }

      const winners = outcomes.filter(({ status }) => [200, 201].includes(status));
      const losers = outcomes.filter(({ status }) => status === 400);
      expect(arrivals).toBe(2);
      expect(winners).toHaveLength(1);
      expect(losers).toHaveLength(1);
      expect(losers[0].body.error).toBe('invalid_grant');
      // Losing the race revoked nothing: the winner's pair is intact.
      const winner = winners[0].body as { access_token: string; refresh_token: string };
      await me(winner.access_token).expect(200);
      expect([200, 201]).toContain((await refreshGrant(winner.refresh_token)).status);
    });
  });

  describe('deactivation and password change (AC #1, #4)', () => {
    it('deactivating an account kills its access token, refresh token and hub session', async () => {
      const principal = await createPrincipal();
      const { access_token, refresh_token, sessionCookie } = await login(principal);
      expect((await authorize(sessionCookie)).searchParams.get('code')).toEqual(expect.any(String));

      await updateAccountById({ id: principal.accountId, isActive: false });

      await me(access_token).expect(401);
      const refreshed = await refreshGrant(refresh_token).expect(400);
      expect(refreshed.body.error).toBe('invalid_grant');
      // The cookie still verifies, but its row is revoked: /authorize treats it as unauthenticated.
      expect((await authorize(sessionCookie)).searchParams.get('code')).toBeNull();
    });

    it('changing a password kills the tokens and the hub session; the new password logs in', async () => {
      const principal = await createPrincipal();
      const { access_token, refresh_token, sessionCookie } = await login(principal);

      await updateAccountById({
        id: principal.accountId,
        user: { id: principal.userId, password: `${PASSWORD}-changed` },
      });

      await me(access_token).expect(401);
      await refreshGrant(refresh_token).expect(400);
      expect((await authorize(sessionCookie)).searchParams.get('code')).toBeNull();

      await signIn(principal.username, `${PASSWORD}-changed`).expect(204);
    });

    it('deleting the user kills the hub session and an authorization code not exchanged yet', async () => {
      const principal = await createPrincipal();
      const sessionCookie = sessionCookieOf(await signIn(principal.username, PASSWORD).expect(204));
      const verifier = base64Url(randomBytes(32));
      const code = (await authorize(sessionCookie, challengeOf(verifier))).searchParams.get('code');
      expect(code).toEqual(expect.any(String));

      const deleted = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          query: 'mutation ($id: ID!) { iamDeleteUserById(id: $id) { id } }',
          variables: { id: principal.userId },
        })
        .expect(200);
      expect(deleted.body.errors).toBeUndefined();

      // The account stays active, so only the spent code can refuse this exchange.
      const res = await exchangeCode(code as string, verifier);
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('invalid_grant');
      expect((await authorize(sessionCookie)).searchParams.get('code')).toBeNull();
    });

    it('the refresh grant refuses an account deactivated behind the back of the revocation port', async () => {
      const principal = await createPrincipal();
      const { refresh_token } = await login(principal);

      // Plain SQL: nothing revokes, so only the grant's own `isActive` check can refuse.
      await db.execute(
        sql`UPDATE iam_account SET is_active = false WHERE id = ${principal.accountId}`,
      );

      const res = await refreshGrant(refresh_token).expect(400);
      expect(res.body.error).toBe('invalid_grant');
    });

    it('the authorization_code grant refuses an account deactivated between authorize and exchange', async () => {
      const principal = await createPrincipal();
      const sessionCookie = sessionCookieOf(await signIn(principal.username, PASSWORD).expect(204));
      const verifier = base64Url(randomBytes(32));
      const code = (await authorize(sessionCookie, challengeOf(verifier))).searchParams.get('code');
      expect(code).toEqual(expect.any(String));

      await db.execute(
        sql`UPDATE iam_account SET is_active = false WHERE id = ${principal.accountId}`,
      );

      const res = await tokenRequest({
        grant_type: 'authorization_code',
        code: code as string,
        redirect_uri: REDIRECT_URI,
        code_verifier: verifier,
      }).expect(400);
      expect(res.body.error).toBe('invalid_grant');
    });
  });

  describe('token storage (AC #6)', () => {
    it('the database holds the refresh digest only, never a token value', async () => {
      const principal = await createPrincipal();
      const { access_token, refresh_token } = await login(principal);
      const jti = JSON.parse(Buffer.from(access_token.split('.')[1], 'base64url').toString('utf-8'))
        .jti as string;

      const { rows: refreshRows } = await db.execute<{ row: string; token_hash: string }>(sql`
        SELECT t::text AS row, t.token_hash FROM o_auth_refresh_token t WHERE t.access_token_id = ${jti}
      `);
      expect(refreshRows).toHaveLength(1);
      expect(refreshRows[0].token_hash).toBe(sha256Hex(refresh_token));
      expect(refreshRows[0].row).not.toContain(refresh_token);

      const { rows: accessRows } = await db.execute<{ row: string }>(sql`
        SELECT t::text AS row FROM o_auth_access_token t WHERE t.id = ${jti}
      `);
      expect(accessRows).toHaveLength(1);
      expect(accessRows[0].row).not.toContain(access_token);
    });
  });

  describe('token retention', () => {
    const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;

    it('keeps an access row past retention while a refresh token references it, so the refresh grant still works', async () => {
      const principal = await createPrincipal();
      const { access_token, refresh_token } = await login(principal);
      const jti = JSON.parse(Buffer.from(access_token.split('.')[1], 'base64url').toString('utf-8'))
        .jti as string;
      // The access row aged beyond the 7-day retention; the refresh row (30 d TTL) is still live.
      await db.execute(
        sql`UPDATE o_auth_access_token SET expires_at = NOW() - INTERVAL '30 days' WHERE id = ${jti}`,
      );

      await app.get(TokenRetentionService, { strict: false }).purge();

      const { rows } = await db.execute<{ id: string }>(
        sql`SELECT id FROM o_auth_access_token WHERE id = ${jti}`,
      );
      expect(rows).toHaveLength(1);
      const refreshed = await refreshGrant(refresh_token);
      expect([200, 201]).toContain(refreshed.status);
    });

    it('deletes an access row past retention that no refresh token references', async () => {
      const principal = await createPrincipal();
      const { jti } = await createAccessTokenFixture(db, jwtSigner, {
        accountId: principal.accountId,
        clientId: CODE_CLIENT_ID,
        clientCode: APP_CODE,
        ttlSeconds: -THIRTY_DAYS_SECONDS,
      });

      await app.get(TokenRetentionService, { strict: false }).purge();

      const { rows } = await db.execute<{ id: string }>(
        sql`SELECT id FROM o_auth_access_token WHERE id = ${jti}`,
      );
      expect(rows).toHaveLength(0);
    });
  });

  describe('sign-in (AC #7, #9)', () => {
    it('refuses a foreign Origin and a missing Origin with 403 and sets no cookie', async () => {
      const principal = await createPrincipal();

      const foreign = await signIn(principal.username, PASSWORD, FOREIGN_ORIGIN).expect(403);
      expect(foreign.headers['set-cookie']).toBeUndefined();

      const missing = await signIn(principal.username, PASSWORD, null).expect(403);
      expect(missing.headers['set-cookie']).toBeUndefined();

      const { rows } = await db.execute<{ id: string }>(
        sql`SELECT id FROM o_auth_session WHERE account_id = ${principal.accountId}`,
      );
      expect(rows).toHaveLength(0);
    });

    it('creates the hub session and issues no token', async () => {
      const principal = await createPrincipal();

      const res = await signIn(principal.username, PASSWORD).expect(204);
      expect(res.body).toEqual({});
      expect(res.headers['cache-control']).toBe('no-store');
      sessionCookieOf(res);

      const sessions = await db.execute<{ id: string }>(
        sql`SELECT id FROM o_auth_session WHERE account_id = ${principal.accountId}`,
      );
      expect(sessions.rows).toHaveLength(1);
      const tokens = await db.execute<{ id: string }>(
        sql`SELECT id FROM o_auth_access_token WHERE account_id = ${principal.accountId}`,
      );
      expect(tokens.rows).toHaveLength(0);
    });
  });

  describe('public client without a secret (AC #4, #5)', () => {
    it('refreshes and revokes with only its client_id', async () => {
      const principal = await createPrincipal();
      const { refresh_token } = await login(principal);

      const refreshed = await refreshGrant(refresh_token);
      expect([200, 201]).toContain(refreshed.status);
      const rotated = refreshed.body.refresh_token as string;

      await revoke({ token: rotated }).expect(200);
      const reused = await refreshGrant(rotated).expect(400);
      expect(reused.body.error).toBe('invalid_grant');
    });

    it('refuses client credentials presented through Authorization (NONE declares no secret)', async () => {
      const principal = await createPrincipal();
      const { refresh_token } = await login(principal);

      const basic = `Basic ${Buffer.from(`${APP_CODE}:any-secret`).toString('base64')}`;
      const res = await request(app.getHttpServer())
        .post('/o-auth/token')
        .set('Authorization', basic)
        .set('Content-Type', 'application/x-www-form-urlencoded')
        .send(form({ grant_type: 'refresh_token', refresh_token }))
        .expect(401);
      expect(res.body.error).toBe('invalid_client');
    });
  });

  describe('logout (AC #10)', () => {
    it('revokes the session row, so a copied cookie no longer authorizes', async () => {
      const principal = await createPrincipal();
      const { sessionCookie } = await login(principal);
      expect((await authorize(sessionCookie)).searchParams.get('code')).toEqual(expect.any(String));

      await request(app.getHttpServer())
        .get('/o-auth/logout')
        .set('Cookie', sessionCookie)
        .query({ client_id: APP_CODE, post_logout_redirect_uri: POST_LOGOUT_URI })
        .expect(302);

      const { rows } = await db.execute<{ is_revoked: boolean }>(
        sql`SELECT is_revoked FROM o_auth_session WHERE account_id = ${principal.accountId}`,
      );
      expect(rows).toEqual([{ is_revoked: true }]);
      // The same cookie value, replayed after logout.
      expect((await authorize(sessionCookie)).searchParams.get('code')).toBeNull();
    });
  });

  describe('login lockout (AC #8)', () => {
    it('locks the account after the configured failures and answers the same body as a wrong password', async () => {
      const principal = await createPrincipal();

      const wrong = await signIn(principal.username, 'not-the-password').expect(400);
      await signIn(principal.username, 'not-the-password').expect(400);
      await signIn(principal.username, 'not-the-password').expect(400);

      // Locked now: even the right password is refused, with the body of a plain wrong password.
      const locked = await signIn(principal.username, PASSWORD).expect(400);
      expect(locked.body).toEqual(wrong.body);
      expect(wrong.body.error).toBe('invalid_grant');

      const { rows } = await db.execute<{ locked_until: string | null }>(
        sql`SELECT locked_until FROM iam_user WHERE id = ${principal.userId}`,
      );
      expect(rows[0].locked_until).not.toBeNull();
    });
  });
});
