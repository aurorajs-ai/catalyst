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
 *   FIX-1b: reorder changes only the targeted rows' sort; other rows are unaffected.
 *   FIX-1c: two accounts' rows are isolated (one account's update does NOT touch the other).
 *
 * Pattern: bootstrap full AppModule, DI-resolve the handlers, call handler.main() directly
 * (avoids the Jest+@Auth ESM limitation — @Auth lives on resolver/controller, not handler).
 * Real DB at localhost:5432. Cleanup in afterAll.
 *
 * Account strategy: we look up two existing iam_account rows from the DB (seeded by the
 * bootstrap seeder). No raw INSERT into iam_account — that table has many NOT NULL + FK
 * columns that make raw insertion brittle in tests.
 */

// Block ESM cascade before any imports
jest.mock(
  '../src/@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter',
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

import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { HubCreateAppHandler } from '../src/@app/hub/app/application/create/hub-create-app.handler';
import { HubDeleteAppByIdHandler } from '../src/@app/hub/app/application/delete/hub-delete-app-by-id.handler';
import { HubReorderAppsAppHandler } from '../src/@app/hub/app/application/reorder-apps/hub-reorder-apps-app.handler';
import { HubToggleFavoriteAppHandler } from '../src/@app/hub/app/application/toggle-favorite/hub-toggle-favorite-app.handler';
import { AppModule } from '../src/app.module';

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

// App IDs used by tests (set from the provisioned IDs above).
const APP_ID_A = CK_APP_ID_A;
const APP_ID_B = CK_APP_ID_B;

type Row = Record<string, unknown>;

async function selectRows(
  seq: Sequelize,
  sql: string,
  replacements: Record<string, unknown>,
): Promise<Row[]> {
  return seq.query<Row>(sql, { replacements, type: QueryTypes.SELECT });
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe('HUB — composite-key pivot update (FIX 1) (e2e)', () => {
  let app: INestApplication;
  let createHandler: HubCreateAppHandler;
  let deleteHandler: HubDeleteAppByIdHandler;
  let toggleHandler: HubToggleFavoriteAppHandler;
  let reorderHandler: HubReorderAppsAppHandler;
  let seq: Sequelize;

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

    seq = moduleRef.get(Sequelize, { strict: false });
    createHandler = moduleRef.get(HubCreateAppHandler, { strict: false });
    deleteHandler = moduleRef.get(HubDeleteAppByIdHandler, { strict: false });
    toggleHandler = moduleRef.get(HubToggleFavoriteAppHandler, { strict: false });
    reorderHandler = moduleRef.get(HubReorderAppsAppHandler, { strict: false });

    // Look up two existing accounts (seeded by bootstrap seeder).
    // We avoid raw INSERT into iam_account because it has many NOT NULL + FK columns.
    const accounts = await selectRows(
      seq,
      `SELECT id FROM iam_account WHERE is_active = true ORDER BY row_id LIMIT 2`,
      {},
    );
    if (accounts.length < 2) {
      throw new Error(
        `Expected at least 2 active iam_account rows in test DB. ` +
          `Run the application once to trigger the bootstrap seeder.`,
      );
    }
    accountId1 = accounts[0]['id'] as string;
    accountId2 = accounts[1]['id'] as string;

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
    if (seq) {
      // Remove pivot rows created during the suite (defensive — tests clean per-case but
      // if a test fails early the pivot rows may remain).
      await seq.query(
        `DELETE FROM hub_app_account
         WHERE app_id IN (:appIds)`,
        { replacements: { appIds: [APP_ID_A, APP_ID_B] } },
      );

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
        seq,
        `SELECT app_id, account_id, is_favorite FROM hub_app_account
         WHERE app_id = :appId AND account_id = :accountId`,
        { appId: APP_ID_A, accountId: accountId1 },
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['is_favorite']).toBe(true);
    });

    it('second toggle flips isFavorite to false WITHOUT creating a duplicate row', async () => {
      const currentAccount = { id: accountId1 } as any;
      await toggleHandler.main({ appId: APP_ID_A }, currentAccount, meta);

      const rows = await selectRows(
        seq,
        `SELECT app_id, account_id, is_favorite FROM hub_app_account
         WHERE app_id = :appId AND account_id = :accountId`,
        { appId: APP_ID_A, accountId: accountId1 },
      );
      // Exactly ONE row — not two; the row was updated not re-inserted
      expect(rows).toHaveLength(1);
      expect(rows[0]['is_favorite']).toBe(false);
    });

    it('third toggle flips isFavorite back to true — same row, no extra rows', async () => {
      const currentAccount = { id: accountId1 } as any;
      await toggleHandler.main({ appId: APP_ID_A }, currentAccount, meta);

      const rows = await selectRows(
        seq,
        `SELECT app_id, account_id, is_favorite FROM hub_app_account
         WHERE app_id = :appId AND account_id = :accountId`,
        { appId: APP_ID_A, accountId: accountId1 },
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['is_favorite']).toBe(true);
    });
  });

  // ── FIX-1b: reorder changes only targeted rows' sort ────────────────────

  describe('FIX-1b — reorder updates correct rows, leaves other rows unchanged', () => {
    beforeAll(async () => {
      // Look up the actual PK constraint name for hub_app_account
      const constraints = await selectRows(
        seq,
        `SELECT constraint_name FROM information_schema.table_constraints
         WHERE table_name = 'hub_app_account' AND constraint_type = 'PRIMARY KEY'`,
        {},
      );
      const pkName = constraints[0]?.['constraint_name'] as string | undefined;

      // Seed a pre-existing row for APP_ID_B / accountId1 with sort=42.
      if (pkName) {
        await seq.query(
          `INSERT INTO hub_app_account (app_id, account_id, is_favorite, sort)
           VALUES (:appId, :accountId, false, 42)
           ON CONFLICT ON CONSTRAINT "${pkName}" DO UPDATE SET sort = 42`,
          { replacements: { appId: APP_ID_B, accountId: accountId1 } },
        );
      } else {
        // Fallback: delete + insert
        await seq.query(
          `DELETE FROM hub_app_account WHERE app_id = :appId AND account_id = :accountId`,
          { replacements: { appId: APP_ID_B, accountId: accountId1 } },
        );
        await seq.query(
          `INSERT INTO hub_app_account (app_id, account_id, is_favorite, sort)
           VALUES (:appId, :accountId, false, 42)`,
          { replacements: { appId: APP_ID_B, accountId: accountId1 } },
        );
      }
    });

    it('reorder updates sort for APP_ID_A (index 0) without touching APP_ID_B', async () => {
      const currentAccount = { id: accountId1 } as any;
      // Only reorder APP_ID_A — APP_ID_B is NOT in the list
      await reorderHandler.main({ appIds: [APP_ID_A] }, currentAccount, meta);

      const rowA = await selectRows(
        seq,
        `SELECT sort FROM hub_app_account WHERE app_id = :appId AND account_id = :accountId`,
        { appId: APP_ID_A, accountId: accountId1 },
      );
      const rowB = await selectRows(
        seq,
        `SELECT sort FROM hub_app_account WHERE app_id = :appId AND account_id = :accountId`,
        { appId: APP_ID_B, accountId: accountId1 },
      );

      expect(rowA[0]['sort']).toBe(0);
      // APP_ID_B must NOT have been touched (sort stays 42)
      expect(rowB[0]['sort']).toBe(42);
    });
  });

  // ── FIX-1c: two accounts are isolated ───────────────────────────────────

  describe('FIX-1c — two accounts share the same app; their pivot rows are isolated', () => {
    it("toggling for account 2 does NOT change account 1's row", async () => {
      // Ensure account 1 has a known state for APP_ID_B: isFavorite=true, sort=5
      await seq.query(
        `UPDATE hub_app_account SET is_favorite = true, sort = 5
         WHERE app_id = :appId AND account_id = :accountId`,
        { replacements: { appId: APP_ID_B, accountId: accountId1 } },
      );

      // Toggle APP_ID_B for account 2 (creates or flips)
      await toggleHandler.main({ appId: APP_ID_B }, { id: accountId2 } as any, meta);

      // Account 1's row must be untouched
      const rowAccount1 = await selectRows(
        seq,
        `SELECT is_favorite, sort FROM hub_app_account
         WHERE app_id = :appId AND account_id = :accountId`,
        { appId: APP_ID_B, accountId: accountId1 },
      );
      expect(rowAccount1).toHaveLength(1);
      expect(rowAccount1[0]['is_favorite']).toBe(true);
      expect(rowAccount1[0]['sort']).toBe(5);

      // Account 2 got its own row (not touching account 1)
      const rowAccount2 = await selectRows(
        seq,
        `SELECT is_favorite FROM hub_app_account
         WHERE app_id = :appId AND account_id = :accountId`,
        { appId: APP_ID_B, accountId: accountId2 },
      );
      expect(rowAccount2).toHaveLength(1);
    });
  });
});
