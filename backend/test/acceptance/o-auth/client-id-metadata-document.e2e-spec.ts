/**
 * E2E — CIMD clients at `GET /o-auth/authorize` (T-467, group 3).
 *
 * A `client_id` that is an `https` URL is accepted only when it is the `code` of a registered public
 * application, its host is allow-listed, its document names itself and lists the presented redirect,
 * and only a session created within the freshness window authorizes. The CIMD host is stubbed at the
 * `fetch` boundary: the REAL adapter runs (allow-list, https, size and redirect rules), only the
 * network is replaced, which also lets the suite assert that a non-listed host is never contacted.
 * The token leg proves the `resource` round trip: authorize -> code -> exchange -> `aud`.
 *
 * Strategy: full AppModule (real DB), ephemeral RSA keypair, real sign-in for a fresh session.
 */

vi.hoisted(() => {
  process.env.THROTTLE_OAUTH_TOKEN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_AUTHORIZE_LIMIT = '1000';
});

import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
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

const ALLOWED_ORIGIN = 'https://hub.e2e-cimd.test';
const CIMD_HOST = 'client.e2e-cimd.test';
const EVIL_HOST = 'evil.e2e-cimd.test';
const MCP_RESOURCE_URL = 'https://erp.e2e-cimd.test/mcp';
const REDIRECT_URI = `https://${CIMD_HOST}/callback`;
const PASSWORD = 'e2e-cimd-password-123';

const base64Url = (buffer: Buffer): string => buffer.toString('base64url');
const challengeOf = (verifier: string): string =>
  base64Url(createHash('sha256').update(verifier).digest());

