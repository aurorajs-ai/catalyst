/**
 * E2E — impersonation, account-wide revocation and purge of the browser sessions in
 * `local-provider` mode (change `adopt-full-bff-browser-session`).
 *
 * Through a fully-booted `AppModule` and a real database: the guard, the impersonation flow, the
 * token revocation and the conditional updates of the session run as deployed.
 *
 * FIXTURE ISOLATION. The suite owns its application, client and accounts; `afterAll` removes them.
 */

// Hoisted above the imports: the throttle limits are read when their modules load.
vi.hoisted(() => {
  process.env.THROTTLE_OAUTH_TOKEN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_AUTHORIZE_LIMIT = '1000';
});

import {
  OAuthBrowserSessionPurgeService,
  OAuthCreateImpersonateTokenHandler,
  OAuthRevokeAccountSessionsService,
} from '@app/o-auth/flows/index.js';
import { applyCors } from '@aurora/services/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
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
const FRONTEND = 'https://app.e2e-impersonation.test';
const REDIRECT_URI = `${FRONTEND}/auth/callback`;
const APP_CODE = `e2e-bff-imp-${RUN_KEY}`;
const APP_SECRET = randomUUID();
const PASSWORD = 'e2e-bff-impersonation-password-123';
const SESSION_COOKIE = `__Host-Http-aurora-session-${APP_CODE}`;
const JWT = /eyJ[\w-]+\.[\w-]+\.[\w-]+/;
const PERMISSION = 'oAuth.credential.impersonalize';

interface Browser {
  cookie: string;
  key: string;
}

