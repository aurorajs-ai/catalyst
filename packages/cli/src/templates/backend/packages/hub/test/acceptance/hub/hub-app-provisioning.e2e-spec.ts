/**
 * E2E smoke test — HUB atomic OAuth provisioning (Task Group 7).
 *
 * Strategy: bootstrap the full AppModule (real DB, real Drizzle), then retrieve
 * HubCreateAppHandler directly from the NestJS DI container and call handler.main().
 * This avoids the Jest+@Auth ESM limitation (the @Auth decorator drags in jwks-rsa
 * and cache-manager ESM that ts-jest cannot transform) while still exercising the
 * real transaction, real repositories, and real DB.
 *
 * Auth approach: handler invoked directly — no HTTP transport, no JWT.
 * The @Auth decorator lives on the resolver/controller, not on the handler.
 * @see project memory "Jest + @Auth ESM limitation"
 *
 * DB assertions: Drizzle connection retrieved via
 * `moduleRef.get(DRIZZLE_CONNECTION, { strict: false })` and used for raw SQL
 * queries via drizzle-orm's `sql` tagged template. This avoids getModelToken() scoping.
 *
 * What this suite asserts:
 *   7.1a Happy path — HubApp + OAuthApplication + OAuthClient (AUTHORIZATION_CODE)
 *        + pivot all created; HubApp.applicationId links to OAuthApplication.id.
 *   7.1b Rollback path — a pre-created OAuthApplication whose code collides with the
 *        HubApp code forces a unique-index violation mid-transaction; afterwards NO
 *        HubApp row with that code remains (atomicity confirmed).
 *   7.2  Provisioned OAuthClient has empty scopeOptions; OAuthClient.redirect equals
 *        the submitted redirectUri.
 *
 * Regression fixed in the handler (plain-object return):
 *   HubCreateAppHandler.main() previously set `credentials` as a runtime property on the
 *   Sequelize model instance. @Format calls JSON.parse(JSON.stringify()) which invokes
 *   Sequelize's .toJSON() → .get({ plain: true }) → returns only dataValues, stripping any
 *   runtime-assigned property not in dataValues. The handler was fixed to return a plain object
 *   spread so `credentials` is present before @Format serializes it. This test is the
 *   permanent regression guard — it must remain active (not .todo) to catch any revert.
 *
 * Cleanup: all rows created during the test are deleted in afterAll.
 */

// The aurora-hub-consumer adapter imports jwks-rsa (ESM). Mock it before any import.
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

// TYPE-ONLY static import (erased at runtime) — a VALUE import here would make
// this spec the module-graph ENTRY POINT into the hub aggregate: the handler
// file and its aggregate barrel import each other (codegen convention), so
// whichever file loads first freezes `undefined` into the barrel's
// HubAppHandlers/HubAppServices arrays, and NestJS throws the misleading
// "A circular dependency has been detected inside HubModule" at compile().
// The class VALUE is dynamically imported in beforeAll AFTER AppModule has
// fully loaded the aggregate in its own (safe) order.
import type { HubCreateAppHandler } from '@app/hub/app/application/create/hub-create-app.handler';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql, type SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../../../src/app.module';

// ---------------------------------------------------------------------------
// Test IDs — unique per suite run to avoid collisions with seed data
// ---------------------------------------------------------------------------

const E2E_CODE = `e2e-hub-${randomUUID().slice(0, 8)}`;
const E2E_APP_ID = randomUUID();
const E2E_APPLICATION_ID = randomUUID();
// Use a fully unique redirect URI to prevent false positives from prior test runs
const E2E_REDIRECT_URI = `https://e2e-${randomUUID().slice(0, 8)}.example.com/cb`;

// Rollback scenario IDs
const ROLLBACK_CODE = `e2e-hub-rb-${randomUUID().slice(0, 8)}`;
const ROLLBACK_APP_ID = randomUUID();
const ROLLBACK_APPLICATION_ID = randomUUID();
const ROLLBACK_COLLIDER_ID = randomUUID();
const ROLLBACK_REDIRECT_URI = `https://rb-${randomUUID().slice(0, 8)}.example.com/cb`;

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

