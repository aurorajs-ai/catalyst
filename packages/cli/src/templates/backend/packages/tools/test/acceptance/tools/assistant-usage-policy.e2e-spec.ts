/**
 * E2E — usage policies and usage ledger of the assistant (change `add-help-center-assistant`,
 * task 1.9, spec `tools-assistant-usage-policies`).
 *
 * Boots the real `AppModule` (real database, real GraphQL and REST pipelines) and proves:
 *  - the policy CRUD works under its generated `tools.assistantUsagePolicy.*` permissions and an
 *    account without them is refused;
 *  - a second policy for the same role is refused and the existing one is unchanged;
 *  - deleting a role (through its real `iamDeleteRoleById` mutation) removes its policy;
 *  - the usage ledger exposes no create, update, upsert or delete operation, neither in GraphQL
 *    nor in REST;
 *  - the permissions `tools.assistant.access` and `tools.assistant.ask` are seeded.
 *
 * FIXTURE ISOLATION. The roles, the policies, the accounts and their tokens are owned by the suite
 * and keyed to ids generated per run; `afterAll` removes them, so a red run leaves no garbage and
 * the suite can be re-run against the shared database. The usage table is never written.
 *
 * Runs against the shared database: it is executed by the owner, not by CI.
 */

import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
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

const RUN_KEY = randomUUID().slice(0, 8);

const ADMIN_ID = randomUUID();
const READER_ID = randomUUID();
const ROLE_ID = randomUUID();
const ROLE_TO_DELETE_ID = randomUUID();
const POLICY_ID = randomUUID();
const DUPLICATE_POLICY_ID = randomUUID();
const CASCADE_POLICY_ID = randomUUID();

const POLICY_PERMISSIONS = [
  'tools.assistantUsagePolicy.get',
  'tools.assistantUsagePolicy.create',
  'tools.assistantUsagePolicy.update',
  'tools.assistantUsagePolicy.delete',
];

