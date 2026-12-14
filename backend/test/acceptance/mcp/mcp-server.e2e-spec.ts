/**
 * E2E — read-only MCP server (T-467, group 7).
 *
 * Strategy: full AppModule (real DB), ephemeral RSA keypair, the real authorize -> token flow of a
 * CIMD client (the CIMD host is stubbed at the `fetch` boundary; every other URL reaches the real
 * `fetch`, which the MCP loopback to `/graphql` relies on). The app listens on an ephemeral port
 * and `APP_PORT` is set to it, because `query_resource` posts to `http://127.0.0.1:${APP_PORT}`.
 * The test app mounts no `/api` prefix, so the prefix exclusion in `main.ts` is outside what this
 * suite measures.
 *
 * `fixture/stateful-item` is the module flagged `hasMcp: true`. The fixture has no tenant, so a
 * tenant-scoped entry (`business-partner-portal/partner-contact`) is ADDED to the entries through a
 * provider override of the test module: the registry and the generated GraphQL operation are the
 * real ones.
 */

vi.hoisted(() => {
  process.env.THROTTLE_OAUTH_TOKEN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_AUTHORIZE_LIMIT = '1000';
});

import {
  MCP_ACCESS_PERMISSION,
  MCP_MODULE_ENTRIES,
  type McpModuleEntry,
} from '@app/mcp/domain/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { auroraMcpModules } from '@config/drizzle/aurora-field-schemas.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createHash, generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';

const ALLOWED_ORIGIN = 'https://hub.e2e-mcp.test';
const CIMD_HOST = 'client.e2e-mcp.test';
const MCP_RESOURCE_URL = 'https://erp.e2e-mcp.test/mcp';
const METADATA_URL = 'https://erp.e2e-mcp.test/.well-known/oauth-protected-resource/mcp';
const REDIRECT_URI = `https://${CIMD_HOST}/callback`;
const PASSWORD = 'e2e-mcp-password-123';
const MCP_HEADERS = { accept: 'application/json, text/event-stream' };

const PARTNER_CONTACT_ENTRY: McpModuleEntry = {
  aggregateName: 'BusinessPartnerPortalPartnerContact',
  description: 'Contact persons of business partners (tenant-scoped).',
  id: 'business-partner-portal/partner-contact',
  paginateOperation: 'businessPartnerPortalPaginatePartnerContacts',
  permission: 'businessPartnerPortal.partnerContact.get',
};

const base64Url = (buffer: Buffer): string => buffer.toString('base64url');
const challengeOf = (verifier: string): string =>
  base64Url(createHash('sha256').update(verifier).digest());

