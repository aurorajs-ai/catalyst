/**
 * E2E — HUB composite-key pivot update path (FIX 1: blocker).
 *
 * The pivot table `hub_app_account` has NO `id` column — its PK is (appId, accountId).
 * Before the fix, HubUpdateAppAccountByIdService called repository.updateById(payload)
 * without passing `findArguments: { appId, accountId }`, so Sequelize used `where { id: undefined }`.
 * Depending on the driver, this either silently updates NO rows or — worse — updates ALL rows
 * (lodash `_.omitBy` drops undefined keys, making the WHERE clause empty).
 *
 * This suite verifies the CORRECT post-fix behavior:
 *   FIX-1a: toggle creates a row, then re-toggle flips THE SAME row (no duplicate, no miss).
 *   FIX-1b: REMOVED — commit a9cf62cc deleted HubReorderAppsAppHandler and the sort column
 *           (x/y grid model). Coverage for the x/y layout lives with HubSaveMyLaunchpadLayoutHandler.
 *   FIX-1c: two accounts' rows are isolated (one account's update does NOT touch the other).
 *
 * Pattern: bootstrap full AppModule, DI-resolve the handlers, call handler.main() directly
 * (avoids the Jest+@Auth ESM limitation — @Auth lives on resolver/controller, not handler).
 * Real DB at localhost:5432. Cleanup in afterAll.
 *
 * Account strategy: account 1 is the existing bootstrap-seeded iam_account; account 2 is
 * provisioned by CLONING account 1's row (INSERT..SELECT overriding only the unique columns:
 * id, code, email, username) and removed in afterAll. Cloning copies every NOT NULL column
 * from a real row, so the fixture never drifts from the schema — and the suite no longer
 * requires a dev DB that happens to contain 2+ accounts (the isolated e2e container seeds
 * exactly one).
 */

// Block ESM cascade before any imports
vi.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter.js',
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

// NOTE: handlers are imported from the module BARREL (@app/hub/app), NOT deep paths.
// The handlers themselves import their services from the barrel, so a deep-path-first
// entry makes the barrel build its provider arrays while the handler module is still
// mid-evaluation (CJS cycle) → undefined provider → Nest "circular dependency inside
// HubModule" crash at TestingModule.compile(). Barrel-first mirrors production boot order.
import {
  HubCreateAppHandler,
  HubDeleteAppByIdHandler,
  HubToggleFavoriteAppHandler,
} from '@app/hub/app/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql, type SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../../../src/app.module.js';

// ---------------------------------------------------------------------------
// IDs — unique per run to avoid collisions with seed data
// ---------------------------------------------------------------------------

const CK_APP_ID_A = randomUUID();
const CK_APP_ID_B = randomUUID();
const CK_APPLICATION_ID_A = randomUUID();
const CK_APPLICATION_ID_B = randomUUID();
const CK_CODE_A = `e2e-ck-a-${randomUUID().slice(0, 8)}`;
const CK_CODE_B = `e2e-ck-b-${randomUUID().slice(0, 8)}`;
const CK_REDIRECT_URI_A = `https://ck-a-${randomUUID().slice(0, 8)}.example.com/cb`;
const CK_REDIRECT_URI_B = `https://ck-b-${randomUUID().slice(0, 8)}.example.com/cb`;

// Second test account — cloned from the seeded account in beforeAll, removed in afterAll.
const CK_ACCOUNT_ID_2 = randomUUID();
const CK_ACCOUNT_SUFFIX = randomUUID().slice(0, 8);

// App IDs used by tests (set from the provisioned IDs above).
const APP_ID_A = CK_APP_ID_A;
const APP_ID_B = CK_APP_ID_B;

type Row = Record<string, unknown>;

