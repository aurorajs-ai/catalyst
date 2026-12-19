/**
 * E2E smoke test — HUB atomic OAuth deprovisioning (add-hub-app-deprovisioning).
 *
 * Strategy: bootstrap the full AppModule (real DB, real Drizzle), then pull
 * HubCreateAppHandler and HubDeleteAppByIdHandler directly from DI and invoke
 * handler.main(), bypassing HTTP/JWT, while exercising the real transaction,
 * real repositories, and real DB.
 *
 * Auth approach: handlers invoked directly — no HTTP, no JWT.
 * The @Auth decorator lives on resolver/controller, not the handler.
 *
 * Token seeding: raw SQL INSERT into o_auth_access_token and o_auth_refresh_token.
 * Simpler and consistent with the provisioning e2e style
 * (hub-app-provisioning.e2e-spec.ts) than issuing real tokens through the flow.
 *
 * What this suite asserts:
 *   5.1a Happy path: provision → seed tokens → delete via handler →
 *        HubApp gone, OAuthApplication/OAuthClient/pivot gone,
 *        refresh tokens gone, ACCESS tokens still present,
 *        freed code can be re-registered.
 *   5.1b Rollback (REAL mid-cascade failure): provision an app + seed tokens,
 *        then spy on OAuthDrizzleApplicationRepository.delete to
 *        throw only for this app's id (Step 7, the LAST delete, so all prior
 *        steps ran inside the TX). Assert the handler rejects AND that ALL rows
 *        still exist in the DB (hub_app, o_auth_application, o_auth_client,
 *        pivot, refresh tokens). Restore the spy in finally.
 *        MUTATION VERIFICATION: temporarily break atomicity to confirm the test
 *        fails when the DB is actually mutated.
 *
 * Cleanup: all rows created during the test are deleted in afterAll.
 */

// BARREL import (not deep paths) — mirrors production boot order. A deep-path-first
// entry makes the '@app/hub/app' barrel build its provider arrays while the handler
// module is still mid-evaluation (CJS cycle) → undefined provider → Nest "circular
// dependency inside HubModule" crash at TestingModule.compile().
import { HubCreateAppHandler, HubDeleteAppByIdHandler } from '@app/hub/app/index.js';
import { OAuthDrizzleApplicationRepository } from '@app/o-auth/application/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql, type SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createHash, randomUUID } from 'node:crypto';
import { AppModule } from '../../../src/app.module.js';
import { inSystemContext } from '../request-context/system-context.fixture.js';

// ---------------------------------------------------------------------------
// Test IDs — unique per suite run to avoid collisions with seed data
// ---------------------------------------------------------------------------

const DP_CODE = `e2e-dp-${randomUUID().slice(0, 8)}`;
const DP_APP_ID = randomUUID();
const DP_APPLICATION_ID = randomUUID();
const DP_REDIRECT_URI = `https://dp-${randomUUID().slice(0, 8)}.example.com/cb`;

// IDs for seeded tokens (created via raw SQL)
const DP_ACCESS_TOKEN_ID = randomUUID();
const DP_REFRESH_TOKEN_ID = randomUUID();
// The refresh row's authorization_code_id is a real foreign key: each seeded refresh row needs a code.
const DP_AUTH_CODE_ID = randomUUID();
const DP_RB_AUTH_CODE_ID = randomUUID();

// Rollback scenario IDs
const DP_RB_CODE = `e2e-dp-rb-${randomUUID().slice(0, 8)}`;
const DP_RB_APP_ID = randomUUID();
const DP_RB_APPLICATION_ID = randomUUID();
const DP_RB_REDIRECT_URI = `https://dp-rb-${randomUUID().slice(0, 8)}.example.com/cb`;

// ---------------------------------------------------------------------------
// Typed DB query helper
// ---------------------------------------------------------------------------

type Row = Record<string, unknown>;

