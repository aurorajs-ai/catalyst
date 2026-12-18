/**
 * E2E — referential integrity of the `iam_permission_role` pivot (change
 * `add-relationship-referential-actions`, T-297).
 *
 * Proves, through a fully-booted `AppModule`, a real database and the real GraphQL pipeline, that
 * deleting a permission through `iamDeletePermissionById` leaves no row of `iam_permission_role`
 * pointing at it. Until the change's migrations add the foreign key the pivot link survives the
 * delete, so this suite is red before them and green after.
 *
 * FIXTURE ISOLATION. The permission, the role and the administrator are owned by the suite and keyed
 * to ids generated per run; `afterAll` removes them, the pivot row included, so a red run leaves no
 * garbage behind. The administrator's bearer comes from the shared access-token fixture.
 *
 * Runs against the shared database: it is executed by the owner, not by CI.
 */

// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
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

const DELETE_PERMISSION = 'iam.permission.delete';

describe('iam/permission-role — links follow the permission delete (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const RUN_KEY = randomUUID().slice(0, 8);
  const ADMIN_ID = randomUUID();
  const PERMISSION_ID = randomUUID();
  const ROLE_ID = randomUUID();
  let adminToken: string;

  const pivotRows = async (permissionId: string) => {
    const { rows } = await db.execute<{ permission_id: string; role_id: string }>(
      sql`SELECT permission_id, role_id FROM iam_permission_role WHERE permission_id = ${permissionId}`,
    );
    return rows;
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // Ephemeral RSA keypair — this suite's own, never the dev environment's `.keys/`.
    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-permission-role-keys-'));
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

    const dPermissions = JSON.stringify({ all: [DELETE_PERMISSION] });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ADMIN_ID}, 'USER', ${`e2e-permission-role-${RUN_KEY}@test.local`}, ${`e2e-permission-role-${RUN_KEY}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
    adminToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: ADMIN_ID })).token;

    // `bounded_context_id` carries no foreign key, so a per-run id needs no real bounded context.
    await db.execute(sql`
      INSERT INTO iam_permission (id, name, bounded_context_id, created_at)
      VALUES (${PERMISSION_ID}, ${`e2e.permissionRole.${RUN_KEY}`}, ${randomUUID()}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO iam_role (id, name, is_master, created_at)
      VALUES (${ROLE_ID}, ${`e2e-permission-role-${RUN_KEY}`}, false, NOW())
    `);
    await db.execute(sql`
      INSERT INTO iam_permission_role (permission_id, role_id)
      VALUES (${PERMISSION_ID}, ${ROLE_ID})
    `);
  }, 60_000);

  afterAll(async () => {
    try {
      if (db) {
        await deleteAccessTokenFixtures(db);
        // The pivot row goes first: on a red run the permission delete did not cascade it.
        await db.execute(
          sql`DELETE FROM iam_permission_role WHERE permission_id = ${PERMISSION_ID} OR role_id = ${ROLE_ID}`,
        );
        await db.execute(sql`DELETE FROM iam_permission WHERE id = ${PERMISSION_ID}`);
        await db.execute(sql`DELETE FROM iam_role WHERE id = ${ROLE_ID}`);
        await db.execute(sql`DELETE FROM iam_account WHERE id = ${ADMIN_ID}`);
      }
    } finally {
      delete process.env.OAUTH_STRATEGY;
      delete process.env.OAUTH_PRIVATE_KEY_PATH;
      delete process.env.OAUTH_PUBLIC_KEY_PATH;
      rmSync(tmpKeysDir, { recursive: true, force: true });
      await app?.close();
    }
  }, 30_000);

  it('iamDeletePermissionById: leaves no iam_permission_role row for the deleted permission', async () => {
    expect(await pivotRows(PERMISSION_ID)).toHaveLength(1);

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Content-Type', 'application/json')
      .send({
        query: `mutation ($id: ID!) { iamDeletePermissionById(id: $id) { id } }`,
        variables: { id: PERMISSION_ID },
      })
      .expect(200);

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.iamDeletePermissionById.id).toBe(PERMISSION_ID);

    const { rows: permissions } = await db.execute<{ id: string }>(
      sql`SELECT id FROM iam_permission WHERE id = ${PERMISSION_ID}`,
    );
    expect(permissions).toHaveLength(0);
    expect(await pivotRows(PERMISSION_ID)).toHaveLength(0);
  });
});