describe('HUB — atomic OAuth provisioning (e2e)', () => {
  let app: INestApplication;
  let handler: HubCreateAppHandler;
  let db: NodePgDatabase;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'none';

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    // Deferred load AFTER AppModule finished loading — cache is complete, no cycle:
    // pulling this handler in at module scope would make this spec the value
    // entry point into the cyclic aggregate barrel. Uses `require()` rather
    // than `await import(...)` so resolution stays a plain CJS require that
    // jest's `moduleNameMapper` intercepts, instead of a native-ESM `import()`
    // specifier that would resolve outside the alias mapping under
    // `moduleResolution: nodenext`. The class SHAPE comes from the type-only
    // static import above (type-only imports are erased — they add no runtime
    // edge to the module graph). Runtime timing is identical to the dynamic
    // import it replaces — both run here, after `app.init()`.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const hubCreateAppHandlerModule = require('@app/hub/app/application/create/hub-create-app.handler');
    const HubCreateAppHandlerClass: typeof HubCreateAppHandler =
      hubCreateAppHandlerModule.HubCreateAppHandler;
    // strict: false searches all DI sub-modules (models are registered per-module)
    handler = moduleRef.get(HubCreateAppHandlerClass, { strict: false });
    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
  });

  afterAll(async () => {
    if (!db) {
      await app?.close();
      return;
    }

    // Clean up happy-path rows
    // Pivot first (composite PK; deleting application also cascades nothing in o_auth_client)
    await db.execute(
      sql`DELETE FROM o_auth_application_client WHERE application_id = ${E2E_APPLICATION_ID}`,
    );
    // Client: identified via pivot (we don't have its ID here; clean by application join)
    await db.execute(
      sql`DELETE FROM o_auth_client
       WHERE id IN (
         SELECT client_id FROM o_auth_application_client
         WHERE application_id = ${E2E_APPLICATION_ID}
       )`,
    );
    await db.execute(sql`DELETE FROM o_auth_application WHERE id = ${E2E_APPLICATION_ID}`);
    await db.execute(sql`DELETE FROM hub_app WHERE id = ${E2E_APP_ID}`);

    // Clean up rollback-scenario rows
    await db.execute(sql`DELETE FROM o_auth_application WHERE id = ${ROLLBACK_COLLIDER_ID}`);
    // Defensive: these should not exist after the rollback, but clean anyway
    await db.execute(sql`DELETE FROM hub_app WHERE id = ${ROLLBACK_APP_ID}`);
    await db.execute(sql`DELETE FROM o_auth_application WHERE id = ${ROLLBACK_APPLICATION_ID}`);

    delete process.env.OAUTH_STRATEGY;
    await app.close();
  });

  // ─── 7.1 / 7.2  Happy path ───────────────────────────────────────────────

  describe('7.1 / 7.2 — happy path: register a HubApp end-to-end', () => {
    let result: Awaited<ReturnType<typeof handler.main>>;

    beforeAll(async () => {
      result = await handler.main(
        {
          id: E2E_APP_ID,
          code: E2E_CODE,
          name: 'E2E Satellite App',
          description: 'Created by e2e smoke test',
          url: 'https://e2e-satellite.example.com',
          icon: null,
          color: null,
          sort: null,
          applicationId: E2E_APPLICATION_ID,
          redirectUri: E2E_REDIRECT_URI,
          isActive: true,
        },
        {
          timezone: 'UTC',
          repositoryOptions: { auditing: null },
        },
      );
    });

    it('handler returns a HubApp with the submitted id', () => {
      expect(result).toBeDefined();
      expect(result.id).toBe(E2E_APP_ID);
    });

    it('7.1 — HubApp row exists in the DB', async () => {
      const rows = await selectRows(db, sql`SELECT id, code FROM hub_app WHERE id = ${E2E_APP_ID}`);
      expect(rows).toHaveLength(1);
      expect(rows[0]['code']).toBe(E2E_CODE);
    });

    it('7.1 — OAuthApplication row exists with the same code as the HubApp', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT id, code FROM o_auth_application WHERE id = ${E2E_APPLICATION_ID}`,
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['code']).toBe(E2E_CODE);
    });

    it('7.1 — HubApp.applicationId links to OAuthApplication.id', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT application_id FROM hub_app WHERE id = ${E2E_APP_ID}`,
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['application_id']).toBe(E2E_APPLICATION_ID);
    });

    it('7.1 — OAuthClient with AUTHORIZATION_CODE grant is linked via the pivot', async () => {
      // Join through the pivot to scope by applicationId — avoids false hits from prior runs
      const rows = await selectRows(
        db,
        sql`SELECT c.id, c.grant_type, c.redirect
         FROM o_auth_client c
         JOIN o_auth_application_client ac ON ac.client_id = c.id
         WHERE ac.application_id = ${E2E_APPLICATION_ID}`,
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['grant_type']).toBe('AUTHORIZATION_CODE');
    });

    it('7.1 — pivot row links OAuthApplication ↔ OAuthClient', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT application_id, client_id
         FROM o_auth_application_client
         WHERE application_id = ${E2E_APPLICATION_ID}`,
      );
      expect(rows).toHaveLength(1);
      expect(typeof rows[0]['client_id']).toBe('string');
      expect((rows[0]['client_id'] as string).length).toBeGreaterThan(0);
    });

    it('7.2 — provisioned OAuthClient has empty/null scopeOptions', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT c.scope_options
         FROM o_auth_client c
         JOIN o_auth_application_client ac ON ac.client_id = c.id
         WHERE ac.application_id = ${E2E_APPLICATION_ID}`,
      );
      expect(rows).toHaveLength(1);
      const scopeOptions = rows[0]['scope_options'];
      const isEmpty =
        scopeOptions === null || (Array.isArray(scopeOptions) && scopeOptions.length === 0);
      expect(isEmpty).toBe(true);
    });

    it('7.2 — OAuthClient.redirect equals the submitted redirectUri', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT c.redirect
         FROM o_auth_client c
         JOIN o_auth_application_client ac ON ac.client_id = c.id
         WHERE ac.application_id = ${E2E_APPLICATION_ID}`,
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['redirect']).toBe(E2E_REDIRECT_URI);
    });

    /**
     * Regression guard for the plain-object credentials fix.
     *
     * The handler was fixed to return a plain object containing `credentials`
     * before @Format serializes it. This test simulates what @Format does
     * (JSON.parse(JSON.stringify(result))) and asserts the bundle survives.
     * Any revert to runtime instance-property assignment will make this FAIL.
     */
    it('7.1 — response carries a one-time credential bundle that survives @Format serialization', () => {
      // Simulate what @Format does: JSON.parse(JSON.stringify(record))
      const serialized = JSON.parse(JSON.stringify(result));

      expect(serialized.credentials).toBeDefined();
      expect(typeof serialized.credentials.code).toBe('string');
      expect(serialized.credentials.code.length).toBeGreaterThan(0);
      expect(typeof serialized.credentials.secret).toBe('string');
      expect(serialized.credentials.secret.length).toBeGreaterThan(0);
      expect(serialized.credentials.redirectUri).toBe(E2E_REDIRECT_URI);
    });

    it('7.1 — handler returns a non-null result without throwing', () => {
      expect(result).toBeDefined();
      expect(result.id).toBe(E2E_APP_ID);
    });
  });

  // ─── 7.1  Rollback path ──────────────────────────────────────────────────

  describe('7.1 — rollback: mid-sequence failure leaves NO rows', () => {
    /**
     * Rollback-forcing mechanism:
     * We pre-create an OAuthApplication (via raw SQL, bypassing our handler) whose code
     * matches the HubApp code we then try to register. The provisioner's Step 1
     * (OAuthCreateApplicationHandler) calls INSERT on o_auth_application with the same
     * code, violating the unique index MID-TRANSACTION. Sequelize automatically rolls
     * back the entire transaction when the Promise rejects inside the callback.
     *
     * No mocks needed — this is a real DB constraint error.
     *
     * Expected outcome:
     * - handler.main() rejects.
     * - HubApp with ROLLBACK_APP_ID does NOT exist (write rolled back).
     * - OAuthApplication with ROLLBACK_APPLICATION_ID does NOT exist (also rolled back).
     */

    beforeAll(async () => {
      // Pre-create the colliding application via raw INSERT
      await db.execute(
        sql`INSERT INTO o_auth_application (id, code, name, secret, is_master)
         VALUES (${ROLLBACK_COLLIDER_ID}, ${ROLLBACK_CODE}, ${'Collider — e2e rollback test; cleaned in afterAll'}, ${'irrelevant-collider-secret-e2e'}, false)`,
      );
    });

    it('handler.main() rejects when a mid-transaction unique-index violation occurs', async () => {
      await expect(
        handler.main(
          {
            id: ROLLBACK_APP_ID,
            code: ROLLBACK_CODE, // collides with the pre-created application above
            name: 'Rollback Satellite',
            description: null,
            url: 'https://rollback-satellite.example.com',
            icon: null,
            color: null,
            sort: null,
            applicationId: ROLLBACK_APPLICATION_ID,
            redirectUri: ROLLBACK_REDIRECT_URI,
            isActive: true,
          },
          {
            timezone: 'UTC',
            repositoryOptions: { auditing: null },
          },
        ),
      ).rejects.toThrow();
    });

    it('NO HubApp row with ROLLBACK_APP_ID was committed (real rollback)', async () => {
      const rows = await selectRows(db, sql`SELECT id FROM hub_app WHERE id = ${ROLLBACK_APP_ID}`);
      expect(rows).toHaveLength(0);
    });

    it('NO OAuthApplication row with ROLLBACK_APPLICATION_ID was committed (real rollback)', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT id FROM o_auth_application WHERE id = ${ROLLBACK_APPLICATION_ID}`,
      );
      expect(rows).toHaveLength(0);
    });
  });
});