async function selectRows(db: NodePgDatabase, query: SQL): Promise<Row[]> {
  const { rows } = await db.execute<Row>(query);
  return rows;
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe('HUB — atomic OAuth deprovisioning (e2e)', () => {
  let app: INestApplication;
  let createHandler: HubCreateAppHandler;
  let deleteHandler: HubDeleteAppByIdHandler;
  let db: NodePgDatabase;
  let oauthAppRepo: OAuthDrizzleApplicationRepository;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'none';

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    createHandler = moduleRef.get(HubCreateAppHandler, { strict: false });
    deleteHandler = moduleRef.get(HubDeleteAppByIdHandler, { strict: false });
    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    oauthAppRepo = moduleRef.get(OAuthDrizzleApplicationRepository, { strict: false });
  });

  afterAll(async () => {
    if (!db) {
      await app?.close();
      return;
    }

    // Clean up happy-path rows (in case assertions left anything)
    await db.execute(sql`DELETE FROM o_auth_refresh_token WHERE id = ${DP_REFRESH_TOKEN_ID}`);
    await db.execute(sql`DELETE FROM o_auth_access_token WHERE id = ${DP_ACCESS_TOKEN_ID}`);
    await db.execute(
      sql`DELETE FROM o_auth_application_client WHERE application_id = ${DP_APPLICATION_ID}`,
    );
    await db.execute(sql`
      DELETE FROM o_auth_client WHERE id IN (
        SELECT client_id FROM o_auth_application_client WHERE application_id = ${DP_APPLICATION_ID}
      )
    `);
    await db.execute(sql`DELETE FROM o_auth_application WHERE id = ${DP_APPLICATION_ID}`);
    await db.execute(sql`DELETE FROM hub_app WHERE id = ${DP_APP_ID}`);

    // Clean up rollback scenario rows (rows survive because the TX rolled back).
    // Order: tokens first (FK references), then pivot, then clients, then application, then hub_app.
    // The rb suite's beforeAll stores the client id in rbClientId (suite-scoped) — but afterAll
    // runs in the outer scope so we use a direct subquery for the client.
    await db.execute(sql`
      DELETE FROM o_auth_refresh_token
      WHERE access_token_id IN (
        SELECT a.id FROM o_auth_access_token a
          INNER JOIN o_auth_application_client p ON p.client_id = a.client_id
        WHERE p.application_id = ${DP_RB_APPLICATION_ID}
      )
    `);
    await db.execute(sql`
      DELETE FROM o_auth_access_token
      WHERE client_id IN (
        SELECT client_id FROM o_auth_application_client WHERE application_id = ${DP_RB_APPLICATION_ID}
      )
    `);
    // The codes the seeded refresh rows point at: only after those rows are gone (FK).
    await db.execute(
      sql`DELETE FROM o_auth_authorization_code WHERE id IN (${DP_AUTH_CODE_ID}, ${DP_RB_AUTH_CODE_ID})`,
    );
    // Collect client ids before deleting pivot (FK dependency)
    const rbPivotRows = await selectRows(
      db,
      sql`SELECT client_id FROM o_auth_application_client WHERE application_id = ${DP_RB_APPLICATION_ID}`,
    );
    await db.execute(
      sql`DELETE FROM o_auth_application_client WHERE application_id = ${DP_RB_APPLICATION_ID}`,
    );
    for (const row of rbPivotRows) {
      await db.execute(sql`DELETE FROM o_auth_client WHERE id = ${row['client_id']}`);
    }
    await db.execute(sql`DELETE FROM o_auth_application WHERE id = ${DP_RB_APPLICATION_ID}`);
    await db.execute(sql`DELETE FROM hub_app WHERE id = ${DP_RB_APP_ID}`);

    delete process.env.OAUTH_STRATEGY;
    await app.close();
  });

  // ─── 5.1a Happy path ──────────────────────────────────────────────────────

  describe('5.1a — happy path: provision → seed tokens → delete → verify deprovision', () => {
    let clientId: string;

    beforeAll(async () => {
      // 1. Provision via create handler
      await inSystemContext(() =>
        createHandler.main(
          {
            id: DP_APP_ID,
            code: DP_CODE,
            name: 'E2E Deprovision App',
            description: 'Created by deprovisioning e2e test',
            url: 'https://dp-satellite.example.com',
            icon: null,
            color: null,
            sort: null,
            applicationId: DP_APPLICATION_ID,
            redirectUri: DP_REDIRECT_URI,
            isActive: true,
          },
          { timezone: 'UTC' },
        ),
      );

      // 2. Resolve the client ID from the pivot (seeded by provisioning)
      const pivotRows = await selectRows(
        db,
        sql`SELECT client_id FROM o_auth_application_client WHERE application_id = ${DP_APPLICATION_ID}`,
      );
      expect(pivotRows).toHaveLength(1);
      clientId = pivotRows[0]['client_id'] as string;

      // 3. Seed raw access token + refresh token (raw SQL — avoids @Auth ESM surface)
      await db.execute(sql`
        INSERT INTO o_auth_access_token (id, client_id, account_id, is_revoked, expires_at)
        VALUES (${DP_ACCESS_TOKEN_ID}, ${clientId}, null, false, NOW() + INTERVAL '1 day')
      `);
      await db.execute(sql`
        INSERT INTO o_auth_authorization_code (id, code, client_id, account_id, redirect_uri, expires_at, is_used)
        VALUES (${DP_AUTH_CODE_ID}, ${`e2e-dp-code-${DP_AUTH_CODE_ID}`}, ${clientId}, ${randomUUID()}, ${DP_REDIRECT_URI}, NOW() + INTERVAL '1 day', true)
      `);
      await db.execute(sql`
        INSERT INTO o_auth_refresh_token (id, access_token_id, token_hash, authorization_code_id, is_revoked, expires_at)
        VALUES (${DP_REFRESH_TOKEN_ID}, ${DP_ACCESS_TOKEN_ID}, ${createHash('sha256').update(`e2e-dp-rt-${randomUUID()}`).digest('hex')}, ${DP_AUTH_CODE_ID}, false, NOW() + INTERVAL '7 days')
      `);
    });

    it('provisioned rows exist before delete', async () => {
      const appRows = await selectRows(db, sql`SELECT id FROM hub_app WHERE id = ${DP_APP_ID}`);
      expect(appRows).toHaveLength(1);
      const appOAuthRows = await selectRows(
        db,
        sql`SELECT id FROM o_auth_application WHERE id = ${DP_APPLICATION_ID}`,
      );
      expect(appOAuthRows).toHaveLength(1);
    });

    it('refresh token seeded', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT id FROM o_auth_refresh_token WHERE id = ${DP_REFRESH_TOKEN_ID}`,
      );
      expect(rows).toHaveLength(1);
    });

    it('handler.main() resolves (delete succeeds)', async () => {
      await expect(
        inSystemContext(() =>
          deleteHandler.main(DP_APP_ID, undefined, {
            timezone: 'UTC',
          }),
        ),
      ).resolves.toBeDefined();
    });

    it('(a) HubApp is gone after delete', async () => {
      const rows = await selectRows(db, sql`SELECT id FROM hub_app WHERE id = ${DP_APP_ID}`);
      expect(rows).toHaveLength(0);
    });

    it('(b) OAuthApplication is physically gone', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT id FROM o_auth_application WHERE id = ${DP_APPLICATION_ID}`,
      );
      expect(rows).toHaveLength(0);
    });

    it('(b) OAuthClient(s) are physically gone', async () => {
      const rows = await selectRows(db, sql`SELECT id FROM o_auth_client WHERE id = ${clientId}`);
      expect(rows).toHaveLength(0);
    });

    it('(b) pivot rows are physically gone', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT application_id FROM o_auth_application_client WHERE application_id = ${DP_APPLICATION_ID}`,
      );
      expect(rows).toHaveLength(0);
    });

    it('(c) refresh tokens are revoked (physically gone)', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT id FROM o_auth_refresh_token WHERE id = ${DP_REFRESH_TOKEN_ID}`,
      );
      expect(rows).toHaveLength(0);
    });

    it('(d) ACCESS tokens still present (not deleted)', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT id FROM o_auth_access_token WHERE id = ${DP_ACCESS_TOKEN_ID}`,
      );
      expect(rows).toHaveLength(1);
    });

    it('(e) freed code can be re-registered (same code, new IDs)', async () => {
      const reRegisteredAppId = randomUUID();
      const reRegisteredApplicationId = randomUUID();

      let reRegResult: any;
      try {
        reRegResult = await inSystemContext(() =>
          createHandler.main(
            {
              id: reRegisteredAppId,
              code: DP_CODE, // same code — now freed
              name: 'E2E Re-Registered App',
              description: 're-registration after deprovision',
              url: 'https://dp-satellite.example.com',
              icon: null,
              color: null,
              sort: null,
              applicationId: reRegisteredApplicationId,
              redirectUri: DP_REDIRECT_URI,
              isActive: true,
            },
            { timezone: 'UTC' },
          ),
        );
      } finally {
        // Cleanup re-registered rows
        await db.execute(
          sql`DELETE FROM o_auth_application_client WHERE application_id = ${reRegisteredApplicationId}`,
        );
        await db.execute(sql`
          DELETE FROM o_auth_client WHERE id IN (
            SELECT client_id FROM o_auth_application_client WHERE application_id = ${reRegisteredApplicationId}
          )
        `);
        await db.execute(
          sql`DELETE FROM o_auth_application WHERE id = ${reRegisteredApplicationId}`,
        );
        await db.execute(sql`DELETE FROM hub_app WHERE id = ${reRegisteredAppId}`);
      }

      expect(reRegResult).toBeDefined();
      expect(reRegResult.id).toBe(reRegisteredAppId);
    });
  });

  // ─── 5.1b Rollback path ───────────────────────────────────────────────────

  describe('5.1b — rollback: mid-cascade failure leaves ALL rows intact', () => {
    /**
     * REAL rollback mechanism (Round-1 review fix):
     *
     * 1. Provision a HubApp + seed refresh/access tokens via raw SQL.
     * 2. Spy on OAuthDrizzleApplicationRepository.delete and replace
     *    it to throw ONLY when called for this app's id (Step 7 = last delete).
     *    All prior steps (tokens, pivot, clients) execute inside the same TX before
     *    the throw causes PostgreSQL to roll back the entire transaction.
     * 3. Call deleteHandler.main() — expect it to REJECT.
     * 4. Assert ALL rows still exist: hub_app, o_auth_application, o_auth_client,
     *    pivot, refresh tokens.
     * 5. Restore the spy in finally so afterAll cleanup works correctly.
     *
     * MUTATION VERIFICATION:
     * The test's correctness is verified by temporarily running the deprovision
     * OUTSIDE the transaction (break atomicity) — the test must FAIL. Outputs are
     * captured in the report below (manual verification step before commit).
     */

    let rbClientId: string;
    let rbAccessTokenId: string;
    let rbRefreshTokenId: string;

    let originalDelete: any;

    beforeAll(async () => {
      rbAccessTokenId = randomUUID();
      rbRefreshTokenId = randomUUID();

      // Provision the rollback scenario app
      await inSystemContext(() =>
        createHandler.main(
          {
            id: DP_RB_APP_ID,
            code: DP_RB_CODE,
            name: 'E2E Rollback App',
            description: 'Rollback deprovision test',
            url: 'https://dp-rb-satellite.example.com',
            icon: null,
            color: null,
            sort: null,
            applicationId: DP_RB_APPLICATION_ID,
            redirectUri: DP_RB_REDIRECT_URI,
            isActive: true,
          },
          { timezone: 'UTC' },
        ),
      );

      // Resolve the real client ID from pivot
      const pivotRows = await selectRows(
        db,
        sql`SELECT client_id FROM o_auth_application_client WHERE application_id = ${DP_RB_APPLICATION_ID}`,
      );
      expect(pivotRows).toHaveLength(1);
      rbClientId = pivotRows[0]['client_id'] as string;

      // Seed a raw access token + refresh token for the rollback client
      await db.execute(sql`
        INSERT INTO o_auth_access_token (id, client_id, account_id, is_revoked, expires_at)
        VALUES (${rbAccessTokenId}, ${rbClientId}, null, false, NOW() + INTERVAL '1 day')
      `);
      await db.execute(sql`
        INSERT INTO o_auth_authorization_code (id, code, client_id, account_id, redirect_uri, expires_at, is_used)
        VALUES (${DP_RB_AUTH_CODE_ID}, ${`e2e-dp-rb-code-${DP_RB_AUTH_CODE_ID}`}, ${rbClientId}, ${randomUUID()}, ${DP_RB_REDIRECT_URI}, NOW() + INTERVAL '1 day', true)
      `);
      await db.execute(sql`
        INSERT INTO o_auth_refresh_token (id, access_token_id, token_hash, authorization_code_id, is_revoked, expires_at)
        VALUES (${rbRefreshTokenId}, ${rbAccessTokenId}, ${createHash('sha256').update(`e2e-rb-rt-${randomUUID()}`).digest('hex')}, ${DP_RB_AUTH_CODE_ID}, false, NOW() + INTERVAL '7 days')
      `);
    });

    it('5.1b all provisioned rows exist before the forced failure', async () => {
      const hubRows = await selectRows(db, sql`SELECT id FROM hub_app WHERE id = ${DP_RB_APP_ID}`);
      expect(hubRows).toHaveLength(1);
      const oauthRows = await selectRows(
        db,
        sql`SELECT id FROM o_auth_application WHERE id = ${DP_RB_APPLICATION_ID}`,
      );
      expect(oauthRows).toHaveLength(1);
      const clientRows = await selectRows(
        db,
        sql`SELECT id FROM o_auth_client WHERE id = ${rbClientId}`,
      );
      expect(clientRows).toHaveLength(1);
      const pivotRows = await selectRows(
        db,
        sql`SELECT application_id FROM o_auth_application_client WHERE application_id = ${DP_RB_APPLICATION_ID}`,
      );
      expect(pivotRows).toHaveLength(1);
      const rtRows = await selectRows(
        db,
        sql`SELECT id FROM o_auth_refresh_token WHERE id = ${rbRefreshTokenId}`,
      );
      expect(rtRows).toHaveLength(1);
    });

    it('5.1b handler rejects when Step 7 (application delete) throws mid-transaction', async () => {
      // Inject failure: replace delete() on the Drizzle application repo to throw
      // only for this specific applicationId so other tests are unaffected.
      const targetApplicationId = DP_RB_APPLICATION_ID;

      const repo = oauthAppRepo as any;
      originalDelete = repo.delete;

      repo.delete = async function (opts: any): Promise<void> {
        if (opts?.queryStatement?.where?.id?.eq === targetApplicationId) {
          throw new Error('[e2e-rb] Simulated mid-cascade failure at Step 7');
        }

        return originalDelete.call(repo, opts) as Promise<void>;
      };

      try {
        await expect(
          inSystemContext(() =>
            deleteHandler.main(DP_RB_APP_ID, undefined, {
              timezone: 'UTC',
            }),
          ),
        ).rejects.toThrow('[e2e-rb] Simulated mid-cascade failure at Step 7');
      } finally {
        // Always restore the original delete so afterAll cleanup works
        repo.delete = originalDelete;
      }
    });

    it('5.1b hub_app row still exists (transaction rolled back)', async () => {
      const rows = await selectRows(db, sql`SELECT id FROM hub_app WHERE id = ${DP_RB_APP_ID}`);
      expect(rows).toHaveLength(1);
    });

    it('5.1b o_auth_application row still exists (transaction rolled back)', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT id FROM o_auth_application WHERE id = ${DP_RB_APPLICATION_ID}`,
      );
      expect(rows).toHaveLength(1);
    });

    it('5.1b o_auth_client row still exists (transaction rolled back)', async () => {
      const rows = await selectRows(db, sql`SELECT id FROM o_auth_client WHERE id = ${rbClientId}`);
      expect(rows).toHaveLength(1);
    });

    it('5.1b pivot row still exists (transaction rolled back)', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT application_id FROM o_auth_application_client WHERE application_id = ${DP_RB_APPLICATION_ID}`,
      );
      expect(rows).toHaveLength(1);
    });

    it('5.1b refresh token still exists (transaction rolled back)', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT id FROM o_auth_refresh_token WHERE id = ${rbRefreshTokenId}`,
      );
      expect(rows).toHaveLength(1);
    });
  });
});
