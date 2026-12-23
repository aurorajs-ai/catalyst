/**
 * E2E — requests authenticated by the browser session cookie (change `adopt-full-bff-browser-session`).
 *
 * Through a fully-booted `AppModule`, a real database and the CORS configuration of `main.ts`: the
 * session is opened with the tokens of a real login, and every request then carries the cookie and
 * `X-Aurora-Session` instead of a token.
 *
 * FIXTURE ISOLATION. The suite owns its application, client and account; `afterAll` removes them.
 */

// Hoisted above the imports: the throttle limits are read when their modules load.
vi.hoisted(() => {
  process.env.THROTTLE_OAUTH_TOKEN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_CONFIDENTIAL_CLIENT_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_AUTHORIZE_LIMIT = '1000';
});

import {
  OAuthBrowserSessionIssuerService,
  OAuthBrowserSessionService,
} from '@app/o-auth/flows/index.js';
import { oAuthBrowserSessionCookieName } from '@app/o-auth/shared/index.js';
import { applyCors } from '@aurora/services/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createHash, generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';

const RUN_KEY = randomUUID().slice(0, 8);
const ALLOWED_ORIGIN = 'https://app.e2e-session.test';
const FOREIGN_ORIGIN = 'https://evil.e2e-session.test';
const REDIRECT_URI = `${ALLOWED_ORIGIN}/callback`;
const MCP_RESOURCE_URL = 'https://erp.e2e-session.test/mcp';
const APP_CODE = `e2e-session-${RUN_KEY}`;
const APP_SECRET = 'e2e-session-application-secret';
const PASSWORD = 'e2e-session-password-123';

const ME_QUERY = '{ iamMeAccount { id } }';
/** Root fields of two modules: each module holds its own instance of the guard. */
const THREE_FIELDS = `{
  first: iamMeAccount { id }
  second: iamMeAccount { id }
  third: oAuthPaginateApplications { total }
}`;

interface Session {
  cookie: string;
  identityKey: string;
  sessionToken: string;
}

