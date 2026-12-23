/**
 * E2E — the BFF endpoints of the browser session in `local-provider` mode (change
 * `adopt-full-bff-browser-session`).
 *
 * Through a fully-booted `AppModule`, a real database, the global prefix and the CORS
 * configuration of `main.ts`: login, authorization with a real hub session, code exchange, a
 * request with the session cookie, session state and sign-out.
 *
 * FIXTURE ISOLATION. The suite owns its application, client and account; `afterAll` removes them.
 */

// Hoisted above the imports: the throttle limits are read when their modules load.
vi.hoisted(() => {
  process.env.THROTTLE_OAUTH_TOKEN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_AUTHORIZE_LIMIT = '1000';
});

import { applyCors } from '@aurora/services/index.js';
import { Crypt, DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';

const RUN_KEY = randomUUID().slice(0, 8);
const FRONTEND = 'https://app.e2e-sign-in.test';
const REDIRECT_URI = `${FRONTEND}/auth/callback`;
const APP_CODE = `e2e-sign-in-${RUN_KEY}`;
const APP_SECRET = randomUUID();
const PASSWORD = 'e2e-sign-in-password-123';
const SESSION_COOKIE = `__Host-Http-aurora-session-${APP_CODE}`;
const JWT = /eyJ[\w-]+\.[\w-]+\.[\w-]+/;

describe('o-auth — sign-in through the BFF in local mode (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let keysDir: string;

  const APP_ID = randomUUID();
  const CLIENT_ID = randomUUID();
  const ACCOUNT_ID = randomUUID();
  const USERNAME = `e2e-sign-in-${RUN_KEY}`;

  /** Every answer of a BFF endpoint: none may hold a token. */
  const bffAnswers: request.Response[] = [];
  const bff = async (req: request.Test) => {
    const res = await req;
    bffAnswers.push(res);
    return res;
  };

  const http = () => request(app.getHttpServer());
  const cookieOf = (res: request.Response, name: string) =>
    ([] as string[])
      .concat(res.headers['set-cookie'] ?? [])
      .find((cookie) => cookie.startsWith(`${name}=`))
      ?.split(';')[0];

  const hubSession = async () => {
    const res = await http()
      .post('/api/o-auth/sign-in')
      .set('Origin', FRONTEND)
      .send({ username: USERNAME, password: PASSWORD })
      .expect(204);
    return cookieOf(res, 'hub_session')!;
  };

  /** `GET /auth/login` and the authorization of the hub session that its redirect asks for. */
  const authorize = async (hubCookie: string) => {
    const login = await bff(http().get('/api/auth/login'));
    expect(login.status).toBe(302);
    const authorized = await http()
      .get(login.headers.location)
      .set('Cookie', hubCookie)
      .expect(302);
    const callback = new URL(authorized.headers.location);
    expect(callback.origin + callback.pathname).toBe(REDIRECT_URI);

    return {
      body: {
        code: callback.searchParams.get('code'),
        state: callback.searchParams.get('state'),
      },
      loginCookie: cookieOf(login, `__Host-Http-aurora-login-${APP_CODE}`)!,
    };
  };

  const exchange = (body: object, cookie: string) =>
    bff(http().post('/api/auth/token').set('Cookie', cookie).set('Origin', FRONTEND).send(body));

  const asBrowser = (req: request.Test, sessionCookie: string, identityKey: string) =>
    req.set('Cookie', sessionCookie).set('X-Aurora-Session', identityKey).set('Origin', FRONTEND);

  const storedRefreshToken = async (identityKey: string) => {
    const { rows } = await db.execute<{ refresh_token: string }>(
      sql`SELECT refresh_token FROM o_auth_browser_session WHERE identity_key = ${identityKey}`,
    );
    return Crypt.decryptWithAuroraPrivateKey(rows[0].refresh_token);
  };

  const liveRefreshTokens = async () => {
    const { rows } = await db.execute<{ total: number }>(sql`
      SELECT count(*)::int AS total FROM o_auth_refresh_token r
      JOIN o_auth_access_token a ON a.id = r.access_token_id
      WHERE a.account_id = ${ACCOUNT_ID} AND r.is_revoked = false
    `);
    return rows[0].total;
  };

  beforeAll(async () => {
    keysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-sign-in-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    writeFileSync(join(keysDir, 'private.pem'), privateKey);
    writeFileSync(join(keysDir, 'public.pem'), publicKey);
    Object.assign(process.env, {
      OAUTH_STRATEGY: 'local-provider',
      OAUTH_PRIVATE_KEY_PATH: join(keysDir, 'private.pem'),
      OAUTH_PUBLIC_KEY_PATH: join(keysDir, 'public.pem'),
      OAUTH_APPLICATION_CODE: APP_CODE,
      OAUTH_APPLICATION_SECRET: APP_SECRET,
      OAUTH_BROWSER_SESSION_COOKIE_SECURE: 'true',
      OAUTH_BROWSER_SESSION_COOKIE_SUFFIX: '',
      OAUTH_SIGN_IN_FRONTEND_URL: FRONTEND,
      APP_CORS_ORIGIN: FRONTEND,
    });

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api', { exclude: ['graphql'] });
    applyCors(app, app.get(ConfigService));
    await app.listen(0, '127.0.0.1');
    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });

    await db.execute(sql`
      INSERT INTO o_auth_application (id, code, name, secret, token_endpoint_auth_method, created_at)
      VALUES (${APP_ID}, ${APP_CODE}, 'E2E Sign In', ${bcrypt.hashSync(APP_SECRET, 10)}, 'CLIENT_SECRET_BASIC', NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, redirect, created_at)
      VALUES (${CLIENT_ID}, 'AUTHORIZATION_CODE', 'E2E Sign In Code Grant', false, true, ${REDIRECT_URI}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_application_client (application_id, client_id) VALUES (${APP_ID}, ${CLIENT_ID})
    `);
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (${ACCOUNT_ID}, 'USER', ${`${USERNAME}@test.local`}, ${USERNAME}, true, ${CLIENT_ID},
        ARRAY[]::varchar[], '{"all": []}'::jsonb, ARRAY[]::uuid[], NOW())
    `);
    await db.execute(sql`
      INSERT INTO iam_user (id, account_id, name, password, created_at)
      VALUES (${randomUUID()}, ${ACCOUNT_ID}, 'E2E Sign In', ${bcrypt.hashSync(PASSWORD, 10)}, NOW())
    `);
  }, 60_000);

  afterAll(async () => {
    if (db) {
      for (const statement of [
        sql`DELETE FROM o_auth_browser_session WHERE account_id = ${ACCOUNT_ID}`,
        sql`DELETE FROM o_auth_credential WHERE account_id = ${ACCOUNT_ID}`,
        sql`DELETE FROM o_auth_refresh_token WHERE access_token_id IN (
          SELECT id FROM o_auth_access_token WHERE account_id = ${ACCOUNT_ID})`,
        sql`DELETE FROM o_auth_access_token WHERE account_id = ${ACCOUNT_ID}`,
        sql`DELETE FROM o_auth_session WHERE account_id = ${ACCOUNT_ID}`,
        sql`DELETE FROM o_auth_authorization_code WHERE client_id = ${CLIENT_ID}`,
        sql`DELETE FROM iam_user WHERE account_id = ${ACCOUNT_ID}`,
        sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`,
        sql`DELETE FROM o_auth_application_client WHERE application_id = ${APP_ID}`,
        sql`DELETE FROM o_auth_client WHERE id = ${CLIENT_ID}`,
        sql`DELETE FROM o_auth_application WHERE id = ${APP_ID}`,
      ]) {
        await db.execute(statement);
      }
    }
    await app?.close();
    rmSync(keysDir, { recursive: true, force: true });
  });

  it('signs in, serves a request with the cookie and signs out, with no token in any answer', async () => {
    const hubCookie = await hubSession();
    const { body, loginCookie } = await authorize(hubCookie);

    const signedIn = await exchange(body, loginCookie);

    expect(signedIn.status).toBe(200);
    expect(signedIn.body).toMatchObject({ isAuthenticated: true, accountId: ACCOUNT_ID });
    const sessionCookie = cookieOf(signedIn, SESSION_COOKIE)!;
    const identityKey: string = signedIn.body.identityKey;
    const refreshToken = await storedRefreshToken(identityKey);
    expect(await liveRefreshTokens()).toBe(1);

    const gql = await asBrowser(
      http().post('/graphql').send({ query: '{ iamMeAccount { id } }' }),
      sessionCookie,
      identityKey,
    ).expect(200);
    expect(gql.body).toEqual({ data: { iamMeAccount: { id: ACCOUNT_ID } } });

    const state = await bff(asBrowser(http().get('/api/auth/session'), sessionCookie, ''));
    expect(state.status).toBe(200);
    expect(state.body).toEqual(signedIn.body);

    const signedOut = await bff(
      asBrowser(http().post('/api/auth/logout'), sessionCookie, identityKey),
    );
    expect(signedOut.status).toBe(200);
    expect(await liveRefreshTokens()).toBe(0);

    await asBrowser(http().get('/api/iam/account/me'), sessionCookie, identityKey).expect(401);
    const after = await bff(asBrowser(http().get('/api/auth/session'), sessionCookie, ''));
    expect(after.body).toMatchObject({ isAuthenticated: false, accountId: null });

    // The navigation that follows ends the hub session and comes back to the frontend.
    const logout = await bff(http().get('/api/auth/logout'));
    expect(logout.status).toBe(302);
    const ended = await http().get(logout.headers.location).set('Cookie', hubCookie).expect(302);
    expect(ended.headers.location).toMatch(new RegExp(`^${FRONTEND}/signed-out\\?state=`));

    for (const answer of bffAnswers) {
      const sent = JSON.stringify([answer.headers, answer.body]);
      expect(sent).not.toMatch(JWT);
      expect(sent).not.toContain(refreshToken);
    }
  });

  it('refuses a code that another browser brings, and the browser that started it can use it', async () => {
    const { body, loginCookie } = await authorize(await hubSession());
    const otherLogin = await http().get('/api/auth/login').expect(302);
    const otherCookie = cookieOf(otherLogin, `__Host-Http-aurora-login-${APP_CODE}`)!;
    const before = await liveRefreshTokens();

    const refused = await exchange(body, otherCookie);

    expect(refused.status).toBe(400);
    expect(refused.body).toMatchObject({ error: 'invalid_grant' });
    expect(cookieOf(refused, SESSION_COOKIE)).toBeUndefined();
    expect(await liveRefreshTokens()).toBe(before);
    expect((await exchange(body, loginCookie)).status).toBe(200);
  });

  it('ends the previous session of the browser at a new sign-in', async () => {
    const hubCookie = await hubSession();
    const first = await authorize(hubCookie);
    const firstSignIn = await exchange(first.body, first.loginCookie);
    const previous = cookieOf(firstSignIn, SESSION_COOKIE)!;
    const second = await authorize(hubCookie);

    const secondSignIn = await exchange(second.body, `${second.loginCookie}; ${previous}`);

    expect(cookieOf(secondSignIn, SESSION_COOKIE)).not.toBe(previous);
    await asBrowser(
      http().get('/api/iam/account/me'),
      previous,
      firstSignIn.body.identityKey,
    ).expect(401);
  });

  it('opens no session when the application secret does not match', async () => {
    const { body, loginCookie } = await authorize(await hubSession());
    await db.execute(sql`
      UPDATE o_auth_application SET secret = ${bcrypt.hashSync('another-secret', 10)}
      WHERE id = ${APP_ID}
    `);

    const refused = await exchange(body, loginCookie);

    expect(refused.status).toBe(401);
    expect(refused.body).toMatchObject({ error: 'invalid_client' });
    expect(cookieOf(refused, SESSION_COOKIE)).toBeUndefined();
    await db.execute(sql`
      UPDATE o_auth_application SET secret = ${bcrypt.hashSync(APP_SECRET, 10)}
      WHERE id = ${APP_ID}
    `);
  });
});
