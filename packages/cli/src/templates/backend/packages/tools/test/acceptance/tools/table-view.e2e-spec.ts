/**
 * E2E — saved table views: visibility by tenant tree, derived permission and account cleanup.
 *
 * Fully-booted `AppModule`, real database, real GraphQL resolvers. The tenant tree is
 * P <- C and P <- S1, P <- S2 (raw SQL). Accounts carry the direct tenant through the
 * `iam_tenant_account` pivot and the ancestors in `d_ancestor_tenants`, as the IAM handlers store
 * them. The list read permission is `iam.tag.get`, derived from the `tableId` `iam.tag.list`.
 *
 * Also proves task 4.4: the `tools.tableView.share` permission row exists after the boot seeders.
 */

import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { toolsParseMigrationSql } from '../../../src/@app/tools/migration/shared/functions/tools-parse-migration-sql.function.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

const TABLE_ID = 'iam.tag.list';
const READ_PERMISSION = 'iam.tag.get';
const SHARE_PERMISSION = 'tools.tableView.share';

describe('tools table views (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const TENANT_P = randomUUID();
  const TENANT_C = randomUUID();
  const TENANT_S1 = randomUUID();
  const TENANT_S2 = randomUUID();
  const OWNER_P = randomUUID();
  const OWNER_S1 = randomUUID();
  const READER_S1 = randomUUID();
  const READER_S2 = randomUUID();
  const READER_C = randomUUID();
  const NO_READ = randomUUID();
  const LEAVER = randomUUID();
  const ADMIN = randomUUID();
  const SUDO = randomUUID();
  const ACCOUNT_IDS = [
    OWNER_P,
    OWNER_S1,
    READER_S1,
    READER_S2,
    READER_C,
    NO_READ,
    LEAVER,
    ADMIN,
    SUDO,
  ];
  const TENANT_IDS = [TENANT_P, TENANT_C, TENANT_S1, TENANT_S2];

  const tokens = new Map<string, string>();

  const insertTenant = async (id: string, parentId: string | null) => {
    await db.execute(sql`
      INSERT INTO iam_tenant (id, parent_id, name, is_active, created_at)
      VALUES (${id}, ${parentId}, ${`e2e-table-view-${id}`}, true, NOW())
    `);
  };

  const insertAccount = async (
    id: string,
    permissions: string[],
    directTenantId: string | null,
    ancestorTenantIds: string[],
  ) => {
    const dPermissions = JSON.stringify({ all: permissions });
    const ancestors = `{${ancestorTenantIds.join(',')}}`;
    const direct = directTenantId ? `{${directTenantId}}` : '{}';

    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, d_ancestor_tenants, created_at)
      VALUES (
        ${id}, 'USER', ${`e2e-table-view-${id}@test.local`}, ${`e2e-table-view-${id}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ${direct}::uuid[], ${ancestors}::uuid[], NOW()
      )
    `);

    if (directTenantId) {
      await db.execute(sql`
        INSERT INTO iam_tenant_account (tenant_id, account_id) VALUES (${directTenantId}, ${id})
      `);
    }

    tokens.set(id, (await createAccessTokenFixture(db, jwtSigner, { accountId: id })).token);
  };

  const gql = (accountId: string, query: string, variables: Record<string, unknown> = {}) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokens.get(accountId)}`)
      .set('Content-Type', 'application/json')
      .send({ query, variables });

  const CREATE = `mutation ($payload: ToolsCreateOwnTableViewInput!) {
    toolsCreateOwnTableView(payload: $payload) { id name isShared tenantId ownerAccountId }
  }`;
  const VISIBLE = `query ($tableId: GraphQLString!) {
    toolsGetVisibleTableView(tableId: $tableId) { id name isShared ownerAccountId }
  }`;

  const createView = async (
    accountId: string,
    payload: { name: string; isShared?: boolean; tenantId?: string },
  ): Promise<string> => {
    const res = await gql(accountId, CREATE, {
      payload: { tableId: TABLE_ID, state: { sort: 'name' }, ...payload },
    }).expect(200);

    expect(res.body.errors).toBeUndefined();

    return res.body.data.toolsCreateOwnTableView.id as string;
  };

  const visibleIds = async (accountId: string): Promise<string[]> => {
    const res = await gql(accountId, VISIBLE, { tableId: TABLE_ID }).expect(200);

    expect(res.body.errors).toBeUndefined();

    return (res.body.data.toolsGetVisibleTableView as Array<{ id: string }>).map((row) => row.id);
  };

  let sharedInP: string;
  let sharedInS1: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // Ephemeral RSA keypair — this suite's own, never the dev environment's `.keys/`.
    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-table-view-keys-'));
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

    await insertTenant(TENANT_P, null);
    await insertTenant(TENANT_C, TENANT_P);
    await insertTenant(TENANT_S1, TENANT_P);
    await insertTenant(TENANT_S2, TENANT_P);

    const both = [READ_PERMISSION, SHARE_PERMISSION];
    await insertAccount(OWNER_P, both, TENANT_P, []);
    await insertAccount(OWNER_S1, both, TENANT_S1, [TENANT_P]);
    await insertAccount(READER_S1, [READ_PERMISSION], TENANT_S1, [TENANT_P]);
    await insertAccount(READER_S2, [READ_PERMISSION], TENANT_S2, [TENANT_P]);
    await insertAccount(READER_C, [READ_PERMISSION], TENANT_C, [TENANT_P]);
    await insertAccount(NO_READ, [], TENANT_S1, [TENANT_P]);
    await insertAccount(LEAVER, both, TENANT_S1, [TENANT_P]);
    await insertAccount(ADMIN, ['iam.account.delete'], null, []);
    await insertAccount(SUDO, ['iam.sudo', READ_PERMISSION], TENANT_S1, [TENANT_P]);

    sharedInP = await createView(OWNER_P, { name: 'P shared', isShared: true, tenantId: TENANT_P });
    sharedInS1 = await createView(OWNER_S1, {
      name: 'S1 shared',
      isShared: true,
      tenantId: TENANT_S1,
    });
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      for (const id of ACCOUNT_IDS) {
        await db.execute(sql`DELETE FROM tools_table_view WHERE owner_account_id = ${id}`);
      }
      for (const id of TENANT_IDS) {
        await db.execute(sql`DELETE FROM tools_table_view WHERE tenant_id = ${id}`);
      }
      for (const id of ACCOUNT_IDS) {
        await db.execute(sql`DELETE FROM iam_tenant_account WHERE account_id = ${id}`);
        await db.execute(sql`DELETE FROM iam_account WHERE id = ${id}`);
      }
      for (const id of TENANT_IDS) {
        await db.execute(sql`DELETE FROM iam_tenant WHERE id = ${id}`);
      }
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  describe('no administration screen and no generic read API', () => {
    const REMOVED_GRAPHQL_FIELDS = [
      'toolsPaginateTableViews',
      'toolsGetTableViews',
      'toolsFindTableView',
      'toolsFindTableViewById',
      'toolsCountTableView',
      'toolsMaxTableView',
      'toolsMinTableView',
      'toolsSumTableView',
    ];

    it.each(REMOVED_GRAPHQL_FIELDS)('the GraphQL field %s does not exist', async (field) => {
      const res = await gql(SUDO, `query { ${field} { __typename } }`);

      expect(res.body.errors?.[0]?.message).toContain(`Cannot query field "${field}"`);
      expect(res.body.data).toBeUndefined();
    });

    it.each([
      '/tools/table-views/paginate',
      '/tools/table-views/get',
      '/tools/table-view/find',
      `/tools/table-view/find/${randomUUID()}`,
      '/tools/table-view/count',
      '/tools/table-view/max',
      '/tools/table-view/min',
      '/tools/table-view/sum',
    ])('POST %s answers 404', async (route) => {
      const res = await request(app.getHttpServer())
        .post(route)
        .set('Authorization', `Bearer ${tokens.get(SUDO)}`)
        .send({});

      // The router's own message: a surviving handler throwing NotFoundException would differ.
      expect(res.status).toBe(404);
      expect(res.body.message).toBe(`Cannot POST ${route}`);
    });
  });

  describe('migration 0006 deletes the table-view CRUD permissions', () => {
    const OLD_NAMES = ['access', 'get', 'create', 'update', 'upsert', 'delete'].map(
      (action) => `tools.tableView.${action}`,
    );
    const ROLLBACK = new Error('rollback-sentinel');
    const migrationPath = fileURLToPath(
      new URL(
        '../../../src/database/migrations/0006_delete_tools_table_view_crud_permissions.sql',
        import.meta.url,
      ),
    );

    // The whole body runs in ONE transaction that always rolls back: the shared database is left
    // untouched, including the real permission rows the migration deletes.
    it('removes the six names and their role assignments, keeps share, and is idempotent', async () => {
      const { upScript } = toolsParseMigrationSql(
        readFileSync(migrationPath, 'utf8'),
        migrationPath,
      );
      const roleId = randomUUID();

      await expect(
        db.transaction(async (tx) => {
          const [{ bounded_context_id }] = (
            await tx.execute<{ bounded_context_id: string }>(
              sql`SELECT bounded_context_id FROM iam_permission WHERE name = ${SHARE_PERMISSION}`,
            )
          ).rows;

          for (const name of OLD_NAMES) {
            await tx.execute(sql`
              INSERT INTO iam_permission (id, name, bounded_context_id, created_at)
              VALUES (${randomUUID()}, ${name}, ${bounded_context_id}, NOW())
              ON CONFLICT (name) DO NOTHING
            `);
          }
          await tx.execute(sql`
            INSERT INTO iam_role (id, name, code, is_master, created_at)
            VALUES (${roleId}, ${`e2e-table-view-${roleId}`}, ${`e2e-${roleId}`}, false, NOW())
          `);
          for (const name of ['tools.tableView.get', SHARE_PERMISSION]) {
            await tx.execute(sql`
              INSERT INTO iam_permission_role (permission_id, role_id)
              SELECT id, ${roleId} FROM iam_permission WHERE name = ${name}
            `);
          }

          await tx.execute(sql.raw(upScript));

          const remaining = await tx.execute<{ name: string }>(
            sql`SELECT name FROM iam_permission WHERE name IN (${sql.join(
              OLD_NAMES.map((name) => sql`${name}`),
              sql`, `,
            )})`,
          );
          expect(remaining.rows).toEqual([]);

          const pivot = await tx.execute<{ name: string }>(sql`
            SELECT p.name FROM iam_permission_role pr
            JOIN iam_permission p ON p.id = pr.permission_id
            WHERE pr.role_id = ${roleId}
          `);
          expect(pivot.rows).toEqual([{ name: SHARE_PERMISSION }]);

          await tx.execute(sql.raw(upScript));

          const remainingAfterSecondRun = await tx.execute<{ name: string }>(
            sql`SELECT name FROM iam_permission WHERE name IN (${sql.join(
              OLD_NAMES.map((name) => sql`${name}`),
              sql`, `,
            )})`,
          );
          expect(remainingAfterSecondRun.rows).toEqual([]);

          const pivotAfterSecondRun = await tx.execute<{ name: string }>(sql`
            SELECT p.name FROM iam_permission_role pr
            JOIN iam_permission p ON p.id = pr.permission_id
            WHERE pr.role_id = ${roleId}
          `);
          expect(pivotAfterSecondRun.rows).toEqual([{ name: SHARE_PERMISSION }]);

          const share = await tx.execute<{ name: string }>(
            sql`SELECT name FROM iam_permission WHERE name = ${SHARE_PERMISSION}`,
          );
          expect(share.rows).toHaveLength(1);

          throw ROLLBACK;
        }),
      ).rejects.toBe(ROLLBACK);
    });
  });

  it('seeds the tools.tableView.share permission at boot (task 4.4)', async () => {
    const res = await db.execute<{ name: string }>(
      sql`SELECT name FROM iam_permission WHERE name = ${SHARE_PERMISSION}`,
    );

    expect(res.rows).toEqual([{ name: SHARE_PERMISSION }]);
  });

  it('a sibling tenant does not see the shared view of another sibling', async () => {
    const ids = await visibleIds(READER_S2);

    expect(ids).not.toContain(sharedInS1);
    expect(ids).toContain(sharedInP);
  });

  it('a member of the same tenant sees the shared view', async () => {
    expect(await visibleIds(READER_S1)).toContain(sharedInS1);
  });

  it('a child tenant sees the view shared in its parent, not the one of a sibling branch', async () => {
    const ids = await visibleIds(READER_C);

    expect(ids).toContain(sharedInP);
    expect(ids).not.toContain(sharedInS1);
  });

  it('the parent tenant does not see a view shared in its child', async () => {
    expect(await visibleIds(OWNER_P)).not.toContain(sharedInS1);
  });

  it('without the permission derived from the tableId the read is a 403', async () => {
    const res = await gql(NO_READ, VISIBLE, { tableId: TABLE_ID }).expect(200);

    expect(res.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(403);
    expect(res.body.data).toBeNull();
  });

  it('deleting the owner account removes its personal view and leaves its shared view ownerless', async () => {
    const personal = await createView(LEAVER, { name: 'leaver personal' });
    const shared = await createView(LEAVER, {
      name: 'leaver shared',
      isShared: true,
      tenantId: TENANT_S1,
    });

    // The reader of the same tenant sees the shared view but never the personal one.
    const before = await visibleIds(READER_S1);
    expect(before).toContain(shared);
    expect(before).not.toContain(personal);

    const del = await gql(ADMIN, `mutation ($id: ID!) { iamDeleteAccountById(id: $id) { id } }`, {
      id: LEAVER,
    }).expect(200);
    expect(del.body.errors).toBeUndefined();

    // The listener runs after the delete and outside its transaction: wait for it.
    await vi.waitFor(
      async () => {
        const rows = await db.execute<{ id: string; owner_account_id: string | null }>(
          sql`SELECT id, owner_account_id FROM tools_table_view WHERE id IN (${personal}, ${shared})`,
        );

        expect(rows.rows).toEqual([{ id: shared, owner_account_id: null }]);
      },
      { timeout: 5_000, interval: 100 },
    );

    expect(await visibleIds(READER_S1)).toContain(shared);
  });

  describe('update, delete, sudo and the default row against the real database', () => {
    const UPDATE = `mutation ($payload: ToolsUpdateOwnTableViewInput!) {
      toolsUpdateOwnTableView(payload: $payload) { id name isShared tenantId }
    }`;
    const DELETE = `mutation ($id: ID!) { toolsDeleteOwnTableView(id: $id) }`;

    const statusOf = (body: {
      errors?: Array<{ extensions?: { originalError?: { statusCode?: number } } }>;
    }) => body.errors?.[0]?.extensions?.originalError?.statusCode;

    const rowOf = async (id: string) =>
      (
        await db.execute<{ name: string; is_shared: boolean; tenant_id: string | null }>(
          sql`SELECT name, is_shared, tenant_id FROM tools_table_view WHERE id = ${id}`,
        )
      ).rows;

    it('another account cannot update the personal view of someone else', async () => {
      const id = await createView(OWNER_S1, { name: 'private' });

      const res = await gql(READER_S1, UPDATE, { payload: { id, name: 'hijacked' } }).expect(200);

      expect(statusOf(res.body)).toBe(404);
      expect(await rowOf(id)).toEqual([{ name: 'private', is_shared: false, tenant_id: null }]);
    });

    it('another account cannot delete the personal view of someone else', async () => {
      const id = await createView(OWNER_S1, { name: 'private to delete' });

      const res = await gql(READER_S1, DELETE, { id }).expect(200);

      expect(statusOf(res.body)).toBe(404);
      expect(await rowOf(id)).toHaveLength(1);
    });

    it('iam.sudo cannot update the personal view of another account', async () => {
      const id = await createView(OWNER_S1, { name: 'private for sudo' });

      const res = await gql(SUDO, UPDATE, { payload: { id, name: 'hijacked' } }).expect(200);

      expect(statusOf(res.body)).toBe(404);
      expect(await rowOf(id)).toEqual([
        { name: 'private for sudo', is_shared: false, tenant_id: null },
      ]);
    });

    it('iam.sudo cannot delete the personal view of another account', async () => {
      const id = await createView(OWNER_S1, { name: 'private for sudo delete' });

      const res = await gql(SUDO, DELETE, { id }).expect(200);

      expect(statusOf(res.body)).toBe(404);
      expect(await rowOf(id)).toHaveLength(1);
    });

    it('iam.sudo renames a shared view of another account but cannot change its sharing', async () => {
      const id = await createView(OWNER_S1, {
        name: 'shared for sudo',
        isShared: true,
        tenantId: TENANT_S1,
      });

      const renamed = await gql(SUDO, UPDATE, { payload: { id, name: 'renamed by sudo' } }).expect(
        200,
      );
      expect(renamed.body.errors).toBeUndefined();
      expect(renamed.body.data.toolsUpdateOwnTableView.name).toBe('renamed by sudo');

      const unshare = await gql(SUDO, UPDATE, { payload: { id, isShared: false } }).expect(200);
      expect(statusOf(unshare.body)).toBe(400);

      const move = await gql(SUDO, UPDATE, { payload: { id, tenantId: TENANT_P } }).expect(200);
      expect(statusOf(move.body)).toBe(400);

      expect(await rowOf(id)).toEqual([
        { name: 'renamed by sudo', is_shared: true, tenant_id: TENANT_S1 },
      ]);
    });

    it('iam.sudo deletes a shared view of another account', async () => {
      const id = await createView(OWNER_S1, {
        name: 'shared to be deleted',
        isShared: true,
        tenantId: TENANT_S1,
      });

      const res = await gql(SUDO, DELETE, { id }).expect(200);

      expect(res.body.errors).toBeUndefined();
      expect(await rowOf(id)).toHaveLength(0);
    });

    const defaultRows = async (accountId: string) =>
      (
        await db.execute<{ state: { columns: unknown } }>(
          sql`SELECT state FROM tools_table_view
              WHERE owner_account_id = ${accountId} AND table_id = ${TABLE_ID}
                AND is_default = true`,
        )
      ).rows;

    const SET_ACTIVE = `mutation ($payload: ToolsSetActiveTableViewInput!) {
      toolsSetActiveTableView(payload: $payload) { id isDefault isShared activeViewId }
    }`;

    const pointerOf = async (accountId: string) =>
      (
        await db.execute<{ active_view_id: string | null }>(
          sql`SELECT active_view_id FROM tools_table_view
              WHERE owner_account_id = ${accountId} AND table_id = ${TABLE_ID}
                AND is_default = true`,
        )
      ).rows;

    it('two sequential sets leave one default row with the last pointer', async () => {
      const first = randomUUID();
      const second = randomUUID();
      await gql(READER_S2, SET_ACTIVE, { payload: { tableId: TABLE_ID, viewId: first } }).expect(
        200,
      );
      const res = await gql(READER_S2, SET_ACTIVE, {
        payload: { tableId: TABLE_ID, viewId: second },
      }).expect(200);
      expect(res.body.errors).toBeUndefined();

      const rows = await defaultRows(READER_S2);
      expect(rows).toHaveLength(1);
      expect(rows[0].state).toEqual({});
      expect(await pointerOf(READER_S2)).toEqual([{ active_view_id: second }]);
    });

    it('two concurrent sets leave exactly one default row', async () => {
      const ids = [randomUUID(), randomUUID()];
      const results = await Promise.all(
        ids.map((viewId) =>
          gql(READER_C, SET_ACTIVE, { payload: { tableId: TABLE_ID, viewId } }).expect(200),
        ),
      );
      for (const res of results) expect(res.body.errors).toBeUndefined();

      expect(await defaultRows(READER_C)).toHaveLength(1);
      const [{ active_view_id }] = await pointerOf(READER_C);
      expect(ids).toContain(active_view_id);
    });

    describe('active view pointer', () => {
      const VISIBLE_WITH_POINTER = `query ($tableId: GraphQLString!) {
        toolsGetVisibleTableView(tableId: $tableId) { id isDefault activeViewId state }
      }`;
      const OTHER_VIEW_ID = randomUUID();

      const setActive = (accountId: string, viewId: string | null) =>
        gql(accountId, SET_ACTIVE, { payload: { tableId: TABLE_ID, viewId } }).expect(200);

      it('set-active on a fresh account creates one personal default row holding the pointer', async () => {
        const res = await setActive(READER_S1, OTHER_VIEW_ID);

        expect(res.body.errors).toBeUndefined();
        expect(res.body.data.toolsSetActiveTableView).toMatchObject({
          isDefault: true,
          isShared: false,
          activeViewId: OTHER_VIEW_ID,
        });
        expect(await defaultRows(READER_S1)).toHaveLength(1);
        expect(await pointerOf(READER_S1)).toEqual([{ active_view_id: OTHER_VIEW_ID }]);
      });

      it('a null viewId clears the pointer and keeps the row', async () => {
        await setActive(OWNER_P, OTHER_VIEW_ID);
        expect(await pointerOf(OWNER_P)).toEqual([{ active_view_id: OTHER_VIEW_ID }]);

        await setActive(OWNER_P, null);

        expect(await pointerOf(OWNER_P)).toEqual([{ active_view_id: null }]);
        expect(await defaultRows(OWNER_P)).toHaveLength(1);
      });

      it('get-visible returns the default row with its activeViewId', async () => {
        await setActive(OWNER_S1, OTHER_VIEW_ID);

        const res = await gql(OWNER_S1, VISIBLE_WITH_POINTER, { tableId: TABLE_ID }).expect(200);
        const row = (
          res.body.data.toolsGetVisibleTableView as Array<{
            isDefault: boolean;
            activeViewId: string | null;
          }>
        ).find((view) => view.isDefault);

        expect(row?.activeViewId).toBe(OTHER_VIEW_ID);
      });

      it('without the permission derived from the tableId set-active is a 403', async () => {
        const res = await setActive(NO_READ, OTHER_VIEW_ID);

        expect(statusOf(res.body)).toBe(403);
        expect(await defaultRows(NO_READ)).toHaveLength(0);
      });
    });
  });
});