async function selectRows(db: NodePgDatabase, query: SQL): Promise<Row[]> {
  const { rows } = await db.execute<Row>(query);
  return rows;
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe('HUB — composite-key pivot update (FIX 1) (e2e)', () => {
  let app: INestApplication;
  let createHandler: HubCreateAppHandler;
  let deleteHandler: HubDeleteAppByIdHandler;
  let toggleHandler: HubToggleFavoriteAppHandler;
  let db: NodePgDatabase;

  let accountId1: string;
  let accountId2: string;

  const meta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'none';
    process.env.APP_URL = 'https://e2e.example.com';

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    createHandler = moduleRef.get(HubCreateAppHandler, { strict: false });
    deleteHandler = moduleRef.get(HubDeleteAppByIdHandler, { strict: false });
    toggleHandler = moduleRef.get(HubToggleFavoriteAppHandler, { strict: false });

    // Account 1: the bootstrap-seeded account (the isolated e2e container seeds exactly one).
    const accounts = await selectRows(
      db,
      sql`SELECT id FROM iam_account WHERE is_active = true ORDER BY row_id LIMIT 1`,
    );
    if (accounts.length < 1) {
      throw new Error(
        `Expected at least 1 active iam_account row in test DB. ` +
          `Run the application once to trigger the bootstrap seeder.`,
      );
    }
    accountId1 = accounts[0]['id'] as string;

    // Account 2: clone account 1's row, overriding only the unique columns
    // (id, code, email, username). iam_account has no outgoing FKs, so the
    // clone is self-contained and never drifts from the schema's NOT NULLs.
    await db.execute(sql`
      INSERT INTO iam_account (id, type, code, email, username, is_active, client_id, tags,
                               scopes, d_application_codes, d_permissions, d_tenants, meta,
                               created_at, updated_at)
      SELECT ${CK_ACCOUNT_ID_2}, type, ${`e2e-ck-acc-${CK_ACCOUNT_SUFFIX}`},
             ${`e2e-ck-${CK_ACCOUNT_SUFFIX}@example.com`}, ${`e2e-ck-user-${CK_ACCOUNT_SUFFIX}`},
             true, client_id, tags, scopes, d_application_codes, d_permissions, d_tenants, meta,
             now(), now()
      FROM iam_account WHERE id = ${accountId1}
    `);
    accountId2 = CK_ACCOUNT_ID_2;

    // Provision two fresh hub_app rows so this suite is self-contained.
    // hub_app.application_id is NOT NULL + FK to o_auth_application — raw INSERT is brittle.
    // HubCreateAppHandler handles the full OAuth provisioning atomically.
    await createHandler.main(
      {
        id: CK_APP_ID_A,
        code: CK_CODE_A,
        name: 'E2E Composite-key App A',
        description: 'Provisioned by composite-key e2e test',
        url: 'https://ck-a.example.com',
        icon: null,
        color: null,
        sort: null,
        applicationId: CK_APPLICATION_ID_A,
        redirectUri: CK_REDIRECT_URI_A,
        isActive: true,
      },
      meta,
    );
    await createHandler.main(
      {
        id: CK_APP_ID_B,
        code: CK_CODE_B,
        name: 'E2E Composite-key App B',
        description: 'Provisioned by composite-key e2e test',
        url: 'https://ck-b.example.com',
        icon: null,
        color: null,
        sort: null,
        applicationId: CK_APPLICATION_ID_B,
        redirectUri: CK_REDIRECT_URI_B,
        isActive: true,
      },
      meta,
    );
  });

  afterAll(async () => {
    if (db) {
      // Remove pivot rows created during the suite (defensive — tests clean per-case but
      // if a test fails early the pivot rows may remain).
      await db.execute(sql`DELETE FROM hub_app_account WHERE app_id IN ${[APP_ID_A, APP_ID_B]}`);

      // Deprovision the two hub_app rows we provisioned in beforeAll.
      // HubDeleteAppByIdHandler atomically removes hub_app + OAuthApplication + OAuthClient + pivot.
      try {
        await deleteHandler.main(CK_APP_ID_A, undefined, meta);
      } catch {
        /* already deleted or never created — ignore */
      }
      try {
        await deleteHandler.main(CK_APP_ID_B, undefined, meta);
      } catch {
        /* already deleted or never created — ignore */
      }

      // Remove the cloned test account (its pivot rows were deleted above).
      await db.execute(sql`DELETE FROM iam_account WHERE id = ${CK_ACCOUNT_ID_2}`);
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.APP_URL;
    await app?.close();
  });

  // ── FIX-1a: toggle creates a row, re-toggle flips THE SAME row ──────────

  describe('FIX-1a — toggle creates row then flips it in-place (no duplicate)', () => {
    it('first toggle creates a preference row with isFavorite: true', async () => {
      const currentAccount = { id: accountId1 } as any;
      await toggleHandler.main({ appId: APP_ID_A }, currentAccount, meta);

      const rows = await selectRows(
        db,
        sql`SELECT app_id, account_id, is_favorite FROM hub_app_account
         WHERE app_id = ${APP_ID_A} AND account_id = ${accountId1}`,
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['is_favorite']).toBe(true);
    });

    it('second toggle flips isFavorite to false WITHOUT creating a duplicate row', async () => {
      const currentAccount = { id: accountId1 } as any;
      await toggleHandler.main({ appId: APP_ID_A }, currentAccount, meta);

      const rows = await selectRows(
        db,
        sql`SELECT app_id, account_id, is_favorite FROM hub_app_account
         WHERE app_id = ${APP_ID_A} AND account_id = ${accountId1}`,
      );
      // Exactly ONE row — not two; the row was updated not re-inserted
      expect(rows).toHaveLength(1);
      expect(rows[0]['is_favorite']).toBe(false);
    });

    it('third toggle flips isFavorite back to true — same row, no extra rows', async () => {
      const currentAccount = { id: accountId1 } as any;
      await toggleHandler.main({ appId: APP_ID_A }, currentAccount, meta);

      const rows = await selectRows(
        db,
        sql`SELECT app_id, account_id, is_favorite FROM hub_app_account
         WHERE app_id = ${APP_ID_A} AND account_id = ${accountId1}`,
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['is_favorite']).toBe(true);
    });
  });

  // FIX-1b (sort-based reorder) removed: commit a9cf62cc deleted HubReorderAppsAppHandler and
  // the sort column (x/y grid model). Coverage for the x/y layout lives with
  // HubSaveMyLaunchpadLayoutHandler.

  // ── FIX-1c: two accounts are isolated ───────────────────────────────────

  describe('FIX-1c — two accounts share the same app; their pivot rows are isolated', () => {
    it("toggling for account 2 does NOT change account 1's row", async () => {
      // Ensure account 1 has a known state for APP_ID_B: isFavorite=true.
      // (Seed our own row — the sort-based FIX-1b block that used to seed it was removed
      // along with the sort column; x/y are left null, irrelevant to this isolation check.)
      await db.execute(
        sql`DELETE FROM hub_app_account WHERE app_id = ${APP_ID_B} AND account_id = ${accountId1}`,
      );
      await db.execute(sql`
        INSERT INTO hub_app_account (app_id, account_id, is_favorite)
        VALUES (${APP_ID_B}, ${accountId1}, true)
      `);

      // Toggle APP_ID_B for account 2 (creates or flips)
      await toggleHandler.main({ appId: APP_ID_B }, { id: accountId2 } as any, meta);

      // Account 1's row must be untouched
      const rowAccount1 = await selectRows(
        db,
        sql`SELECT is_favorite FROM hub_app_account
         WHERE app_id = ${APP_ID_B} AND account_id = ${accountId1}`,
      );
      expect(rowAccount1).toHaveLength(1);
      expect(rowAccount1[0]['is_favorite']).toBe(true);

      // Account 2 got its own row (not touching account 1)
      const rowAccount2 = await selectRows(
        db,
        sql`SELECT is_favorite FROM hub_app_account
         WHERE app_id = ${APP_ID_B} AND account_id = ${accountId2}`,
      );
      expect(rowAccount2).toHaveLength(1);
    });
  });
});
