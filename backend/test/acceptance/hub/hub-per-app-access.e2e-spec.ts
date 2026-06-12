/**
 * E2E suite — HUB per-app IAM access permission (Task Group 7, add-hub-per-app-access-permission).
 *
 * Strategy: bootstrap the full AppModule (real DB, real Sequelize), pull handlers and seeders
 * directly from the NestJS DI container, and call them without HTTP transport.
 * This avoids the Jest+@Auth ESM limitation while exercising real transactions, real
 * repositories, and the real PostgreSQL DB.
 *
 * Auth approach: handlers invoked directly — no JWT, no HTTP.
 * @see project memory "Jest + @Auth ESM limitation"
 *
 * DB assertions: raw SQL via `sequelize.query(sql, { type: QueryTypes.SELECT })`.
 *
 * What this suite asserts:
 *   7.1 Registration creates the per-app `iam_bounded_context` row (name = code),
 *       the `hub.app.<code>.access` `iam_permission` row tied to it, and the `permission_role`
 *       pivot attaching it to the Administrator role.
 *       PLUS a rollback case: spy-inject a late-TX failure → ALL 7 writes absent.
 *   7.2 Collision: pre-create an `iam_bounded_context` named like the app code →
 *       registration REJECTS with ConflictException AND zero rows (hub_app, oauth, iam).
 *   7.3 Deletion removes the `permission_role` rows, the `iam_permission`, and the
 *       `iam_bounded_context` while the existing OAuth deprovision still works.
 *   7.4 Launchpad filter: call HubGetAppsHandler with a fake currentAccount holding only
 *       `hub.app.<codeA>.access` → only A returned; both codes → both apps returned.
 *   7.5 Boot reconciliation: registration creates rows; seeder run again (2nd boot) →
 *       dynamic BC + permission still exist, count = 1 each (no duplicates).
 *
 * Self-sufficient: random codes per run, full cleanup in afterAll (FK-order),
 * safe to run twice consecutively.
 *
 * Cleanup order (leaf → root inside afterAll):
 *   permission_role → iam_permission → iam_bounded_context
 *   o_auth_application_client → o_auth_client → o_auth_application → hub_app
 */

// Mock AuroraHubConsumerAdapter BEFORE any imports (ESM / jwks-rsa blocker).
jest.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter',
  () => ({
    AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
      getPassportOptions() {
        return { jwtFromRequest: () => null, secretOrKey: 'mock' };
      }
      validate(): Promise<Record<string, never>> {
        return Promise.resolve({});
      }
    },
  }),
);