describe('o-auth — impersonation and end of browser sessions (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let keysDir: string;

  const APP_ID = randomUUID();
  const CLIENT_ID = randomUUID();
  const OPERATOR_ID = randomUUID();
  const TARGET_ID = randomUUID();
  const usernameOf = (id: string) => `e2e-bff-${id}`;

  const http = () => request(app.getHttpServer());
  const cookieOf = (res: request.Response, name: string) =>
    ([] as string[])
      .concat(res.headers['set-cookie'] ?? [])
      .find((cookie) => cookie.startsWith(`${name}=`))
      ?.split(';')[0];

  const signIn = async (accountId: string): Promise<Browser> => {
    const hub = await http()
      .post('/api/o-auth/sign-in')
      .set('Origin', FRONTEND)
      .send({ username: usernameOf(accountId), password: PASSWORD })
      .expect(204);
    const login = await http().get('/api/auth/login').expect(302);
    const authorized = await http()
      .get(login.headers.location)
      .set('Cookie', cookieOf(hub, 'hub_session')!)
      .expect(302);
    const callback = new URL(authorized.headers.location);
    const signedIn = await http()
      .post('/api/auth/token')
      .set('Cookie', cookieOf(login, `__Host-Http-aurora-login-${APP_CODE}`)!)
      .set('Origin', FRONTEND)
      .send({
        code: callback.searchParams.get('code'),
        state: callback.searchParams.get('state'),
      })
      .expect(200);

    return { cookie: cookieOf(signedIn, SESSION_COOKIE)!, key: signedIn.body.identityKey };
  };

  const asBrowser = (req: request.Test, { cookie, key }: Browser) =>
    req.set('Cookie', cookie).set('X-Aurora-Session', key).set('Origin', FRONTEND);

  const me = (browser: Browser) =>
    asBrowser(http().post('/graphql').send({ query: '{ iamMeAccount { id } }' }), browser);
  const whoAmI = async (browser: Browser) =>
    (await me(browser).expect(200)).body.data.iamMeAccount.id as string;
  const refusalOf = async (browser: Browser) =>
    (await me(browser).expect(200)).body.errors?.[0].extensions.originalError;
  const sessionState = (browser: Browser) =>
    asBrowser(http().get('/api/auth/session'), browser).expect(200);

  const start = (browser: Browser) =>
    asBrowser(http().post('/api/auth/impersonation'), browser).send({
      targetAccountId: TARGET_ID,
    });
  const stop = (browser: Browser) => asBrowser(http().delete('/api/auth/impersonation'), browser);

  /** An operator that signed in and impersonates the target. */
  const impersonating = async () => {
    const operator = await signIn(OPERATOR_ID);
    // After the sign-in, which recomputes the permission snapshot from the roles.
    await db.execute(sql`
      UPDATE iam_account SET d_permissions = ${JSON.stringify({ all: [PERMISSION] })}::jsonb
      WHERE id = ${OPERATOR_ID}
    `);
    const started = await start(operator).expect(200);

    return {
      operator,
      started,
      browser: { cookie: operator.cookie, key: started.body.identityKey as string },
    };
  };

  const impersonationTokens = async () => {
    const { rows } = await db.execute<{ is_revoked: boolean }>(sql`
      SELECT a.is_revoked FROM o_auth_access_token a
      JOIN o_auth_credential c ON c.access_token_id = a.id
      WHERE c.impersonator_account_id = ${OPERATOR_ID}
      ORDER BY c.created_at
    `);
    return rows.map((row) => row.is_revoked);
  };

  const credentialRows = async () => {
    const { rows } = await db.execute<{ total: number }>(sql`
      SELECT count(*)::int AS total FROM o_auth_credential
      WHERE impersonator_account_id = ${OPERATOR_ID}
    `);
    return rows[0].total;
  };

  const liveRefreshTokens = async (accountId: string) => {
    const { rows } = await db.execute<{ total: number }>(sql`
      SELECT count(*)::int AS total FROM o_auth_refresh_token r
      JOIN o_auth_access_token a ON a.id = r.access_token_id
      WHERE a.account_id = ${accountId} AND r.is_revoked = false
    `);
    return rows[0].total;
  };

  const removeSessionsAndTokens = async () => {
    for (const statement of [
      sql`DELETE FROM o_auth_browser_session WHERE account_id IN (${OPERATOR_ID}, ${TARGET_ID})`,
      sql`DELETE FROM o_auth_credential WHERE account_id IN (${OPERATOR_ID}, ${TARGET_ID})`,
      sql`DELETE FROM o_auth_refresh_token WHERE access_token_id IN (
        SELECT id FROM o_auth_access_token WHERE account_id IN (${OPERATOR_ID}, ${TARGET_ID}))`,
      sql`DELETE FROM o_auth_access_token WHERE account_id IN (${OPERATOR_ID}, ${TARGET_ID})`,
      sql`DELETE FROM o_auth_session WHERE account_id IN (${OPERATOR_ID}, ${TARGET_ID})`,
    ]) {
      await db.execute(statement);
    }
  };

  beforeAll(async () => {
    keysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-bff-imp-keys-'));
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
      VALUES (${APP_ID}, ${APP_CODE}, 'E2E BFF Impersonation', ${bcrypt.hashSync(APP_SECRET, 10)}, 'CLIENT_SECRET_BASIC', NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, redirect, created_at)
      VALUES (${CLIENT_ID}, 'AUTHORIZATION_CODE', 'E2E BFF Impersonation Grant', false, true, ${REDIRECT_URI}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_application_client (application_id, client_id) VALUES (${APP_ID}, ${CLIENT_ID})
    `);
    for (const id of [OPERATOR_ID, TARGET_ID]) {
      await db.execute(sql`
        INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
        VALUES (${id}, 'USER', ${`${usernameOf(id)}@test.local`}, ${usernameOf(id)}, true, ${CLIENT_ID},
          ARRAY[]::varchar[], '{"all": []}'::jsonb, ARRAY[]::uuid[], NOW())
      `);
      await db.execute(sql`
        INSERT INTO iam_user (id, account_id, name, password, created_at)
        VALUES (${randomUUID()}, ${id}, 'E2E BFF', ${bcrypt.hashSync(PASSWORD, 10)}, NOW())
      `);
    }
  }, 60_000);

  afterEach(async () => {
    await removeSessionsAndTokens();
  });

  afterAll(async () => {
    if (db) {
      await removeSessionsAndTokens();
      for (const statement of [
        sql`DELETE FROM o_auth_authorization_code WHERE client_id = ${CLIENT_ID}`,
        sql`DELETE FROM iam_user WHERE account_id IN (${OPERATOR_ID}, ${TARGET_ID})`,
        sql`DELETE FROM iam_account WHERE id IN (${OPERATOR_ID}, ${TARGET_ID})`,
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

  it('acts as the target until the operator ends it, with no token in any answer', async () => {
    const { operator, started, browser } = await impersonating();

    expect(started.body).toMatchObject({ accountId: TARGET_ID, actorAccountId: OPERATOR_ID });
    expect(browser.key).not.toBe(operator.key);
    expect(started.headers['cache-control']).toBe('no-store');
    expect(await whoAmI(browser)).toBe(TARGET_ID);
    expect(await refusalOf(operator)).toMatchObject({
      statusCode: 409,
      error: 'session_identity_changed',
    });
    // No chain: the impersonated account does not hold the permission.
    await start(browser).expect(403);
    expect(await credentialRows()).toBe(1);

    const stopped = await stop(browser).expect(200);

    expect(stopped.body).toMatchObject({ accountId: OPERATOR_ID, actorAccountId: null });
    expect([operator.key, browser.key]).not.toContain(stopped.body.identityKey);
    expect(await impersonationTokens()).toEqual([true]);
    const restored = { cookie: operator.cookie, key: stopped.body.identityKey as string };
    expect(await whoAmI(restored)).toBe(OPERATOR_ID);

    const again = await stop(restored).expect(200);
    expect(again.body).toEqual(stopped.body);
    expect(JSON.stringify([started.body, stopped.body, again.body])).not.toMatch(JWT);
  });

  it('refuses the impersonation mutation to the session cookie, with no token and no audit row', async () => {
    const { operator, browser } = await impersonating();
    await stop(browser).expect(200);
    const state = await sessionState(operator);
    const before = await credentialRows();

    const res = await asBrowser(http().post('/graphql'), {
      cookie: operator.cookie,
      key: state.body.identityKey,
    })
      .send({
        query: `mutation { oAuthCreateImpersonateToken(payload: { targetAccountId: "${TARGET_ID}" }) { accessToken } }`,
      })
      .expect(200);

    expect(res.body.errors[0].extensions.originalError).toMatchObject({
      statusCode: 403,
      error: 'Forbidden',
    });
    expect(JSON.stringify(res.body)).not.toMatch(JWT);
    expect(await credentialRows()).toBe(before);
  });

  it('runs none of the requests that find the impersonation expired, and returns to the operator', async () => {
    const { operator, browser } = await impersonating();
    await db.execute(sql`
      UPDATE o_auth_browser_session SET impersonation_expires_at = now() - interval '1 second'
      WHERE account_id = ${OPERATOR_ID}
    `);

    const refusals = await Promise.all(Array.from({ length: 5 }, () => refusalOf(browser)));

    expect(refusals).toEqual(
      Array(5).fill(
        expect.objectContaining({ statusCode: 409, error: 'session_identity_changed' }),
      ),
    );
    const state = await sessionState(browser);
    expect(state.body).toMatchObject({ accountId: OPERATOR_ID, actorAccountId: null });
    expect([operator.key, browser.key]).not.toContain(state.body.identityKey);
  });

  it('returns to the operator when the impersonation token is revoked before it expires', async () => {
    const { browser } = await impersonating();
    await db.execute(
      sql`UPDATE o_auth_access_token SET is_revoked = true WHERE account_id = ${TARGET_ID}`,
    );

    const res = await asBrowser(http().get('/api/iam/account/me'), browser).expect(409);

    expect(res.body).toMatchObject({ error: 'session_identity_changed' });
    expect(res.headers['www-authenticate']).toBeUndefined();
    expect((await sessionState(browser)).body).toMatchObject({ accountId: OPERATOR_ID });
  });

  it('revokes the impersonation token and the refresh token at a sign-out during an impersonation', async () => {
    const { browser } = await impersonating();
    expect(await liveRefreshTokens(OPERATOR_ID)).toBe(1);

    await asBrowser(http().post('/api/auth/logout'), browser).expect(200);

    expect(await impersonationTokens()).toEqual([true]);
    expect(await liveRefreshTokens(OPERATOR_ID)).toBe(0);
  });

  it('ends the sessions of a revoked account and returns those that impersonate it to their operator', async () => {
    const own = [await signIn(TARGET_ID), await signIn(TARGET_ID)];
    const { operator, browser } = await impersonating();

    await app.get(OAuthRevokeAccountSessionsService, { strict: false }).main([TARGET_ID]);

    for (const session of own) {
      await asBrowser(http().get('/api/iam/account/me'), session).expect(401);
    }
    await asBrowser(http().get('/api/iam/account/me'), browser).expect(409);
    const state = await sessionState(browser);
    expect(state.body).toMatchObject({ accountId: OPERATOR_ID, actorAccountId: null });
    expect([operator.key, browser.key]).not.toContain(state.body.identityKey);
    expect(await whoAmI({ cookie: operator.cookie, key: state.body.identityKey })).toBe(
      OPERATOR_ID,
    );
  });

  it('revokes the impersonation tokens of a revoked operator, with or without a browser session', async () => {
    const { browser } = await impersonating();
    // The token that the GraphQL mutation returns: no browser session holds it.
    await app.get(OAuthCreateImpersonateTokenHandler, { strict: false }).main({
      targetAccountId: TARGET_ID,
      requesterAccountId: OPERATOR_ID,
      requesterImpersonatedBy: null,
      requesterAudience: 'aurora',
      ipAddress: null,
      userAgent: null,
    });
    expect(await impersonationTokens()).toEqual([false, false]);

    await app.get(OAuthRevokeAccountSessionsService, { strict: false }).main([OPERATOR_ID]);

    expect(await impersonationTokens()).toEqual([true, true]);
    await asBrowser(http().get('/api/iam/account/me'), browser).expect(401);
  });

  it('purges ended and expired sessions, and revokes the tokens of the expired ones first', async () => {
    const ended = await signIn(TARGET_ID);
    await asBrowser(http().post('/api/auth/logout'), ended).expect(200);
    await signIn(TARGET_ID);
    const live = await signIn(OPERATOR_ID);
    await db.execute(sql`
      UPDATE o_auth_browser_session SET expires_at = now() - interval '1 second'
      WHERE account_id = ${TARGET_ID} AND is_revoked = false
    `);
    expect(await liveRefreshTokens(TARGET_ID)).toBe(1);

    const purged = await app.get(OAuthBrowserSessionPurgeService, { strict: false }).purge();

    expect(purged.ended).toBeGreaterThanOrEqual(1);
    expect(purged.expired).toBeGreaterThanOrEqual(1);
    expect(await liveRefreshTokens(TARGET_ID)).toBe(0);
    const { rows } = await db.execute<{ account_id: string }>(sql`
      SELECT account_id FROM o_auth_browser_session
      WHERE account_id IN (${OPERATOR_ID}, ${TARGET_ID})
    `);
    expect(rows).toEqual([{ account_id: OPERATOR_ID }]);
    expect(await whoAmI(live)).toBe(OPERATOR_ID);
  });
});