describe('MCP server (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let tmpKeysDir: string;
  let baseUrl: string;

  const RUN_KEY = randomUUID().slice(0, 8);
  const CIMD_URL = `https://${CIMD_HOST}/metadata-${RUN_KEY}.json`;
  const CIMD_APP_ID = randomUUID();
  const CIMD_CLIENT_ID = randomUUID();
  // A non-CIMD application: its token carries `aud = client_id` (no `resource` is asked for).
  const SPA_CODE = `e2e-mcp-spa-${RUN_KEY}`;
  const SPA_APP_ID = randomUUID();
  const SPA_CLIENT_ID = randomUUID();
  const TENANT_1 = randomUUID();
  const TENANT_2 = randomUUID();
  const STATE_ID = randomUUID();

  // Three accounts: the first reads only the fixture; the second reads partner contacts of TENANT_1;
  // the third can read the fixture on screen but holds no `mcp.access`. The first two hold it.
  const FIXTURE_ACCOUNT = {
    id: randomUUID(),
    userId: randomUUID(),
    username: `e2e-mcp-f-${RUN_KEY}`,
  };
  const TENANT_ACCOUNT = {
    id: randomUUID(),
    userId: randomUUID(),
    username: `e2e-mcp-t-${RUN_KEY}`,
  };

  const NO_ACCESS_ACCOUNT = {
    id: randomUUID(),
    userId: randomUUID(),
    username: `e2e-mcp-n-${RUN_KEY}`,
  };

  const realFetch = globalThis.fetch;
  const fetchStub = vi.fn();

  const signInCookie = async (username: string): Promise<string> => {
    const res = await request(app.getHttpServer())
      .post('/o-auth/sign-in')
      .set('Origin', ALLOWED_ORIGIN)
      .send({ username, password: PASSWORD })
      .expect(204);
    const cookies = ([] as string[]).concat(res.headers['set-cookie'] ?? []);
    const hubSession = cookies.find((cookie) => cookie.startsWith('hub_session='));
    if (!hubSession) throw new Error('Expected a hub_session cookie on the response');
    return hubSession.split(';')[0];
  };

  /** authorize -> code -> token; `resource` binds the token audience to the MCP resource. */
  const accessToken = async (
    username: string,
    resource?: string,
    applicationCode: string = CIMD_URL,
  ): Promise<string> => {
    const cookie = await signInCookie(username);
    const verifier = base64Url(randomBytes(32));
    const authorize = await request(app.getHttpServer())
      .get('/o-auth/authorize')
      .set('Cookie', cookie)
      .query({
        client_id: applicationCode,
        redirect_uri: REDIRECT_URI,
        response_type: 'code',
        state: 'e2e-state',
        code_challenge: challengeOf(verifier),
        code_challenge_method: 'S256',
        ...(resource ? { resource } : {}),
      })
      .expect(302);
    const code = new URL(authorize.headers.location).searchParams.get('code') as string;

    const token = await request(app.getHttpServer())
      .post('/o-auth/token')
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .send(
        new URLSearchParams({
          client_id: applicationCode,
          grant_type: 'authorization_code',
          code,
          redirect_uri: REDIRECT_URI,
          code_verifier: verifier,
          ...(resource ? { resource } : {}),
        }).toString(),
      );
    expect([200, 201]).toContain(token.status);
    return token.body.access_token as string;
  };

  const connect = async (token: string): Promise<Client> => {
    const client = new Client({ name: 'e2e', version: '0.0.0' });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`), {
        requestInit: { headers: { Authorization: `Bearer ${token}` } },
      }),
    );
    return client;
  };

  const textOf = (result: Awaited<ReturnType<Client['callTool']>>): string =>
    (result.content as Array<{ text: string }>)[0].text;

  const ROLES = { fixture: randomUUID(), tenant: randomUUID(), noAccess: randomUUID() };

  /**
   * Token issuance recomputes `dPermissions` and `dTenants` from the account's roles and tenant
   * pivot, so the grants are seeded the way IAM stores them: role + seeded permission rows, and
   * tenant + `iam_tenant_account`. Looking `mcp.access` up by name also proves that the `mcp`
   * package's declaration reached the IAM permission catalog at boot.
   */
  const insertAccount = async (
    account: { id: string; userId: string; username: string },
    roleId: string,
    permissions: string[],
    tenantId: string | null,
  ) => {
    await db.execute(sql`
      INSERT INTO iam_role (id, name, is_master, created_at)
      VALUES (${roleId}, ${`e2e-mcp-role-${roleId}`}, false, NOW())
    `);
    for (const permission of permissions) {
      const granted = await db.execute<{ id: string }>(
        sql`SELECT id FROM iam_permission WHERE name = ${permission}`,
      );
      const permissionId = granted.rows[0]?.id;
      if (!permissionId) throw new Error(`Seeded permission "${permission}" not found`);
      await db.execute(sql`
        INSERT INTO iam_permission_role (permission_id, role_id) VALUES (${permissionId}, ${roleId})
      `);
    }
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${account.id}, 'USER', ${`${account.username}@test.local`}, ${account.username},
        true, ${CIMD_CLIENT_ID}, ARRAY[]::varchar[], ${JSON.stringify({ all: permissions })}::jsonb,
        ${tenantId ? `{${tenantId}}` : '{}'}::uuid[], NOW()
      )
    `);
    await db.execute(sql`
      INSERT INTO iam_role_account (role_id, account_id) VALUES (${roleId}, ${account.id})
    `);
    if (tenantId) {
      await db.execute(sql`
        INSERT INTO iam_tenant_account (tenant_id, account_id) VALUES (${tenantId}, ${account.id})
      `);
    }
    await db.execute(sql`
      INSERT INTO iam_user (id, account_id, name, password, created_at)
      VALUES (${account.userId}, ${account.id}, 'E2E MCP', ${bcrypt.hashSync(PASSWORD, 10)}, NOW())
    `);
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';
    process.env.APP_CORS_ORIGIN = ALLOWED_ORIGIN;
    process.env.MCP_RESOURCE_URL = MCP_RESOURCE_URL;
    process.env.OAUTH_CIMD_ALLOWED_HOSTS = CIMD_HOST;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-mcp-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    writeFileSync(join(tmpKeysDir, 'oauth-private.key'), privateKey);
    writeFileSync(join(tmpKeysDir, 'oauth-public.key'), publicKey);
    process.env.OAUTH_PRIVATE_KEY_PATH = join(tmpKeysDir, 'oauth-private.key');
    process.env.OAUTH_PUBLIC_KEY_PATH = join(tmpKeysDir, 'oauth-public.key');

    const moduleRef: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MCP_MODULE_ENTRIES)
      .useValue([...auroraMcpModules, PARTNER_CONTACT_ENTRY])
      .compile();
    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');
    const port = ((app.getHttpServer() as unknown as Server).address() as AddressInfo).port;
    process.env.APP_PORT = String(port);
    baseUrl = `http://127.0.0.1:${port}`;
    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });

    fetchStub.mockImplementation(async (input: string | URL | Request, init?: RequestInit) => {
      if (String(input) === CIMD_URL) {
        return new Response(
          JSON.stringify({ client_id: CIMD_URL, redirect_uris: [REDIRECT_URI] }),
          { status: 200 },
        );
      }
      return realFetch(input, init);
    });
    vi.stubGlobal('fetch', fetchStub);

    await db.execute(sql`
      INSERT INTO o_auth_application (id, code, name, token_endpoint_auth_method, created_at)
      VALUES (${CIMD_APP_ID}, ${CIMD_URL}, 'E2E MCP', 'NONE', NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, redirect, created_at)
      VALUES (${CIMD_CLIENT_ID}, 'AUTHORIZATION_CODE', 'E2E MCP Code Grant', false, true, ${REDIRECT_URI}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_application_client (application_id, client_id)
      VALUES (${CIMD_APP_ID}, ${CIMD_CLIENT_ID})
    `);
    await db.execute(sql`
      INSERT INTO o_auth_application (id, code, name, token_endpoint_auth_method, created_at)
      VALUES (${SPA_APP_ID}, ${SPA_CODE}, 'E2E MCP SPA', 'NONE', NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, redirect, created_at)
      VALUES (${SPA_CLIENT_ID}, 'AUTHORIZATION_CODE', 'E2E MCP SPA Code Grant', false, true, ${REDIRECT_URI}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_application_client (application_id, client_id)
      VALUES (${SPA_APP_ID}, ${SPA_CLIENT_ID})
    `);

    for (const tenant of [TENANT_1, TENANT_2]) {
      await db.execute(sql`
        INSERT INTO iam_tenant (id, parent_id, name, is_active, created_at)
        VALUES (${tenant}, NULL, ${`e2e-mcp-tenant-${tenant}`}, true, NOW())
      `);
    }
    await insertAccount(
      FIXTURE_ACCOUNT,
      ROLES.fixture,
      [MCP_ACCESS_PERMISSION, 'fixture.statefulItem.get'],
      null,
    );
    await insertAccount(
      TENANT_ACCOUNT,
      ROLES.tenant,
      [MCP_ACCESS_PERMISSION, 'businessPartnerPortal.partnerContact.get'],
      TENANT_1,
    );
    await insertAccount(NO_ACCESS_ACCOUNT, ROLES.noAccess, ['fixture.statefulItem.get'], null);

    for (const code of [`e2e-mcp-a-${RUN_KEY}`, `e2e-mcp-b-${RUN_KEY}`, `e2e-mcp-c-${RUN_KEY}`]) {
      await db.execute(sql`
        INSERT INTO fixture_stateful_item (id, code, state_id, created_at)
        VALUES (${randomUUID()}, ${code}, ${STATE_ID}, NOW())
      `);
    }
    for (const [tenant, name] of [
      [TENANT_1, 'one'],
      [TENANT_2, 'two'],
    ]) {
      await db.execute(sql`
        INSERT INTO business_partner_portal_partner_contact
          (id, tenant_id, business_partner_id, first_name, last_name, email, created_at)
        VALUES (${randomUUID()}, ${tenant}, ${randomUUID()}, ${`E2E-${RUN_KEY}`}, ${`tenant-${name}`},
          ${`${name}-${RUN_KEY}@test.local`}, NOW())
      `);
    }
  }, 60_000);

  afterAll(async () => {
    vi.unstubAllGlobals();
    try {
      if (db) {
        const accounts = sql`${FIXTURE_ACCOUNT.id}, ${TENANT_ACCOUNT.id}, ${NO_ACCESS_ACCOUNT.id}`;
        await db.execute(sql`
          DELETE FROM o_auth_refresh_token WHERE access_token_id IN (
            SELECT id FROM o_auth_access_token WHERE account_id IN (${accounts})
          )
        `);
        await db.execute(sql`DELETE FROM o_auth_credential WHERE account_id IN (${accounts})`);
        await db.execute(sql`DELETE FROM o_auth_access_token WHERE account_id IN (${accounts})`);
        await db.execute(sql`DELETE FROM o_auth_session WHERE account_id IN (${accounts})`);
        await db.execute(
          sql`DELETE FROM o_auth_authorization_code WHERE client_id IN (${CIMD_CLIENT_ID}, ${SPA_CLIENT_ID})`,
        );
        await db.execute(sql`DELETE FROM iam_user WHERE account_id IN (${accounts})`);
        await db.execute(sql`DELETE FROM iam_tenant_account WHERE account_id IN (${accounts})`);
        await db.execute(sql`DELETE FROM iam_role_account WHERE account_id IN (${accounts})`);
        await db.execute(sql`DELETE FROM iam_account WHERE id IN (${accounts})`);
        await db.execute(sql`
          DELETE FROM iam_permission_role WHERE role_id IN (${ROLES.fixture}, ${ROLES.tenant}, ${ROLES.noAccess})
        `);
        await db.execute(
          sql`DELETE FROM iam_role WHERE id IN (${ROLES.fixture}, ${ROLES.tenant}, ${ROLES.noAccess})`,
        );
        await db.execute(sql`DELETE FROM iam_tenant WHERE id IN (${TENANT_1}, ${TENANT_2})`);
        await db.execute(sql`DELETE FROM fixture_stateful_item WHERE state_id = ${STATE_ID}`);
        await db.execute(sql`
          DELETE FROM business_partner_portal_partner_contact WHERE first_name = ${`E2E-${RUN_KEY}`}
        `);
        await db.execute(
          sql`DELETE FROM o_auth_application_client WHERE application_id = ${CIMD_APP_ID}`,
        );
        await db.execute(sql`DELETE FROM o_auth_client WHERE id = ${CIMD_CLIENT_ID}`);
        await db.execute(sql`DELETE FROM o_auth_application WHERE id = ${CIMD_APP_ID}`);
        await db.execute(
          sql`DELETE FROM o_auth_application_client WHERE application_id = ${SPA_APP_ID}`,
        );
        await db.execute(sql`DELETE FROM o_auth_client WHERE id = ${SPA_CLIENT_ID}`);
        await db.execute(sql`DELETE FROM o_auth_application WHERE id = ${SPA_APP_ID}`);
      }
    } finally {
      for (const key of [
        'OAUTH_STRATEGY',
        'APP_CORS_ORIGIN',
        'MCP_RESOURCE_URL',
        'OAUTH_CIMD_ALLOWED_HOSTS',
        'OAUTH_PRIVATE_KEY_PATH',
        'OAUTH_PUBLIC_KEY_PATH',
        'APP_PORT',
      ]) {
        delete process.env[key];
      }
      rmSync(tmpKeysDir, { recursive: true, force: true });
      await app?.close();
    }
  }, 30_000);

  describe('discovery and authentication', () => {
    it('serves the protected-resource metadata publicly, naming the authorization server', async () => {
      const metadata = await request(app.getHttpServer())
        .get('/.well-known/oauth-protected-resource/mcp')
        .expect(200);
      const authorizationServer = await request(app.getHttpServer())
        .get('/.well-known/oauth-authorization-server')
        .expect(200);

      expect(metadata.body.resource).toBe(MCP_RESOURCE_URL);
      expect(metadata.body.bearer_methods_supported).toEqual(['header']);
      expect(metadata.body.authorization_servers[0]).toBe(authorizationServer.body.issuer);
    });

    it('answers 401 with resource_metadata and no error code when no token is sent', async () => {
      const res = await request(app.getHttpServer())
        .post('/mcp')
        .set(MCP_HEADERS)
        .send({ jsonrpc: '2.0', id: 1, method: 'tools/list' })
        .expect(401);

      expect(res.headers['www-authenticate']).toBe(`Bearer resource_metadata="${METADATA_URL}"`);
    });

    it('refuses a token issued to the application (aud = client_id) with invalid_token', async () => {
      const applicationToken = await accessToken(FIXTURE_ACCOUNT.username, undefined, SPA_CODE);

      const res = await request(app.getHttpServer())
        .post('/mcp')
        .set(MCP_HEADERS)
        .set('Authorization', `Bearer ${applicationToken}`)
        .send({ jsonrpc: '2.0', id: 1, method: 'tools/list' })
        .expect(401);

      expect(res.headers['www-authenticate']).toContain('error="invalid_token"');
      expect(res.headers['www-authenticate']).toContain(`resource_metadata="${METADATA_URL}"`);
    });

    it('refuses a CIMD authorize without resource, so no application-audience token can exist', async () => {
      const cookie = await signInCookie(FIXTURE_ACCOUNT.username);

      const res = await request(app.getHttpServer())
        .get('/o-auth/authorize')
        .set('Cookie', cookie)
        .query({
          client_id: CIMD_URL,
          redirect_uri: REDIRECT_URI,
          response_type: 'code',
          state: 'e2e-state',
          code_challenge: challengeOf(base64Url(randomBytes(32))),
          code_challenge_method: 'S256',
        })
        .expect(400);

      expect(res.headers.location).toBeUndefined();
      expect(res.body.error).toBe('invalid_target');
    });

    it('answers 403, not 401, to a valid MCP token of an account without mcp.access, and runs no tool', async () => {
      const token = await accessToken(NO_ACCESS_ACCOUNT.username, MCP_RESOURCE_URL);

      const res = await request(app.getHttpServer())
        .post('/mcp')
        .set(MCP_HEADERS)
        .set('Authorization', `Bearer ${token}`)
        .send({
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
          params: {
            protocolVersion: '2025-06-18',
            capabilities: {},
            clientInfo: { name: 'e2e', version: '0.0.0' },
          },
        })
        .expect(403);

      expect(res.headers['www-authenticate']).toBeUndefined();
      expect(res.body).toMatchObject({ statusCode: 403, error: 'forbidden' });
      expect(res.body.result).toBeUndefined();

      const tools = await request(app.getHttpServer())
        .post('/mcp')
        .set(MCP_HEADERS)
        .set('Authorization', `Bearer ${token}`)
        .send({
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/call',
          params: { name: 'list_resources', arguments: {} },
        })
        .expect(403);
      expect(tools.body.result).toBeUndefined();
    }, 30_000);

    it('refuses a revoked MCP token with invalid_token', async () => {
      const token = await accessToken(FIXTURE_ACCOUNT.username, MCP_RESOURCE_URL);
      const { jti } = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()) as {
        jti: string;
      };
      await db.execute(sql`UPDATE o_auth_access_token SET is_revoked = true WHERE id = ${jti}`);

      const res = await request(app.getHttpServer())
        .post('/mcp')
        .set(MCP_HEADERS)
        .set('Authorization', `Bearer ${token}`)
        .send({ jsonrpc: '2.0', id: 1, method: 'tools/list' })
        .expect(401);

      expect(res.headers['www-authenticate']).toContain('error="invalid_token"');
    });
  });

  describe('tools', () => {
    it('runs authorize -> token -> initialize -> tools/list -> query_resource on the fixture module', async () => {
      const token = await accessToken(FIXTURE_ACCOUNT.username, MCP_RESOURCE_URL);
      const client = await connect(token);

      const { tools } = await client.listTools();
      expect(tools.map((tool) => tool.name).sort()).toEqual([
        'describe_resource',
        'list_resources',
        'query_resource',
      ]);
      for (const tool of tools) expect(tool.annotations?.readOnlyHint).toBe(true);

      const listed = await client.callTool({ name: 'list_resources', arguments: {} });
      expect(JSON.parse(textOf(listed)).map((resource: { id: string }) => resource.id)).toEqual([
        'fixture/stateful-item',
      ]);

      const described = await client.callTool({
        name: 'describe_resource',
        arguments: { module: 'fixture/stateful-item' },
      });
      const shape = JSON.parse(textOf(described));
      expect(shape.properties.map((property: { name: string }) => property.name)).toContain('code');
      expect(
        shape.properties.find((property: { name: string }) => property.name === 'code').description,
      ).toContain('Free-text label');

      const queried = await client.callTool({
        name: 'query_resource',
        arguments: {
          module: 'fixture/stateful-item',
          where: {
            code: {
              in: [`e2e-mcp-a-${RUN_KEY}`, `e2e-mcp-b-${RUN_KEY}`, `e2e-mcp-c-${RUN_KEY}`],
            },
          },
          order: [{ field: 'code', dir: 'desc' }],
          limit: 2,
        },
      });
      const page = JSON.parse(textOf(queried));
      expect(queried.isError).toBeFalsy();
      expect(page.rows.map((row: { code: string }) => row.code)).toEqual([
        `e2e-mcp-c-${RUN_KEY}`,
        `e2e-mcp-b-${RUN_KEY}`,
      ]);
      expect(page.count).toBe(3);
      expect(page.total).toBeGreaterThanOrEqual(3);

      await client.close();
    }, 60_000);

    it('answers a module without the read permission exactly as an unknown module', async () => {
      const client = await connect(await accessToken(FIXTURE_ACCOUNT.username, MCP_RESOURCE_URL));

      const unreadable = await client.callTool({
        name: 'query_resource',
        arguments: { module: PARTNER_CONTACT_ENTRY.id },
      });
      const unknown = await client.callTool({
        name: 'query_resource',
        arguments: { module: 'nope/nothing' },
      });

      expect(unreadable.isError).toBe(true);
      expect(textOf(unreadable).replace(PARTNER_CONTACT_ENTRY.id, 'X')).toBe(
        textOf(unknown).replace('nope/nothing', 'X'),
      );
      await client.close();
    }, 60_000);

    it('keeps the tenant scope of the account: no row of another tenant is returned', async () => {
      const client = await connect(await accessToken(TENANT_ACCOUNT.username, MCP_RESOURCE_URL));

      const result = await client.callTool({
        name: 'query_resource',
        arguments: {
          module: PARTNER_CONTACT_ENTRY.id,
          where: { firstName: { eq: `E2E-${RUN_KEY}` } },
        },
      });

      expect(result.isError).toBeFalsy();
      const page = JSON.parse(textOf(result));
      expect(page.rows.map((row: { lastName: string }) => row.lastName)).toEqual(['tenant-one']);
      await client.close();
    }, 60_000);

    it('surfaces an invalid DSL as a tool error and keeps the session usable', async () => {
      const client = await connect(await accessToken(FIXTURE_ACCOUNT.username, MCP_RESOURCE_URL));

      const invalid = await client.callTool({
        name: 'query_resource',
        arguments: { module: 'fixture/stateful-item', where: { code: { nonsense: 'x' } } },
      });
      const next = await client.callTool({ name: 'list_resources', arguments: {} });

      expect(invalid.isError).toBe(true);
      expect(textOf(invalid).length).toBeGreaterThan(0);
      expect(next.isError).toBeFalsy();
      await client.close();
    }, 60_000);
  });
  describe('audience confinement', () => {
    const graphql = (token: string, query: string, extraHeaders: Record<string, string> = {}) =>
      request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${token}`)
        .set(extraHeaders)
        .send({ query });

    const errorCodes = (body: { errors?: Array<{ extensions?: Record<string, unknown> }> }) =>
      JSON.stringify(body.errors ?? []);

    it('refuses the MCP token on a GraphQL query sent directly', async () => {
      const token = await accessToken(FIXTURE_ACCOUNT.username, MCP_RESOURCE_URL);

      const res = await graphql(token, '{ fixtureGetStatefulItems { id } }');

      expect(errorCodes(res.body)).toContain('invalid_token');
      expect(res.body.data?.fixtureGetStatefulItems ?? null).toBeNull();
    }, 30_000);

    it('refuses the MCP token on a GraphQL mutation sent directly', async () => {
      const token = await accessToken(FIXTURE_ACCOUNT.username, MCP_RESOURCE_URL);

      const res = await graphql(
        token,
        `mutation { fixtureDeleteStatefulItemById(id: "${randomUUID()}") { id } }`,
      );

      expect(errorCodes(res.body)).toContain('invalid_token');
    }, 30_000);

    it('refuses the MCP token on GraphQL with a forged internal secret', async () => {
      const token = await accessToken(FIXTURE_ACCOUNT.username, MCP_RESOURCE_URL);

      const res = await graphql(token, '{ fixtureGetStatefulItems { id } }', {
        'x-aurora-internal-call': 'f'.repeat(64),
      });

      expect(errorCodes(res.body)).toContain('invalid_token');
    }, 30_000);

    it('refuses the MCP token on oAuthCreateImpersonateToken', async () => {
      const token = await accessToken(FIXTURE_ACCOUNT.username, MCP_RESOURCE_URL);

      const res = await graphql(
        token,
        `mutation { oAuthCreateImpersonateToken(payload: { targetAccountId: "${TENANT_ACCOUNT.id}" }) { accessToken } }`,
      );

      expect(errorCodes(res.body)).toContain('invalid_token');
      expect(JSON.stringify(res.body)).not.toContain('accessToken":"');
    }, 30_000);

    it('refuses the MCP token on a REST route', async () => {
      const token = await accessToken(FIXTURE_ACCOUNT.username, MCP_RESOURCE_URL);

      await request(app.getHttpServer())
        .post('/fixture/stateful-item/find')
        .set('Authorization', `Bearer ${token}`)
        .send({})
        .expect(401);
    }, 30_000);

    it('keeps accepting a token issued to the application on GraphQL', async () => {
      const token = await accessToken(FIXTURE_ACCOUNT.username, undefined, SPA_CODE);

      const res = await graphql(token, '{ fixtureGetStatefulItems { id } }');

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.fixtureGetStatefulItems.length).toBeGreaterThanOrEqual(3);
    }, 30_000);
  });
});