describe('tools assistant — usage policies and usage ledger (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let adminToken: string;
  let readerToken: string;

  const graphql = (token: string, query: string, variables?: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ query, variables });

  const policyRows = async (ids: string[]) => {
    const { rows } = await db.execute<{ id: string; role_id: string; monthly_token_limit: number }>(
      sql`SELECT id, role_id, monthly_token_limit FROM tools_assistant_usage_policy WHERE id IN (${sql.join(
        ids.map((id) => sql`${id}`),
        sql`, `,
      )})`,
    );
    return rows;
  };

  const insertAccount = async (id: string, label: string, permissions: string[]) => {
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, 'USER', ${`e2e-assistant-${label}-${RUN_KEY}@test.local`}, ${`e2e-assistant-${label}-${RUN_KEY}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${JSON.stringify({ all: permissions })}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
  };

  const insertRole = async (id: string, label: string) => {
    await db.execute(sql`
      INSERT INTO iam_role (id, name, is_master, created_at)
      VALUES (${id}, ${`e2e-assistant-${label}-${RUN_KEY}`}, false, NOW())
    `);
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // Ephemeral RSA keypair, this suite's own, never the dev environment's `.keys/`.
    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-assistant-policy-keys-'));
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

    await insertAccount(ADMIN_ID, 'admin', [...POLICY_PERMISSIONS, 'iam.role.delete']);
    await insertAccount(READER_ID, 'reader', ['tools.assistantUsagePolicy.get']);
    await insertRole(ROLE_ID, 'policy');
    await insertRole(ROLE_TO_DELETE_ID, 'to-delete');

    adminToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: ADMIN_ID })).token;
    readerToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: READER_ID })).token;
  }, 60_000);

  afterAll(async () => {
    const failures: string[] = [];
    try {
      if (db) {
        const statements = [
          sql`DELETE FROM tools_assistant_usage_policy WHERE id IN (${POLICY_ID}, ${DUPLICATE_POLICY_ID}, ${CASCADE_POLICY_ID}) OR role_id IN (${ROLE_ID}, ${ROLE_TO_DELETE_ID})`,
          sql`DELETE FROM iam_role WHERE id IN (${ROLE_ID}, ${ROLE_TO_DELETE_ID})`,
          sql`DELETE FROM iam_account WHERE id IN (${ADMIN_ID}, ${READER_ID})`,
        ];
        await deleteAccessTokenFixtures(db);
        for (const statement of statements) {
          try {
            await db.execute(statement);
          } catch (error) {
            failures.push(error instanceof Error ? error.message : String(error));
          }
        }
      }
    } finally {
      delete process.env.OAUTH_STRATEGY;
      delete process.env.OAUTH_PRIVATE_KEY_PATH;
      delete process.env.OAUTH_PUBLIC_KEY_PATH;
      rmSync(tmpKeysDir, { recursive: true, force: true });
      await app?.close();
    }
    if (failures.length > 0) {
      throw new Error(`e2e cleanup failed: ${failures.join(' | ')}`);
    }
  }, 30_000);

  describe('policy CRUD under its generated permissions', () => {
    it('refuses an account without the create permission and stores nothing', async () => {
      const res = await graphql(
        readerToken,
        `
          mutation ($payload: ToolsCreateAssistantUsagePolicyInput!) {
            toolsCreateAssistantUsagePolicy(payload: $payload) {
              id
            }
          }
        `,
        { payload: { id: POLICY_ID, roleId: ROLE_ID, monthlyTokenLimit: 1000 } },
      );

      expect(res.body.errors).toBeDefined();
      expect(await policyRows([POLICY_ID])).toHaveLength(0);
    });

    it('creates a policy', async () => {
      const res = await graphql(
        adminToken,
        `
          mutation ($payload: ToolsCreateAssistantUsagePolicyInput!) {
            toolsCreateAssistantUsagePolicy(payload: $payload) {
              id
              roleId
              monthlyTokenLimit
            }
          }
        `,
        { payload: { id: POLICY_ID, roleId: ROLE_ID, monthlyTokenLimit: 200000 } },
      );

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.toolsCreateAssistantUsagePolicy).toEqual({
        id: POLICY_ID,
        roleId: ROLE_ID,
        monthlyTokenLimit: 200000,
      });
    });

    it('reads it with the get permission alone', async () => {
      const res = await graphql(
        readerToken,
        `
          query ($id: ID!) {
            toolsFindAssistantUsagePolicyById(id: $id) {
              id
              roleId
              monthlyTokenLimit
            }
          }
        `,
        { id: POLICY_ID },
      );

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.toolsFindAssistantUsagePolicyById).toEqual({
        id: POLICY_ID,
        roleId: ROLE_ID,
        monthlyTokenLimit: 200000,
      });
    });

    it('refuses an update from an account without the update permission', async () => {
      const res = await graphql(
        readerToken,
        `
          mutation ($payload: ToolsUpdateAssistantUsagePolicyByIdInput!) {
            toolsUpdateAssistantUsagePolicyById(payload: $payload) {
              id
            }
          }
        `,
        { payload: { id: POLICY_ID, monthlyTokenLimit: 1 } },
      );

      expect(res.body.errors).toBeDefined();
      expect((await policyRows([POLICY_ID]))[0].monthly_token_limit).toBe(200000);
    });

    it('updates the limit', async () => {
      const res = await graphql(
        adminToken,
        `
          mutation ($payload: ToolsUpdateAssistantUsagePolicyByIdInput!) {
            toolsUpdateAssistantUsagePolicyById(payload: $payload) {
              id
              monthlyTokenLimit
            }
          }
        `,
        { payload: { id: POLICY_ID, monthlyTokenLimit: 50000 } },
      );

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.toolsUpdateAssistantUsagePolicyById.monthlyTokenLimit).toBe(50000);
      expect((await policyRows([POLICY_ID]))[0].monthly_token_limit).toBe(50000);
    });

    it('lists it', async () => {
      const res = await graphql(
        adminToken,
        `
          query ($query: QueryStatementInput) {
            toolsGetAssistantUsagePolicies(query: $query) {
              id
            }
          }
        `,
        { query: { where: { id: { eq: POLICY_ID } } } },
      );

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.toolsGetAssistantUsagePolicies).toEqual([{ id: POLICY_ID }]);
    });

    it('refuses a second policy for the same role and leaves the existing one unchanged', async () => {
      const res = await graphql(
        adminToken,
        `
          mutation ($payload: ToolsCreateAssistantUsagePolicyInput!) {
            toolsCreateAssistantUsagePolicy(payload: $payload) {
              id
            }
          }
        `,
        { payload: { id: DUPLICATE_POLICY_ID, roleId: ROLE_ID, monthlyTokenLimit: 999 } },
      );

      expect(res.body.errors).toBeDefined();
      expect(await policyRows([DUPLICATE_POLICY_ID])).toHaveLength(0);

      const existing = await policyRows([POLICY_ID]);
      expect(existing).toHaveLength(1);
      expect(existing[0]).toMatchObject({ role_id: ROLE_ID, monthly_token_limit: 50000 });
    });

    it('refuses a delete from an account without the delete permission', async () => {
      const res = await graphql(
        readerToken,
        `
          mutation ($id: ID!) {
            toolsDeleteAssistantUsagePolicyById(id: $id) {
              id
            }
          }
        `,
        { id: POLICY_ID },
      );

      expect(res.body.errors).toBeDefined();
      expect(await policyRows([POLICY_ID])).toHaveLength(1);
    });

    it('deletes the policy', async () => {
      const res = await graphql(
        adminToken,
        `
          mutation ($id: ID!) {
            toolsDeleteAssistantUsagePolicyById(id: $id) {
              id
            }
          }
        `,
        { id: POLICY_ID },
      );

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.toolsDeleteAssistantUsagePolicyById.id).toBe(POLICY_ID);
      expect(await policyRows([POLICY_ID])).toHaveLength(0);
    });
  });

  describe('role deletion', () => {
    it('removes the policy of the deleted role', async () => {
      await db.execute(sql`
        INSERT INTO tools_assistant_usage_policy (id, role_id, monthly_token_limit, created_at)
        VALUES (${CASCADE_POLICY_ID}, ${ROLE_TO_DELETE_ID}, 100, NOW())
      `);
      expect(await policyRows([CASCADE_POLICY_ID])).toHaveLength(1);

      const res = await graphql(
        adminToken,
        `
          mutation ($id: ID!) {
            iamDeleteRoleById(id: $id) {
              id
            }
          }
        `,
        { id: ROLE_TO_DELETE_ID },
      );

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.iamDeleteRoleById.id).toBe(ROLE_TO_DELETE_ID);

      const { rows: roles } = await db.execute<{ id: string }>(
        sql`SELECT id FROM iam_role WHERE id = ${ROLE_TO_DELETE_ID}`,
      );
      expect(roles).toHaveLength(0);
      expect(await policyRows([CASCADE_POLICY_ID])).toHaveLength(0);
    });
  });

  describe('the usage ledger has no write operation', () => {
    const WRITE_MUTATIONS = [
      'toolsCreateAssistantUsage',
      'toolsCreateAssistantUsages',
      'toolsUpdateAssistantUsageById',
      'toolsUpdateAssistantUsages',
      'toolsUpsertAssistantUsage',
      'toolsDeleteAssistantUsageById',
      'toolsDeleteAssistantUsages',
    ];

    it('control: GraphQL reports a missing argument, not a missing field, for a mutation that exists', async () => {
      const res = await graphql(
        adminToken,
        `
          mutation {
            toolsCreateAssistantUsagePolicy {
              id
            }
          }
        `,
      );

      expect(res.body.errors?.[0]?.message).not.toMatch(/Cannot query field/);
    });

    it.each(WRITE_MUTATIONS)('GraphQL has no %s mutation', async (name) => {
      const res = await graphql(adminToken, `mutation { ${name} }`);

      expect(res.body.errors?.[0]?.message).toMatch(/Cannot query field/);
    });

    it.each([
      ['post', '/tools/assistant-usage/create'],
      ['post', '/tools/assistant-usages/create'],
      ['put', '/tools/assistant-usage/update'],
      ['put', '/tools/assistant-usages/update'],
      ['put', '/tools/assistant-usage/upsert'],
      ['delete', `/tools/assistant-usage/delete/${randomUUID()}`],
      ['delete', '/tools/assistant-usages/delete'],
    ] as const)('REST has no %s %s route', async (method, path) => {
      await request(app.getHttpServer())
        [method](path)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });

  describe('seeded permissions', () => {
    it('seeds tools.assistant.access and tools.assistant.ask', async () => {
      const { rows } = await db.execute<{ name: string }>(
        sql`SELECT name FROM iam_permission WHERE name IN ('tools.assistant.access', 'tools.assistant.ask') ORDER BY name`,
      );

      expect(rows.map((row) => row.name)).toEqual([
        'tools.assistant.access',
        'tools.assistant.ask',
      ]);
    });
  });
});
