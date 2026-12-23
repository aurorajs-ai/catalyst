/**
 * E2E — the voice socket with the cookie of a browser session (change
 * `adopt-full-bff-browser-session`, spec `tools-assistant-voice`).
 *
 * Through a fully-booted `AppModule`, a real database, a real session row and a real
 * `socket.io-client` connection over WebSocket. No speech provider and no model is called: a
 * message that passes the credential check is answered `INVALID_PAYLOAD`.
 *
 * The client is the one the frontend installs, resolved from its manifest: the backend declares no
 * socket client of its own.
 *
 * FIXTURE ISOLATION. The suite owns its application, client, role and account; `afterAll` removes
 * them and restores the two key-values it turns on.
 */

// Hoisted above the imports: the throttle limits are read when their modules load.
vi.hoisted(() => {
  process.env.THROTTLE_OAUTH_TOKEN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_CONFIDENTIAL_CLIENT_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_AUTHORIZE_LIMIT = '1000';
});

import { OAuthBrowserSessionService } from '@app/o-auth/flows/index.js';
import { oAuthBrowserSessionCookieName } from '@app/o-auth/shared/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createHash, generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';

interface VoiceClient {
  on(event: string, listener: (payload: any) => void): void;
  once(event: string, listener: (payload: any) => void): void;
  emit(event: string, payload?: unknown): void;
  close(): void;
}

const { io } = createRequire(new URL('../../../../frontend/package.json', import.meta.url))(
  'socket.io-client',
) as { io: (url: string, options: Record<string, unknown>) => VoiceClient };

const RUN_KEY = randomUUID().slice(0, 8);
const ALLOWED_ORIGIN = 'https://app.e2e-voice.test';
const REDIRECT_URI = `${ALLOWED_ORIGIN}/callback`;
const APP_CODE = `e2e-voice-${RUN_KEY}`;
const APP_SECRET = randomUUID();
const PASSWORD = randomUUID();
const ASK_PERMISSION = 'tools.assistant.ask';
const SWITCHES = ['tools.assistant.isEnabled', 'tools.assistant.isPushToTalkEnabled'];

interface Session {
  cookie: string;
  identityKey: string;
  sessionToken: string;
  accessToken: string;
}