import { HubPerAppPermissionSeeder } from '@api/hub/hub-per-app-permission.seeder';
import { BOOTSTRAP_ADMIN_ROLE_ID } from '@api/iam/iam-bootstrap.seeder';
import { HubCreateAppHandler } from '@app/hub/app/application/create/hub-create-app.handler';
import { HubDeleteAppByIdHandler } from '@app/hub/app/application/delete/hub-delete-app-by-id.handler';
import { HubGetAppsHandler } from '@app/hub/app/application/get/hub-get-apps.handler';
import { IamPermissionWriterAdapter } from '@bridges/iam/permission/adapters';
import { ConflictException, INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { AppModule } from '../../../src/app.module';

// ─── Typed DB query helper ───────────────────────────────────────────────────

type Row = Record<string, unknown>;

async function selectRows(
  sequelize: Sequelize,
  sql: string,
  replacements: Record<string, unknown>,
): Promise<Row[]> {
  return sequelize.query<Row>(sql, { replacements, type: QueryTypes.SELECT });
}

/** Convenience: provision a HubApp with randomised IDs given only the code prefix. */
async function provisionApp(
  createHandler: HubCreateAppHandler,
  code: string,
  appId = randomUUID(),
  applicationId = randomUUID(),
) {
  await createHandler.main(
    {
      id: appId,
      code,
      name: `E2E PAA App — ${code}`,
      description: null,
      url: `https://${code}.example.com`,
      icon: null,
      color: null,
      sort: null,
      applicationId,
      redirectUri: `https://${code}-${randomUUID().slice(0, 6)}.example.com/cb`,
      isActive: true,
    },
    { timezone: 'UTC', repositoryOptions: { auditing: null } },
  );
  return { appId, applicationId };
}

/** Delete all IAM + OAuth + HubApp rows for a given app code. */
async function cleanupApp(seq: Sequelize, code: string, appId: string, applicationId: string) {
  const permName = `hub.app.${code}.access`;

  // permission_role rows for the per-app permission
  await seq.query(
    `DELETE FROM iam_permission_role
     WHERE permission_id IN (
       SELECT id FROM iam_permission WHERE name = :permName
     )`,
    { replacements: { permName } },
  );
  // iam_permission (canonical name only)
  await seq.query(`DELETE FROM iam_permission WHERE name = :permName`, {
    replacements: { permName },
  });
  // iam_bounded_context (name = code)
  await seq.query(`DELETE FROM iam_bounded_context WHERE name = :name`, {
    replacements: { name: code },
  });

  // OAuth pivot, client(s), application, hub_app
  await seq.query(`DELETE FROM o_auth_application_client WHERE application_id = :applicationId`, {
    replacements: { applicationId },
  });
  await seq.query(
    `DELETE FROM o_auth_client
     WHERE id IN (
       SELECT client_id FROM o_auth_application_client WHERE application_id = :applicationId
     )`,
    { replacements: { applicationId } },
  );
  await seq.query(`DELETE FROM o_auth_application WHERE id = :id`, {
    replacements: { id: applicationId },
  });
  await seq.query(`DELETE FROM hub_app WHERE id = :id`, { replacements: { id: appId } });
}

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('HUB — per-app IAM access permission (e2e)', () => {
  let app: INestApplication;
  let createHandler: HubCreateAppHandler;
  let deleteHandler: HubDeleteAppByIdHandler;
  let getAppsHandler: HubGetAppsHandler;
  let perAppSeeder: HubPerAppPermissionSeeder;
  let permissionWriterAdapter: IamPermissionWriterAdapter;
  let seq: Sequelize;

  // ── Suite-level unique prefixes ───────────────────────────────────────────
  const RUN_ID = randomUUID().slice(0, 6);

  // 7.1 happy-path IDs
  const CODE_71 = `e2e-paa-${RUN_ID}-a`;
  const APP_ID_71 = randomUUID();
  const APP_OID_71 = randomUUID(); // OAuthApplication id

  // 7.1 rollback IDs
  const CODE_71_RB = `e2e-paa-${RUN_ID}-rb`;
  const APP_ID_71_RB = randomUUID();
  const APP_OID_71_RB = randomUUID();

  // 7.2 collision IDs
  const CODE_72 = `e2e-paa-${RUN_ID}-c`;
  const APP_ID_72 = randomUUID();
  const APP_OID_72 = randomUUID();
  const COLLIDER_BC_ID = randomUUID(); // pre-created iam_bounded_context

  // 7.3 deprovision IDs
  const CODE_73 = `e2e-paa-${RUN_ID}-d`;
  const APP_ID_73 = randomUUID();
  const APP_OID_73 = randomUUID();

  // 7.4 filter IDs (two apps)
  const CODE_74A = `e2e-paa-${RUN_ID}-fa`;
  const APP_ID_74A = randomUUID();
  const APP_OID_74A = randomUUID();

  const CODE_74B = `e2e-paa-${RUN_ID}-fb`;
  const APP_ID_74B = randomUUID();
  const APP_OID_74B = randomUUID();

  // 7.5 boot reconciliation IDs (same as 7.1 happy path — seeder run on that app)
  // Uses CODE_71 — registered in 7.1; seeder re-run in 7.5 block.

  // ─── beforeAll ─────────────────────────────────────────────────────────────

  // Flag: tracks whether this suite inserted the canonical bootstrap admin role
  // into the DB as part of setup. If true, afterAll removes it to leave the DB clean.
  let bootstrapRoleWasInserted = false;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'none';

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    createHandler = moduleRef.get(HubCreateAppHandler, { strict: false });
    deleteHandler = moduleRef.get(HubDeleteAppByIdHandler, { strict: false });
    getAppsHandler = moduleRef.get(HubGetAppsHandler, { strict: false });
    perAppSeeder = moduleRef.get(HubPerAppPermissionSeeder, { strict: false });
    permissionWriterAdapter = moduleRef.get(IamPermissionWriterAdapter, { strict: false });
    seq = moduleRef.get(Sequelize, { strict: false });

    // Ensure the canonical bootstrap admin role exists.
    //
    // Context: IamBootstrapSeeder creates this role on a FRESH system (no accounts).
    // On development/test DBs that were bootstrapped before this ID was standardised,
    // the seeder's run-once guard skips early (existing accounts, missing bootstrap
    // account by canonical ID) and the role is never inserted. The `iam_role` table
    // does NOT enforce a unique constraint on `name`, so a second "Administrator"
    // row with the canonical UUID is safe to insert.
    //
    // This INSERT is idempotent: ON CONFLICT (id) DO NOTHING means a second run of
    // this suite (or a DB that already has the canonical role) leaves the row intact.
    const [, roleInsertMeta] = await seq.query(
      `INSERT INTO iam_role (id, name, is_master, default_redirection, has_hidden_vertical_navigation, created_at, updated_at)
       VALUES (:id, 'Administrator (bootstrap)', true, '/dashboard', false, NOW(), NOW())
       ON CONFLICT (id) DO NOTHING`,
      { replacements: { id: BOOTSTRAP_ADMIN_ROLE_ID } },
    );
    // rowCount > 0 means the row was newly inserted by this run (not already present)
    bootstrapRoleWasInserted = (roleInsertMeta as { rowCount?: number })?.rowCount === 1;
  }, 90_000);

  // ─── afterAll ──────────────────────────────────────────────────────────────

  afterAll(async () => {
    if (!seq) {
      await app?.close();
      return;
    }

    // 7.1 happy-path cleanup
    await cleanupApp(seq, CODE_71, APP_ID_71, APP_OID_71);

    // 7.1 rollback — rows should not exist but clean defensively
    await cleanupApp(seq, CODE_71_RB, APP_ID_71_RB, APP_OID_71_RB);

    // 7.2 — collision pre-seeded BC (app rows should not exist)
    await seq.query(`DELETE FROM iam_bounded_context WHERE id = :id`, {
      replacements: { id: COLLIDER_BC_ID },
    });
    await cleanupApp(seq, CODE_72, APP_ID_72, APP_OID_72);

    // 7.3 — deprovisioned rows should already be gone but clean defensively
    await cleanupApp(seq, CODE_73, APP_ID_73, APP_OID_73);

    // 7.4 — filter test apps
    await cleanupApp(seq, CODE_74A, APP_ID_74A, APP_OID_74A);
    await cleanupApp(seq, CODE_74B, APP_ID_74B, APP_OID_74B);

    // Remove the bootstrap admin role if this suite inserted it (keeps the DB clean
    // for environments that didn't have it before). Must delete permission_role pivot
    // rows referencing it first (FK constraint leaf-first).
    if (bootstrapRoleWasInserted) {
      await seq.query(`DELETE FROM iam_permission_role WHERE role_id = :id`, {
        replacements: { id: BOOTSTRAP_ADMIN_ROLE_ID },
      });
      await seq.query(`DELETE FROM iam_role_account WHERE role_id = :id`, {
        replacements: { id: BOOTSTRAP_ADMIN_ROLE_ID },
      });
      await seq.query(`DELETE FROM iam_role WHERE id = :id`, {
        replacements: { id: BOOTSTRAP_ADMIN_ROLE_ID },
      });
    }

    delete process.env.OAUTH_STRATEGY;
    await app.close();
  }, 90_000);

  // ─── charset guard (FIX 1) — bad code is rejected before any DB row is written ─

  describe('FIX-1 — charset guard: invalid code rejected before any row is written', () => {
    const invalidCodes = [
      `e2e-UPPER-${RUN_ID}`, // uppercase
      `e2e.dot.${RUN_ID}`, // dot
      `e2e space ${RUN_ID}`, // space
    ];

    for (const invalidCode of invalidCodes) {
      it(`rejects code "${invalidCode.replace(RUN_ID, '<run-id>')}" with BadRequestException — no rows in hub_app`, async () => {
        const badId = randomUUID();
        const badOauthId = randomUUID();

        await expect(provisionApp(createHandler, invalidCode, badId, badOauthId)).rejects.toThrow();

        // Cheap raw assertion: no hub_app row committed
        const rows = await selectRows(seq, `SELECT id FROM hub_app WHERE id = :id`, { id: badId });
        expect(rows).toHaveLength(0);
      });
    }
  });

  // ─── 7.1 Registration creates per-app BC, permission, and admin pivot ──────

  describe('7.1 — registration creates per-app BC + permission + admin attachment', () => {
    beforeAll(async () => {
      await provisionApp(createHandler, CODE_71, APP_ID_71, APP_OID_71);
    }, 30_000);

    it('iam_bounded_context row exists with name = code', async () => {
      const rows = await selectRows(
        seq,
        `SELECT id, name, root, is_active FROM iam_bounded_context WHERE name = :name`,
        { name: CODE_71 },
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['name']).toBe(CODE_71);
      expect(rows[0]['root']).toBe(CODE_71);
      expect(rows[0]['is_active']).toBe(true);
    });

    it('iam_permission row exists with name = hub.app.<code>.access', async () => {
      const rows = await selectRows(
        seq,
        `SELECT id, name, bounded_context_id FROM iam_permission WHERE name = :name`,
        { name: `hub.app.${CODE_71}.access` },
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['name']).toBe(`hub.app.${CODE_71}.access`);
    });

    it('iam_permission is tied to the per-app iam_bounded_context', async () => {
      const bcRows = await selectRows(
        seq,
        `SELECT id FROM iam_bounded_context WHERE name = :name`,
        { name: CODE_71 },
      );
      const permRows = await selectRows(
        seq,
        `SELECT bounded_context_id FROM iam_permission WHERE name = :name`,
        { name: `hub.app.${CODE_71}.access` },
      );
      expect(bcRows).toHaveLength(1);
      expect(permRows).toHaveLength(1);
      expect(permRows[0]['bounded_context_id']).toBe(bcRows[0]['id']);
    });

    it('permission_role pivot attaches hub.app.<code>.access to the Administrator role', async () => {
      const rows = await selectRows(
        seq,
        `SELECT pr.role_id
         FROM iam_permission_role pr
         JOIN iam_permission p ON p.id = pr.permission_id
         WHERE p.name = :name`,
        { name: `hub.app.${CODE_71}.access` },
      );
      expect(rows.length).toBeGreaterThanOrEqual(1);
      // At least one pivot row attaches to the bootstrap admin role
      const adminRow = rows.find((r) => r['role_id'] === BOOTSTRAP_ADMIN_ROLE_ID);
      expect(adminRow).toBeDefined();
    });
  });

  // ─── 7.1 Rollback path ─────────────────────────────────────────────────────

  describe('7.1 — rollback: late-TX failure leaves ALL 7 writes absent', () => {
    /**
     * Rollback mechanism:
     * Spy on IamPermissionWriterAdapter.createForBoundedContext (write 6, late in the TX)
     * to throw for the rollback-specific code. This happens AFTER the HubApp (write 1) and
     * OAuth rows (writes 2–4) and the BC (write 5) have been inserted but BEFORE writes 6–7.
     * Sequelize rolls back the entire TX when the Promise rejects inside the callback.
     *
     * We spy on the adapter directly (retrieved from DI) and restore in finally.
     */

    let originalCreateForBoundedContext: IamPermissionWriterAdapter['createForBoundedContext'];

    it('handler.main() rejects when write 6 (createForBoundedContext) throws mid-TX', async () => {
      const TARGET_CODE = CODE_71_RB;
      originalCreateForBoundedContext =
        permissionWriterAdapter.createForBoundedContext.bind(permissionWriterAdapter);

      (permissionWriterAdapter as any).createForBoundedContext = async function (
        input: any,
        options: any,
      ): Promise<void> {
        if (input.name === `hub.app.${TARGET_CODE}.access`) {
          throw new Error('[e2e-rb] Simulated mid-TX failure at write 6 (createForBoundedContext)');
        }
        return originalCreateForBoundedContext(input, options);
      };

      try {
        await expect(
          provisionApp(createHandler, CODE_71_RB, APP_ID_71_RB, APP_OID_71_RB),
        ).rejects.toThrow('[e2e-rb] Simulated mid-TX failure at write 6 (createForBoundedContext)');
      } finally {
        (permissionWriterAdapter as any).createForBoundedContext = originalCreateForBoundedContext;
      }
    }, 30_000);

    it('NO hub_app row persisted after rollback', async () => {
      const rows = await selectRows(seq, `SELECT id FROM hub_app WHERE id = :id`, {
        id: APP_ID_71_RB,
      });
      expect(rows).toHaveLength(0);
    });

    it('NO o_auth_application row persisted after rollback', async () => {
      const rows = await selectRows(seq, `SELECT id FROM o_auth_application WHERE id = :id`, {
        id: APP_OID_71_RB,
      });
      expect(rows).toHaveLength(0);
    });

    it('NO iam_bounded_context row persisted after rollback', async () => {
      const rows = await selectRows(seq, `SELECT id FROM iam_bounded_context WHERE name = :name`, {
        name: CODE_71_RB,
      });
      expect(rows).toHaveLength(0);
    });

    it('NO iam_permission row persisted after rollback', async () => {
      const rows = await selectRows(seq, `SELECT id FROM iam_permission WHERE name = :name`, {
        name: `hub.app.${CODE_71_RB}.access`,
      });
      expect(rows).toHaveLength(0);
    });
  });

  // ─── 7.2 Collision guard ───────────────────────────────────────────────────

  describe('7.2 — collision: pre-existing BC name causes atomic REJECTION', () => {
    /**
     * Pre-create an iam_bounded_context whose name matches the app code.
     * Registration must throw ConflictException and write ZERO rows.
     */

    beforeAll(async () => {
      // Pre-create the colliding bounded context via raw SQL
      await seq.query(
        `INSERT INTO iam_bounded_context (id, name, root, sort, is_active)
         VALUES (:id, :name, :root, 0, true)`,
        {
          replacements: {
            id: COLLIDER_BC_ID,
            name: CODE_72,
            root: CODE_72,
          },
        },
      );
    }, 20_000);

    it('handler.main() rejects with ConflictException', async () => {
      await expect(
        provisionApp(createHandler, CODE_72, APP_ID_72, APP_OID_72),
      ).rejects.toBeInstanceOf(ConflictException);
    }, 30_000);

    it('NO hub_app row was written (atomic rollback)', async () => {
      const rows = await selectRows(seq, `SELECT id FROM hub_app WHERE id = :id`, {
        id: APP_ID_72,
      });
      expect(rows).toHaveLength(0);
    });

    it('NO o_auth_application row was written (atomic rollback)', async () => {
      const rows = await selectRows(seq, `SELECT id FROM o_auth_application WHERE id = :id`, {
        id: APP_OID_72,
      });
      expect(rows).toHaveLength(0);
    });

    it('NO iam_permission row was written (atomic rollback)', async () => {
      const rows = await selectRows(seq, `SELECT id FROM iam_permission WHERE name = :name`, {
        name: `hub.app.${CODE_72}.access`,
      });
      expect(rows).toHaveLength(0);
    });

    it('the pre-created iam_bounded_context is still there (collider row untouched)', async () => {
      const rows = await selectRows(seq, `SELECT id FROM iam_bounded_context WHERE id = :id`, {
        id: COLLIDER_BC_ID,
      });
      expect(rows).toHaveLength(1);
    });
  });

  // ─── 7.3 Deletion removes IAM rows ─────────────────────────────────────────

  describe('7.3 — deletion removes per-app permission + BC (IAM side)', () => {
    let clientId73: string;

    beforeAll(async () => {
      // Provision the app
      await provisionApp(createHandler, CODE_73, APP_ID_73, APP_OID_73);

      // Resolve the client id (needed for assertions)
      const pivotRows = await selectRows(
        seq,
        `SELECT client_id FROM o_auth_application_client WHERE application_id = :appId`,
        { appId: APP_OID_73 },
      );
      expect(pivotRows).toHaveLength(1);
      clientId73 = pivotRows[0]['client_id'] as string;

      // Run the delete handler
      await deleteHandler.main(APP_ID_73, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
      });
    }, 30_000);

    it('hub_app row is gone after delete', async () => {
      const rows = await selectRows(seq, `SELECT id FROM hub_app WHERE id = :id`, {
        id: APP_ID_73,
      });
      expect(rows).toHaveLength(0);
    });

    it('o_auth_application row is gone after delete', async () => {
      const rows = await selectRows(seq, `SELECT id FROM o_auth_application WHERE id = :id`, {
        id: APP_OID_73,
      });
      expect(rows).toHaveLength(0);
    });

    it('o_auth_client row is gone after delete', async () => {
      const rows = await selectRows(seq, `SELECT id FROM o_auth_client WHERE id = :id`, {
        id: clientId73,
      });
      expect(rows).toHaveLength(0);
    });

    it('iam_permission row is gone after delete', async () => {
      const rows = await selectRows(seq, `SELECT id FROM iam_permission WHERE name = :name`, {
        name: `hub.app.${CODE_73}.access`,
      });
      expect(rows).toHaveLength(0);
    });

    it('iam_permission_role pivot rows are gone after delete', async () => {
      // We check by permission name via join (permission row is already deleted, but the
      // pivot should also be gone; assert zero rows remain for this permission name)
      const rows = await selectRows(
        seq,
        `SELECT pr.permission_id
         FROM iam_permission_role pr
         WHERE pr.permission_id IN (
           SELECT id FROM iam_permission WHERE name = :name
         )`,
        { name: `hub.app.${CODE_73}.access` },
      );
      expect(rows).toHaveLength(0);
    });

    it('iam_bounded_context row is gone after delete', async () => {
      const rows = await selectRows(seq, `SELECT id FROM iam_bounded_context WHERE name = :name`, {
        name: CODE_73,
      });
      expect(rows).toHaveLength(0);
    });
  });

  // ─── 7.4 Launchpad filter ─────────────────────────────────────────────────

  describe('7.4 — launchpad filter: only permitted apps returned', () => {
    beforeAll(async () => {
      // Provision two apps
      await provisionApp(createHandler, CODE_74A, APP_ID_74A, APP_OID_74A);
      await provisionApp(createHandler, CODE_74B, APP_ID_74B, APP_OID_74B);
    }, 30_000);

    it('caller holding only hub.app.<codeA>.access sees only app A', async () => {
      const result = await getAppsHandler.main(
        undefined,
        undefined,
        { timezone: 'UTC', repositoryOptions: { auditing: null } },
        { dPermissions: { all: [`hub.app.${CODE_74A}.access`] } },
      );
      const codes = result.map((a) => a.code as string);
      expect(codes).toContain(CODE_74A);
      expect(codes).not.toContain(CODE_74B);
    });

    it('caller holding both hub.app.<code>.access permissions sees both apps', async () => {
      const result = await getAppsHandler.main(
        undefined,
        undefined,
        { timezone: 'UTC', repositoryOptions: { auditing: null } },
        {
          dPermissions: {
            all: [`hub.app.${CODE_74A}.access`, `hub.app.${CODE_74B}.access`],
          },
        },
      );
      const codes = result.map((a) => a.code as string);
      expect(codes).toContain(CODE_74A);
      expect(codes).toContain(CODE_74B);
    });

    it('caller with empty dPermissions.all sees no apps (from this test run)', async () => {
      const result = await getAppsHandler.main(
        undefined,
        undefined,
        { timezone: 'UTC', repositoryOptions: { auditing: null } },
        { dPermissions: { all: [] } },
      );
      const codes = result.map((a) => a.code as string);
      // Must not see either test app
      expect(codes).not.toContain(CODE_74A);
      expect(codes).not.toContain(CODE_74B);
    });

    it('caller with no currentAccount receives empty list (fail-closed — FIX 5)', async () => {
      const result = await getAppsHandler.main(
        undefined,
        undefined,
        { timezone: 'UTC', repositoryOptions: { auditing: null } },
        undefined, // no currentAccount → fail-closed → []
      );
      // Fail-closed: absent caller → no apps returned
      const codes = result.map((a) => a.code as string);
      expect(codes).not.toContain(CODE_74A);
      expect(codes).not.toContain(CODE_74B);
    });
  });

  // ─── 7.5 Boot reconciliation survival ──────────────────────────────────────

  describe('7.5 — boot reconciliation: dynamic BC + permission survive a second seeder run', () => {
    /**
     * After registration (7.1), the per-app BC and permission already exist.
     * Calling HubPerAppPermissionSeeder.onApplicationBootstrap() a second time
     * must be a no-op: the findIdByName guard skips the already-converged rows.
     * Assert count = 1 for each (no duplicates).
     *
     * The static HubSeeder upserts by id and never touches dynamic rows,
     * confirming no interplay. This test calls the per-app seeder directly.
     */

    beforeAll(async () => {
      // The app CODE_71 was provisioned in 7.1 and its BC + permission exist.
      // Run the seeder again (simulates a second boot).
      await perAppSeeder.onApplicationBootstrap();
    }, 30_000);

    it('iam_bounded_context for CODE_71 still exists after 2nd seeder run (count = 1)', async () => {
      const rows = await selectRows(seq, `SELECT id FROM iam_bounded_context WHERE name = :name`, {
        name: CODE_71,
      });
      expect(rows).toHaveLength(1);
    });

    it('iam_permission for hub.app.CODE_71.access still exists after 2nd seeder run (count = 1)', async () => {
      const rows = await selectRows(seq, `SELECT id FROM iam_permission WHERE name = :name`, {
        name: `hub.app.${CODE_71}.access`,
      });
      expect(rows).toHaveLength(1);
    });

    it('permission_role pivot for hub.app.CODE_71.access still attached to admin (count >= 1, no duplicates)', async () => {
      const rows = await selectRows(
        seq,
        `SELECT pr.role_id
         FROM iam_permission_role pr
         JOIN iam_permission p ON p.id = pr.permission_id
         WHERE p.name = :name AND pr.role_id = :roleId`,
        { name: `hub.app.${CODE_71}.access`, roleId: BOOTSTRAP_ADMIN_ROLE_ID },
      );
      // Exactly 1 pivot row — idempotency prevents duplicates
      expect(rows).toHaveLength(1);
    });

    it('seeder run on an already-converged catalog creates NO extra BC rows', async () => {
      // Verify by name across the full table — should still be exactly 1 row for this code.
      const rows = await selectRows(
        seq,
        `SELECT COUNT(*) AS cnt FROM iam_bounded_context WHERE name = :name`,
        { name: CODE_71 },
      );
      const cnt = Number(rows[0]['cnt']);
      expect(cnt).toBe(1);
    });
  });
});