describe('o-auth — CIMD clients at /authorize (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let tmpKeysDir: string;

  const RUN_KEY = randomUUID().slice(0, 8);
  const CIMD_URL = `https://${CIMD_HOST}/metadata-${RUN_KEY}.json`;
  const EVIL_URL = `https://${EVIL_HOST}/metadata-${RUN_KEY}.json`;
  const UNREGISTERED_URL = `https://${CIMD_HOST}/unregistered-${RUN_KEY}.json`;

  const CIMD_APP_ID = randomUUID();
  const CIMD_CLIENT_ID = randomUUID();
  const EVIL_APP_ID = randomUUID();
  const EVIL_CLIENT_ID = randomUUID();
  const ACCOUNT_ID = randomUUID();
  const USER_ID = randomUUID();

  // The document the stubbed CIMD host serves at `CIMD_URL`.
  let served: { status: number; body: unknown };
  const realFetch = globalThis.fetch;
  const fetchStub = vi.fn();

  const authorizeQuery = (overrides: Record<string, string> = {}) => ({
    client_id: CIMD_URL,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    state: 'e2e-state',
    code_challenge: challengeOf('unused-verifier'),
    code_challenge_method: 'S256',
    resource: MCP_RESOURCE_URL,
    ...overrides,
  });

  const authorize = (cookie: string | null, query: Record<string, string>) => {
    const req = request(app.getHttpServer()).get('/o-auth/authorize');
    if (cookie) req.set('Cookie', cookie);
    return req.query(query);
  };

  const signInCookie = async (): Promise<string> => {
    const res = await request(app.getHttpServer())
      .post('/o-auth/sign-in')
      .set('Origin', ALLOWED_ORIGIN)
      .send({ username: `e2e-cimd-${ACCOUNT_ID}`, password: PASSWORD })
      .expect(204);
    const cookies = ([] as string[]).concat(res.headers['set-cookie'] ?? []);
    const hubSession = cookies.find((cookie) => cookie.startsWith('hub_session='));
    if (!hubSession) throw new Error('Expected a hub_session cookie on the response');
    return hubSession.split(';')[0];
  };

  const ageSessions = (seconds: number) =>
    db.execute(sql`
      UPDATE o_auth_session SET created_at = NOW() - make_interval(secs => ${seconds})
      WHERE account_id = ${ACCOUNT_ID}
    `);

  const countCodes = async (): Promise<number> => {
    const result = await db.execute(
      sql`SELECT count(*)::int AS n FROM o_auth_authorization_code WHERE client_id = ${CIMD_CLIENT_ID}`,
    );
    if (Array.isArray(result)) throw new Error('expected a single-statement result');
    return (result.rows[0] as { n: number }).n;
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';
    process.env.APP_CORS_ORIGIN = ALLOWED_ORIGIN;
    process.env.MCP_RESOURCE_URL = MCP_RESOURCE_URL;
    process.env.OAUTH_CIMD_ALLOWED_HOSTS = CIMD_HOST;
    delete process.env.OAUTH_CIMD_MAX_AUTH_AGE_SECONDS;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-cimd-keys-'));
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

    // Only the CIMD URL is intercepted; anything else keeps reaching the real `fetch`.
    fetchStub.mockImplementation(async (input: string | URL | Request, init?: RequestInit) => {
      if (String(input) === CIMD_URL) {
        return new Response(JSON.stringify(served.body), { status: served.status });
      }
      return realFetch(input, init);
    });
    vi.stubGlobal('fetch', fetchStub);

    for (const [appId, clientId, code] of [
      [CIMD_APP_ID, CIMD_CLIENT_ID, CIMD_URL],
      [EVIL_APP_ID, EVIL_CLIENT_ID, EVIL_URL],
    ]) {
      await db.execute(sql`
        INSERT INTO o_auth_application (id, code, name, token_endpoint_auth_method, created_at)
        VALUES (${appId}, ${code}, 'E2E CIMD', 'NONE', NOW())
      `);
      await db.execute(sql`
        INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, redirect, created_at)
        VALUES (${clientId}, 'AUTHORIZATION_CODE', 'E2E CIMD Code Grant', false, true, ${REDIRECT_URI}, NOW())
      `);
      await db.execute(sql`
        INSERT INTO o_auth_application_client (application_id, client_id)
        VALUES (${appId}, ${clientId})
      `);
    }

    // The sign-in account belongs to the CIMD client, like the sibling suites do.
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-cimd-${ACCOUNT_ID}@test.local`}, ${`e2e-cimd-${ACCOUNT_ID}`},
        true, ${CIMD_CLIENT_ID}, ARRAY[]::varchar[], '{"all":[]}'::jsonb, ARRAY[]::uuid[], NOW()
      )
    `);
    await db.execute(sql`
      INSERT INTO iam_user (id, account_id, name, password, created_at)
      VALUES (${USER_ID}, ${ACCOUNT_ID}, 'E2E CIMD', ${bcrypt.hashSync(PASSWORD, 10)}, NOW())
    `);
  }, 60_000);

  beforeEach(() => {
    fetchStub.mockClear();
    served = { status: 200, body: { client_id: CIMD_URL, redirect_uris: [REDIRECT_URI] } };
  });

  afterAll(async () => {
    vi.unstubAllGlobals();
    try {
      if (db) {
        await db.execute(sql`
          DELETE FROM o_auth_refresh_token WHERE access_token_id IN (
            SELECT id FROM o_auth_access_token WHERE account_id = ${ACCOUNT_ID}
          )
        `);
        await db.execute(sql`DELETE FROM o_auth_credential WHERE account_id = ${ACCOUNT_ID}`);
        await db.execute(sql`DELETE FROM o_auth_access_token WHERE account_id = ${ACCOUNT_ID}`);
        await db.execute(sql`DELETE FROM o_auth_session WHERE account_id = ${ACCOUNT_ID}`);
        await db.execute(sql`
          DELETE FROM o_auth_authorization_code WHERE client_id IN (${CIMD_CLIENT_ID}, ${EVIL_CLIENT_ID})
        `);
        await db.execute(sql`DELETE FROM iam_user WHERE account_id = ${ACCOUNT_ID}`);
        await db.execute(sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`);
        await db.execute(sql`
          DELETE FROM o_auth_application_client WHERE application_id IN (${CIMD_APP_ID}, ${EVIL_APP_ID})
        `);
        await db.execute(sql`
          DELETE FROM o_auth_client WHERE id IN (${CIMD_CLIENT_ID}, ${EVIL_CLIENT_ID})
        `);
        await db.execute(sql`
          DELETE FROM o_auth_application WHERE id IN (${CIMD_APP_ID}, ${EVIL_APP_ID})
        `);
      }
    } finally {
      delete process.env.OAUTH_STRATEGY;
      delete process.env.APP_CORS_ORIGIN;
      delete process.env.MCP_RESOURCE_URL;
      delete process.env.OAUTH_CIMD_ALLOWED_HOSTS;
      delete process.env.OAUTH_PRIVATE_KEY_PATH;
      delete process.env.OAUTH_PUBLIC_KEY_PATH;
      rmSync(tmpKeysDir, { recursive: true, force: true });
      await app?.close();
    }
  }, 30_000);

  describe('identification', () => {
    it('rejects an unregistered CIMD URL with 400, no redirect and no document fetch', async () => {
      const res = await authorize(null, authorizeQuery({ client_id: UNREGISTERED_URL })).expect(
        400,
      );

      expect(res.headers.location).toBeUndefined();
      expect(fetchStub).not.toHaveBeenCalled();
    });

    it('rejects a registered host outside the allow-list with 400 and contacts nobody', async () => {
      const res = await authorize(null, authorizeQuery({ client_id: EVIL_URL })).expect(400);

      expect(res.headers.location).toBeUndefined();
      expect(fetchStub).not.toHaveBeenCalled();
    });
  });

  describe('document checks run before the sign-in redirect', () => {
    it('rejects a document whose client_id differs from the URL', async () => {
      served.body = { client_id: `https://${CIMD_HOST}/other.json`, redirect_uris: [REDIRECT_URI] };

      const res = await authorize(null, authorizeQuery()).expect(400);

      expect(res.headers.location).toBeUndefined();
      expect(fetchStub).toHaveBeenCalledTimes(1);
    });

    it('rejects a document that does not list the presented redirect_uri', async () => {
      served.body = { client_id: CIMD_URL, redirect_uris: [`https://${CIMD_HOST}/elsewhere`] };

      const res = await authorize(null, authorizeQuery()).expect(400);

      expect(res.headers.location).toBeUndefined();
    });

    it('rejects a document the host answers with HTTP 500', async () => {
      served.status = 500;

      await authorize(null, authorizeQuery()).expect(400);
    });

    it('rejects a document over 5 KB', async () => {
      served.body = {
        client_id: CIMD_URL,
        redirect_uris: [REDIRECT_URI],
        padding: 'x'.repeat(6 * 1024),
      };

      await authorize(null, authorizeQuery()).expect(400);
    });

    it('never echoes the self-asserted client_name', async () => {
      served.body = {
        client_id: CIMD_URL,
        redirect_uris: [REDIRECT_URI],
        client_name: 'Aurora Official',
      };

      const res = await authorize(null, authorizeQuery()).expect(302);

      expect(res.headers.location).not.toContain('Aurora');
    });
  });

  describe('resource indicator', () => {
    it('rejects a CIMD client without resource with invalid_target, even with no session', async () => {
      const { resource: _omitted, ...withoutResource } = authorizeQuery();

      const res = await authorize(null, withoutResource).expect(400);

      expect(res.headers.location).toBeUndefined();
      expect(res.body.error).toBe('invalid_target');
      expect(await countCodes()).toBe(0);
    });
  });

  describe('fresh session', () => {
    it('sends a user with no session to the sign-in with continue', async () => {
      const res = await authorize(null, authorizeQuery()).expect(302);

      expect(res.headers.location).toContain('/auth/sign-in?continue=');
      expect(await countCodes()).toBe(0);
    });

    it('ignores a two-hour-old session: sign-in redirect, no code', async () => {
      const cookie = await signInCookie();
      await ageSessions(7200);

      const res = await authorize(cookie, authorizeQuery()).expect(302);

      expect(res.headers.location).toContain('/auth/sign-in?continue=');
      expect(await countCodes()).toBe(0);
    });

    it('issues a code for the session the sign-in just created and binds the resource to its aud', async () => {
      await ageSessions(7200);
      const cookie = await signInCookie();
      const verifier = base64Url(randomBytes(32));

      const res = await authorize(
        cookie,
        authorizeQuery({ code_challenge: challengeOf(verifier) }),
      ).expect(302);
      const location = new URL(res.headers.location);
      expect(`${location.origin}${location.pathname}`).toBe(REDIRECT_URI);
      const code = location.searchParams.get('code') as string;
      expect(code).toEqual(expect.any(String));

      const stored = await db.execute(
        sql`SELECT resource FROM o_auth_authorization_code WHERE code = ${code}`,
      );
      if (Array.isArray(stored)) throw new Error('expected a single-statement result');
      expect((stored.rows[0] as { resource: string }).resource).toBe(MCP_RESOURCE_URL);

      const token = await request(app.getHttpServer())
        .post('/o-auth/token')
        .set('Content-Type', 'application/x-www-form-urlencoded')
        .send(
          new URLSearchParams({
            client_id: CIMD_URL,
            grant_type: 'authorization_code',
            code,
            redirect_uri: REDIRECT_URI,
            code_verifier: verifier,
            resource: MCP_RESOURCE_URL,
          }).toString(),
        );
      expect([200, 201]).toContain(token.status);
      const claims = JSON.parse(
        Buffer.from((token.body.access_token as string).split('.')[1], 'base64url').toString(),
      ) as { aud: string };
      expect(claims.aud).toBe(MCP_RESOURCE_URL);
    });
  });
});