describe('o-auth — requests with a browser session cookie (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let sessions: OAuthBrowserSessionService;
  let issuer: OAuthBrowserSessionIssuerService;
  let cookieName: string;
  let keysDir: string;

  const APP_ID = randomUUID();
  const CLIENT_ID = randomUUID();
  const ACCOUNT_ID = randomUUID();
  const USERNAME = `e2e-session-${RUN_KEY}`;

  const login = async () => {
    const signedIn = await request(app.getHttpServer())
      .post('/o-auth/sign-in')
      .set('Origin', ALLOWED_ORIGIN)
      .send({ username: USERNAME, password: PASSWORD })
      .expect(204);
    const hubSession = ([] as string[])
      .concat(signedIn.headers['set-cookie'] ?? [])
      .find((cookie) => cookie.startsWith('hub_session='))!
      .split(';')[0];
    const verifier = randomBytes(32).toString('base64url');
    const authorized = await request(app.getHttpServer())
      .get('/o-auth/authorize')
      .set('Cookie', hubSession)
      .query({
        client_id: APP_CODE,
        redirect_uri: REDIRECT_URI,
        response_type: 'code',
        state: 'e2e-state',
        code_challenge: createHash('sha256').update(verifier).digest('base64url'),
        code_challenge_method: 'S256',
      })
      .expect(302);
    const token = await request(app.getHttpServer())
      .post('/o-auth/token')
      .auth(APP_CODE, APP_SECRET)
      .type('form')
      .send({
        grant_type: 'authorization_code',
        code: new URL(authorized.headers.location).searchParams.get('code'),
        redirect_uri: REDIRECT_URI,
        code_verifier: verifier,
      });
    expect([200, 201]).toContain(token.status);
    return token.body as { access_token: string; refresh_token: string; expires_in: number };
  };

  const openSession = async (): Promise<Session & { accessToken: string }> => {
    const tokens = await login();
    // Issuing the tokens recomputes `d_permissions` from the roles, and this account has none.
    await db.execute(sql`
      UPDATE iam_account SET d_permissions = ${JSON.stringify({ all: ['oAuth.application.get'] })}::jsonb
      WHERE id = ${ACCOUNT_ID}
    `);
    const opened = await sessions.open({
      accountId: ACCOUNT_ID,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresIn: tokens.expires_in,
    });

    return {
      cookie: `${cookieName}=${opened.sessionToken}`,
      identityKey: opened.identityKey,
      sessionToken: opened.sessionToken,
      accessToken: tokens.access_token,
    };
  };

  const asBrowser = (req: request.Test, session: Session) =>
    req
      .set('Cookie', session.cookie)
      .set('X-Aurora-Session', session.identityKey)
      .set('Origin', ALLOWED_ORIGIN);

  const me = () => request(app.getHttpServer()).get('/iam/account/me');

  const graphql = (query: string) => request(app.getHttpServer()).post('/graphql').send({ query });

  const rowOf = async (identityKey: string) => {
    const { rows } = await db.execute<{ access_token: string; is_revoked: boolean }>(
      sql`SELECT access_token, is_revoked FROM o_auth_browser_session WHERE identity_key = ${identityKey}`,
    );
    return rows[0];
  };

  const passwordHash = async () => {
    const { rows } = await db.execute<{ password: string }>(
      sql`SELECT password FROM iam_user WHERE account_id = ${ACCOUNT_ID}`,
    );
    return rows[0].password;
  };

  const DELETED_COOKIE = () =>
    `${cookieName}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict`;

  beforeAll(async () => {
    keysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-session-keys-'));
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
      APP_CORS_ORIGIN: `${ALLOWED_ORIGIN},https://other.e2e-session.test`,
      MCP_RESOURCE_URL,
    });

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    applyCors(app, app.get(ConfigService));
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    sessions = moduleRef.get(OAuthBrowserSessionService, { strict: false });
    issuer = moduleRef.get(OAuthBrowserSessionIssuerService, { strict: false });
    cookieName = oAuthBrowserSessionCookieName(app.get(ConfigService));

    await db.execute(sql`
      INSERT INTO o_auth_application (id, code, name, secret, token_endpoint_auth_method, created_at)
      VALUES (${APP_ID}, ${APP_CODE}, 'E2E Session', ${bcrypt.hashSync(APP_SECRET, 10)}, 'CLIENT_SECRET_BASIC', NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, redirect, created_at)
      VALUES (${CLIENT_ID}, 'AUTHORIZATION_CODE', 'E2E Session Code Grant', false, true, ${REDIRECT_URI}, NOW())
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
      VALUES (${randomUUID()}, ${ACCOUNT_ID}, 'E2E Session', ${bcrypt.hashSync(PASSWORD, 10)}, NOW())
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

  it('serves a REST and a GraphQL request with the cookie as the account of the session', async () => {
    const session = await openSession();

    const rest = await asBrowser(me(), session).expect(200);
    const gql = await asBrowser(graphql(ME_QUERY), session).expect(200);

    expect(rest.body.id).toBe(ACCOUNT_ID);
    expect(gql.body).toEqual({ data: { iamMeAccount: { id: ACCOUNT_ID } } });
    // A same-origin read carries no Origin header.
    await me()
      .set('Cookie', session.cookie)
      .set('X-Aurora-Session', session.identityKey)
      .expect(200);
  });

  it('resolves the session once for several root fields', async () => {
    const session = await openSession();
    const resolve = vi.spyOn(sessions, 'resolve');

    const res = await asBrowser(graphql(THREE_FIELDS), session).expect(200);

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.first).toEqual({ id: ACCOUNT_ID });
    expect(res.body.data.third.total).toEqual(expect.any(Number));
    expect(resolve).toHaveBeenCalledTimes(1);
  });

  it('renews an expired access token during the request and keeps the identity key', async () => {
    const session = await openSession();
    const before = await rowOf(session.identityKey);
    await db.execute(sql`
      UPDATE o_auth_browser_session SET access_token_expires_at = now() - interval '1 minute'
      WHERE identity_key = ${session.identityKey}
    `);

    // The refresh grant recomputes the permissions, so these fields require none.
    const res = await asBrowser(
      graphql('{ first: iamMeAccount { id } second: iamMeAccount { id } }'),
      session,
    ).expect(200);

    expect(res.body.errors).toBeUndefined();
    expect((await rowOf(session.identityKey)).access_token).not.toBe(before.access_token);
  });

  it('refuses a request that does not prove its origin, before the session is read', async () => {
    const session = await openSession();
    const resolve = vi.spyOn(sessions, 'resolve');

    await me().set('Cookie', session.cookie).expect(403);
    await asBrowser(me(), session).set('Origin', FOREIGN_ORIGIN).expect(403);
    const gql = await graphql(ME_QUERY).set('Cookie', session.cookie).expect(200);

    expect(gql.body.data).toBeNull();
    expect(gql.body.errors[0].extensions).toMatchObject({
      code: 'FORBIDDEN',
      originalError: { statusCode: 403, error: 'Forbidden' },
    });
    expect(resolve).not.toHaveBeenCalled();
  });

  it('answers 409 for the key of another identity and runs nothing', async () => {
    const session = await openSession();
    const stale = { ...session, identityKey: 'the-key-of-another-identity' };
    const before = await passwordHash();

    const rest = await asBrowser(me(), stale).expect(409);
    const gql = await asBrowser(
      graphql(
        `mutation { iamChangePasswordMeAccount(currentPassword: "${PASSWORD}", newPassword: "another-password-123") }`,
      ),
      stale,
    ).expect(200);

    expect(rest.body).toMatchObject({ statusCode: 409, error: 'session_identity_changed' });
    expect(gql.body.errors[0].extensions.originalError).toMatchObject({
      statusCode: 409,
      error: 'session_identity_changed',
    });
    expect(await passwordHash()).toBe(before);
  });

  it('answers 503 session_unavailable when the issuer fails, and keeps the session', async () => {
    const session = await openSession();
    await db.execute(sql`
      UPDATE o_auth_browser_session SET access_token_expires_at = now() - interval '1 minute'
      WHERE identity_key = ${session.identityKey}
    `);
    const refresh = vi.spyOn(issuer, 'refresh').mockResolvedValue({ kind: 'unavailable' });

    const rest = await asBrowser(me(), session).expect(503);
    const gql = await asBrowser(graphql(ME_QUERY), session).expect(200);

    expect(rest.body).toMatchObject({ statusCode: 503, error: 'session_unavailable' });
    expect(rest.headers['set-cookie']).toBeUndefined();
    expect(gql.body.errors[0].extensions.originalError).toMatchObject({
      statusCode: 503,
      error: 'session_unavailable',
    });
    refresh.mockRestore();
    await asBrowser(me(), session).expect(200);
  });

  it.each([
    ['REST', (session: Session) => asBrowser(me(), session).expect(401)],
    ['GraphQL', (session: Session) => asBrowser(graphql(THREE_FIELDS), session).expect(200)],
  ])(
    'answers 401 and deletes the cookie of a session that ends during a %s request',
    async (transport, send) => {
      const session = await openSession();
      await db.execute(sql`
        UPDATE o_auth_browser_session SET expires_at = now() - interval '1 second'
        WHERE identity_key = ${session.identityKey}
      `);

      const res = await send(session);

      const failure = transport === 'REST' ? res.body : res.body.errors[0].extensions.originalError;
      expect(failure).toMatchObject({ statusCode: 401, error: 'invalid_token' });
      expect(res.headers['set-cookie']).toEqual([DELETED_COOKIE()]);
      expect((await rowOf(session.identityKey)).is_revoked).toBe(true);
    },
  );

  it('answers 401 and writes no cookie for a session that was already over', async () => {
    const session = await openSession();
    await sessions.end(session.sessionToken);

    const res = await asBrowser(me(), session).expect(401);

    expect(res.body).toMatchObject({ error: 'invalid_token' });
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('keeps Bearer requests as they were, and lets the header win over the cookie', async () => {
    const session = await openSession();

    await me()
      .set('Authorization', `Bearer ${session.accessToken}`)
      .set('Origin', FOREIGN_ORIGIN)
      .expect(200);
    const refused = await asBrowser(me(), session)
      .set('Authorization', 'Bearer not-a-token')
      .expect(401);

    expect(refused.body).toMatchObject({ error: 'invalid_token' });
  });

  it('gives the MCP endpoint no credential in the cookie', async () => {
    const session = await openSession();
    const resolve = vi.spyOn(sessions, 'resolve');
    const call = () =>
      request(app.getHttpServer())
        .post('/mcp')
        .send({ jsonrpc: '2.0', id: 1, method: 'tools/list' });

    const anonymous = await call().expect(401);
    const withCookie = await asBrowser(call(), session).expect(401);

    expect(withCookie.body).toEqual(anonymous.body);
    expect(withCookie.headers['www-authenticate']).toBe(anonymous.headers['www-authenticate']);
    expect(resolve).not.toHaveBeenCalled();
  });

  it('accepts a CORS preflight for X-Aurora-Session from APP_CORS_ORIGIN only', async () => {
    const preflight = (origin: string) =>
      request(app.getHttpServer())
        .options('/graphql')
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type,x-aurora-session');

    const allowed = await preflight(ALLOWED_ORIGIN).expect(204);
    const refused = await preflight(FOREIGN_ORIGIN);

    expect(allowed.headers['access-control-allow-origin']).toBe(ALLOWED_ORIGIN);
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');
    expect(allowed.headers['access-control-allow-headers']).toContain('x-aurora-session');
    expect(refused.headers['access-control-allow-origin']).toBeUndefined();
  });
});
