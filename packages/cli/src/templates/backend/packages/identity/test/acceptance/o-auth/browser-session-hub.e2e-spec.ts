/**
 * E2E — the browser session of a satellite, in `aurora-hub` mode (change
 * `adopt-full-bff-browser-session`).
 *
 * Through a fully-booted `AppModule` and a real database, against a local HTTP server that acts as
 * the hub: signed JWTs, their JWKS, the token and revocation endpoints and `iamMeAccount`.
 */
import { applyCors } from '@aurora/services/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createSign, generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';

const RUN_KEY = randomUUID().slice(0, 8);
const FRONTEND = 'https://satellite.e2e-hub.test';
const APP_CODE = `e2e-hub-${RUN_KEY}`;
const APP_SECRET = 'e2e-hub-application-secret';
const BASIC = `Basic ${Buffer.from(`${APP_CODE}:${APP_SECRET}`).toString('base64')}`;
const SESSION_COOKIE = `__Host-Http-aurora-session-${APP_CODE}`;
const ACCOUNT_ID = randomUUID();
const JWT = /eyJ[\w-]+\.[\w-]+\.[\w-]+/;

/** The hub, as far as a satellite talks to it. */
class FakeHub {
  readonly issued: string[] = [];
  readonly grants: Array<{ grant: string; authorization?: string }> = [];
  readonly revoked: Array<{ token: string; hint: string; authorization?: string }> = [];
  refusesRefresh = false;
  url = '';
  private port = 0;
  private server?: Server;
  private readonly keys = generateKeyPairSync('rsa', { modulusLength: 2048 });

  async up(): Promise<void> {
    if (this.server?.listening) return;
    this.server = createServer((req, res) => void this.answer(req, res));
    await new Promise<void>((resolve) => this.server!.listen(this.port, '127.0.0.1', resolve));
    this.port = (this.server.address() as AddressInfo).port;
    this.url = `http://127.0.0.1:${this.port}`;
  }

  async down(): Promise<void> {
    if (!this.server?.listening) return;
    this.server.closeAllConnections();
    await new Promise<void>((resolve) => this.server!.close(() => resolve()));
  }

  private accessToken(): string {
    const now = Math.floor(Date.now() / 1000);
    const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString('base64url');
    const unsigned = `${encode({ alg: 'RS256', typ: 'at+jwt', kid: 'e2e' })}.${encode({
      iss: 'Aurora Catalyst',
      aud: APP_CODE,
      sub: ACCOUNT_ID,
      jti: randomUUID(),
      iat: now,
      exp: now + 300,
    })}`;
    const signature = createSign('RSA-SHA256').update(unsigned).sign(this.keys.privateKey);
    return `${unsigned}.${signature.toString('base64url')}`;
  }

  private async answer(req: IncomingMessage, res: ServerResponse): Promise<void> {
    let body = '';
    for await (const chunk of req) body += chunk;
    const { authorization } = req.headers;
    const send = (status: number, payload: object) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(payload));
    };

    if (req.url === '/.well-known/jwks.json') {
      const jwk = this.keys.publicKey.export({ format: 'jwk' });
      return send(200, { keys: [{ ...jwk, kid: 'e2e', alg: 'RS256', use: 'sig' }] });
    }
    if (req.url === '/graphql') {
      return send(200, {
        data: {
          iamMeAccount: {
            id: ACCOUNT_ID,
            clientId: randomUUID(),
            isActive: true,
            dPermissions: { all: ['oAuth.credential.impersonalize'] },
            dTenants: [],
          },
        },
      });
    }

    const form = new URLSearchParams(body);
    if (authorization !== BASIC) return send(401, { error: 'invalid_client' });
    if (req.url === '/api/o-auth/revoke') {
      this.revoked.push({
        token: form.get('token')!,
        hint: form.get('token_type_hint')!,
        authorization,
      });
      return send(200, {});
    }

    const grant = form.get('grant_type')!;
    this.grants.push({ grant, authorization });
    if (grant === 'refresh_token' && this.refusesRefresh) {
      return send(400, { error: 'invalid_grant' });
    }
    const access = this.accessToken();
    const refresh = `hub-refresh-${this.grants.length}`;
    this.issued.push(access, refresh);
    send(200, {
      access_token: access,
      token_type: 'Bearer',
      expires_in: 300,
      refresh_token: refresh,
    });
  }
}