describe('tools assistant voice — browser session cookie (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let sessions: OAuthBrowserSessionService;
  let keyValue: ToolsKeyValueConfigService;
  let cookieName: string;
  let namespaceUrl: string;
  let keysDir: string;
  let switches: { key: string; value: string | null; is_active: boolean }[] = [];
  const clients: VoiceClient[] = [];

  const APP_ID = randomUUID();
  const CLIENT_ID = randomUUID();
  const ACCOUNT_ID = randomUUID();
  const ROLE_ID = randomUUID();
  const USERNAME = `e2e-voice-${RUN_KEY}`;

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

  const openSession = async (): Promise<Session> => {
    const tokens = await login();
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

  const open = (auth: Record<string, unknown>, headers: Record<string, string>): VoiceClient => {
    const client = io(namespaceUrl, {
      transports: ['websocket'],
      reconnection: false,
      auth,
      extraHeaders: headers,
    });
    clients.push(client);
    return client;
  };

  /** `connected`, or the message of the refusal. */
  const outcomeOf = (client: VoiceClient): Promise<string> =>
    new Promise((resolve) => {
      client.once('connect', () => resolve('connected'));
      client.once('connect_error', (error: Error) => resolve(error.message));
    });

  const openVoice = async (session: Session): Promise<VoiceClient> => {
    const client = open(
      { identityKey: session.identityKey },
      { cookie: session.cookie, origin: ALLOWED_ORIGIN },
    );
    expect(await outcomeOf(client)).toBe('connected');
    return client;
  };

  /** What the server answers to a message: it processes one only after the credential check. */
  const send = (client: VoiceClient): Promise<[string, unknown]> =>
    new Promise((resolve) => {
      client.once('voice:error', (payload) => resolve(['voice:error', payload]));
      client.once('voice:session-ended', (payload) => resolve(['voice:session-ended', payload]));
      client.emit('voice:phrase', {});
    });

  const PROCESSED = ['voice:error', { code: 'INVALID_PAYLOAD' }];
  const ENDED = ['voice:session-ended', { reason: 'unauthorized' }];

  const accessTokenOf = async (identityKey: string): Promise<string> => {
    const { rows } = await db.execute<{ access_token: string }>(
      sql`SELECT access_token FROM o_auth_browser_session WHERE identity_key = ${identityKey}`,
    );
    return rows[0].access_token;
  };

  beforeAll(async () => {
    keysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-voice-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 3072,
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
      APP_CORS_ORIGIN: ALLOWED_ORIGIN,
    });

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');
    namespaceUrl = `${await app.getUrl()}/tools-assistant-voice`;

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    sessions = moduleRef.get(OAuthBrowserSessionService, { strict: false });
    keyValue = moduleRef.get(ToolsKeyValueConfigService, { strict: false });
    cookieName = oAuthBrowserSessionCookieName(app.get(ConfigService));

    switches = (
      await db.execute<(typeof switches)[number]>(
        sql`SELECT key, value, is_active FROM tools_key_value WHERE key IN (${SWITCHES[0]}, ${SWITCHES[1]})`,
      )
    ).rows;
    for (const key of SWITCHES) {
      await db.execute(
        sql`UPDATE tools_key_value SET value = 'true', is_active = true WHERE key = ${key}`,
      );
      await keyValue.invalidateCache(key);
    }

    await db.execute(sql`
      INSERT INTO o_auth_application (id, code, name, secret, token_endpoint_auth_method, created_at)
      VALUES (${APP_ID}, ${APP_CODE}, 'E2E Voice', ${bcrypt.hashSync(APP_SECRET, 10)}, 'CLIENT_SECRET_BASIC', NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, redirect, created_at)
      VALUES (${CLIENT_ID}, 'AUTHORIZATION_CODE', 'E2E Voice Code Grant', false, true, ${REDIRECT_URI}, NOW())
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
      VALUES (${randomUUID()}, ${ACCOUNT_ID}, 'E2E Voice', ${bcrypt.hashSync(PASSWORD, 10)}, NOW())
    `);
    // Through a role: every grant recomputes `d_permissions` from the roles of the account.
    await db.execute(sql`
      INSERT INTO iam_role (id, name, is_master, created_at)
      VALUES (${ROLE_ID}, ${`e2e-voice-role-${RUN_KEY}`}, false, NOW())
    `);
    await db.execute(sql`
      INSERT INTO iam_permission_role (permission_id, role_id)
      SELECT id, ${ROLE_ID} FROM iam_permission WHERE name = ${ASK_PERMISSION}
    `);
    await db.execute(sql`
      INSERT INTO iam_role_account (role_id, account_id) VALUES (${ROLE_ID}, ${ACCOUNT_ID})
    `);
  }, 60_000);

  afterEach(() => {
    for (const client of clients.splice(0)) client.close();
  });

  afterAll(async () => {
    if (db) {
      for (const { key, value, is_active } of switches) {
        await db.execute(
          sql`UPDATE tools_key_value SET value = ${value}, is_active = ${is_active} WHERE key = ${key}`,
        );
        await keyValue.invalidateCache(key);
      }
      for (const statement of [
        sql`DELETE FROM o_auth_browser_session WHERE account_id = ${ACCOUNT_ID}`,
        sql`DELETE FROM o_auth_credential WHERE account_id = ${ACCOUNT_ID}`,
        sql`DELETE FROM o_auth_refresh_token WHERE access_token_id IN (
          SELECT id FROM o_auth_access_token WHERE account_id = ${ACCOUNT_ID})`,
        sql`DELETE FROM o_auth_access_token WHERE account_id = ${ACCOUNT_ID}`,
        sql`DELETE FROM o_auth_session WHERE account_id = ${ACCOUNT_ID}`,
        sql`DELETE FROM o_auth_authorization_code WHERE client_id = ${CLIENT_ID}`,
        sql`DELETE FROM iam_role_account WHERE role_id = ${ROLE_ID}`,
        sql`DELETE FROM iam_permission_role WHERE role_id = ${ROLE_ID}`,
        sql`DELETE FROM iam_role WHERE id = ${ROLE_ID}`,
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

  it('accepts the cookie of a live session, and a Bearer token as before', async () => {
    const session = await openSession();

    const client = await openVoice(session);

    expect(await send(client)).toEqual(PROCESSED);
    expect(await outcomeOf(open({ token: session.accessToken }, {}))).toBe('connected');
  });

  it('refuses a cookie handshake without the origin or the identity key, and an invalid token', async () => {
    const session = await openSession();
    const auth = { identityKey: session.identityKey };
    const headers = { cookie: session.cookie, origin: ALLOWED_ORIGIN };

    const refused = await Promise.all(
      [
        open(auth, { cookie: session.cookie }),
        open(auth, { ...headers, origin: 'https://evil.e2e-voice.test' }),
        open({}, headers),
        open({ identityKey: randomUUID() }, headers),
        open({ ...auth, token: 'not-a-token' }, headers),
      ].map(outcomeOf),
    );

    expect(refused).toEqual(Array(5).fill('unauthorized'));
  });

  it('renews the expired access token in the handshake, which connects at the first attempt', async () => {
    const session = await openSession();
    const before = await accessTokenOf(session.identityKey);
    await db.execute(sql`
      UPDATE o_auth_browser_session SET access_token_expires_at = now() - interval '1 minute'
      WHERE identity_key = ${session.identityKey}
    `);

    const client = await openVoice(session);

    expect(await accessTokenOf(session.identityKey)).not.toBe(before);
    expect(await send(client)).toEqual(PROCESSED);
  });

  it('keeps the voice session through a renewal of the tokens', async () => {
    const session = await openSession();
    const client = await openVoice(session);
    const before = await accessTokenOf(session.identityKey);
    await db.execute(sql`
      UPDATE o_auth_browser_session SET access_token_expires_at = now() - interval '1 minute'
      WHERE identity_key = ${session.identityKey}
    `);

    expect(await send(client)).toEqual(PROCESSED);
    expect(await accessTokenOf(session.identityKey)).not.toBe(before);
  });

  it('ends the voice session when the identity key of the session changes', async () => {
    const session = await openSession();
    const client = await openVoice(session);

    await db.execute(sql`
      UPDATE o_auth_browser_session SET identity_key = ${randomUUID()}
      WHERE identity_key = ${session.identityKey}
    `);

    expect(await send(client)).toEqual(ENDED);
  });

  it('ends the voice session when the browser session ends', async () => {
    const session = await openSession();
    const client = await openVoice(session);

    await sessions.end(session.sessionToken);

    expect(await send(client)).toEqual(ENDED);
    expect(
      await outcomeOf(
        open(
          { identityKey: session.identityKey },
          { cookie: session.cookie, origin: ALLOWED_ORIGIN },
        ),
      ),
    ).toBe('unauthorized');
  });
});