describe('o-auth — browser session of a satellite against a hub (e2e)', () => {
  const hub = new FakeHub();
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let keysDir: string;

  /** Every answer of the satellite: none may hold a token. */
  const answers: request.Response[] = [];
  const answered = async (req: request.Test) => {
    const res = await req;
    answers.push(res);
    return res;
  };

  const http = () => request(app.getHttpServer());
  const cookieOf = (res: request.Response, name: string) =>
    ([] as string[])
      .concat(res.headers['set-cookie'] ?? [])
      .find((cookie) => cookie.startsWith(`${name}=`))
      ?.split(';')[0];

  const signIn = async () => {
    const login = await answered(http().get('/api/auth/login'));
    const authorize = new URL(login.headers.location);
    expect(authorize.origin + authorize.pathname).toBe(`${hub.url}/api/o-auth/authorize`);
    const signedIn = await answered(
      http()
        .post('/api/auth/token')
        .set('Cookie', cookieOf(login, `__Host-Http-aurora-login-${APP_CODE}`)!)
        .set('Origin', FRONTEND)
        .send({ code: 'the-hub-code', state: authorize.searchParams.get('state') }),
    );
    expect(signedIn.status).toBe(200);

    return {
      signedIn,
      cookie: cookieOf(signedIn, SESSION_COOKIE)!,
      key: signedIn.body.identityKey as string,
    };
  };

  type Browser = { cookie: string; key: string };
  const asBrowser = (req: request.Test, { cookie, key }: Browser) =>
    req.set('Cookie', cookie).set('X-Aurora-Session', key).set('Origin', FRONTEND);
  const me = (browser: Browser) => answered(asBrowser(http().get('/api/auth/me'), browser));
  const state = (browser: Browser) => answered(asBrowser(http().get('/api/auth/session'), browser));

  const expireAccessToken = (key: string) =>
    db.execute(sql`
      UPDATE o_auth_browser_session SET access_token_expires_at = now() - interval '1 second'
      WHERE identity_key = ${key}
    `);

  beforeAll(async () => {
    await hub.up();
    keysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-hub-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    writeFileSync(join(keysDir, 'private.pem'), privateKey);
    writeFileSync(join(keysDir, 'public.pem'), publicKey);
    Object.assign(process.env, {
      OAUTH_STRATEGY: 'aurora-hub',
      OAUTH_HUB_SERVER_URL: hub.url,
      OAUTH_PRIVATE_KEY_PATH: join(keysDir, 'private.pem'),
      OAUTH_PUBLIC_KEY_PATH: join(keysDir, 'public.pem'),
      OAUTH_APPLICATION_CODE: APP_CODE,
      OAUTH_APPLICATION_SECRET: APP_SECRET,
      OAUTH_REDIRECT_URI: `${FRONTEND}/callback`,
      OAUTH_BROWSER_SESSION_COOKIE_SECURE: 'true',
      OAUTH_BROWSER_SESSION_COOKIE_SUFFIX: '',
      APP_FRONTEND_URL: FRONTEND,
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
  }, 60_000);

  beforeEach(async () => {
    hub.refusesRefresh = false;
    await hub.up();
  });

  afterEach(() => hub.down());

  afterAll(async () => {
    await db?.execute(sql`DELETE FROM o_auth_browser_session WHERE account_id = ${ACCOUNT_ID}`);
    await app?.close();
    rmSync(keysDir, { recursive: true, force: true });
  });

  it('signs in with HTTP Basic, serves and renews requests, and signs out, with no token in any answer', async () => {
    const browser = await signIn();
    expect(browser.signedIn.body).toMatchObject({ accountId: ACCOUNT_ID, actorAccountId: null });
    expect((await me(browser)).body).toMatchObject({ id: ACCOUNT_ID });

    await expireAccessToken(browser.key);
    const renewed = await me(browser);

    expect(renewed.status).toBe(200);
    expect(hub.grants.map(({ grant }) => grant)).toEqual(['authorization_code', 'refresh_token']);
    expect((await state(browser)).body).toEqual(browser.signedIn.body);

    const signedOut = await answered(asBrowser(http().post('/api/auth/logout'), browser));

    expect(signedOut.status).toBe(200);
    expect(hub.revoked).toEqual([
      { token: hub.issued.at(-1), hint: 'refresh_token', authorization: BASIC },
    ]);
    expect((await me(browser)).status).toBe(401);

    for (const answer of answers) {
      const sent = JSON.stringify([answer.headers, answer.body]);
      expect(sent).not.toMatch(JWT);
      expect(sent).not.toContain('hub-refresh-');
    }
  });

  it('ends the session when the hub refuses the refresh token', async () => {
    const browser = await signIn();
    hub.refusesRefresh = true;
    await expireAccessToken(browser.key);

    const refused = await me(browser);

    expect(refused.status).toBe(401);
    expect(refused.body).toMatchObject({ error: 'invalid_token' });
    expect(cookieOf(refused, SESSION_COOKIE)).toBe(`${SESSION_COOKIE}=`);
    expect((await state(browser)).body).toMatchObject({ isAuthenticated: false });
  });

  it('answers 503 and keeps the session while the hub is down', async () => {
    const browser = await signIn();
    await expireAccessToken(browser.key);
    await hub.down();

    const down = await me(browser);
    const stateWhileDown = await state(browser);

    expect(down.status).toBe(503);
    expect(down.body).toMatchObject({ error: 'session_unavailable' });
    expect(stateWhileDown.status).toBe(503);
    expect(cookieOf(down, SESSION_COOKIE)).toBeUndefined();

    await hub.up();
    expect((await me(browser)).status).toBe(200);
  });

  it('refuses an impersonation of an account that the satellite does not hold, and keeps the session', async () => {
    const browser = await signIn();

    const refused = await answered(
      asBrowser(http().post('/api/auth/impersonation'), browser).send({
        targetAccountId: randomUUID(),
      }),
    );

    expect(refused.status).toBeGreaterThanOrEqual(400);
    expect(refused.body.translation).toMatch(/^navigation\.Impersonation\.Errors\./);
    expect((await state(browser)).body).toEqual(browser.signedIn.body);
  });
});
