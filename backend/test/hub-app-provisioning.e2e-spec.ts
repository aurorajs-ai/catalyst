/**
 * E2E smoke test — HUB atomic OAuth provisioning (Task Group 7).
 *
 * Strategy: bootstrap the full AppModule (real DB, real Sequelize), then retrieve
 * HubCreateAppHandler directly from the NestJS DI container and call handler.main().
 * This avoids the Jest+@Auth ESM limitation (the @Auth decorator drags in jwks-rsa
 * and cache-manager ESM that ts-jest cannot transform) while still exercising the
 * real transaction, real repositories, and real DB.
 *
 * Auth approach: handler invoked directly — no HTTP transport, no JWT.
 * The @Auth decorator lives on the resolver/controller, not on the handler.
 * @see project memory "Jest + @Auth ESM limitation"
 *
 * DB assertions: Sequelize instance retrieved via `moduleRef.get(Sequelize, { strict: false })`
 * and used for raw SQL queries (QueryTypes.SELECT). This avoids getModelToken() scoping.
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
import { AppModule } from '../src/app.module';
import { HubCreateAppHandler } from '../src/@app/hub/app/application/create/hub-create-app.handler';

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

async function selectRows(
  sequelize: Sequelize,
  sql: string,
  replacements: Record<string, unknown>,
): Promise<Row[]> {
  return sequelize.query<Row>(sql, {
    replacements,
    type: QueryTypes.SELECT,
  });
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe('HUB — atomic OAuth provisioning (e2e)', () => {
  let app: INestApplication;
  let handler: HubCreateAppHandler;
  let seq: Sequelize;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'none';

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    // strict: false searches all DI sub-modules (models are registered per-module)
    handler = moduleRef.get(HubCreateAppHandler, { strict: false });
    seq = moduleRef.get(Sequelize, { strict: false });
  });

  afterAll(async () => {
    if (!seq) {
      await app?.close();
      return;
    }

    // Clean up happy-path rows
    // Pivot first (composite PK; deleting application also cascades nothing in o_auth_client)
    await seq.query(
      `DELETE FROM o_auth_application_client WHERE application_id = :applicationId`,
      { replacements: { applicationId: E2E_APPLICATION_ID } },
    );
    // Client: identified via pivot (we don't have its ID here; clean by application join)
    await seq.query(
      `DELETE FROM o_auth_client
       WHERE id IN (
         SELECT client_id FROM o_auth_application_client
         WHERE application_id = :applicationId
       )`,
      { replacements: { applicationId: E2E_APPLICATION_ID } },
    );
    await seq.query(
      `DELETE FROM o_auth_application WHERE id = :id`,
      { replacements: { id: E2E_APPLICATION_ID } },
    );
    await seq.query(
      `DELETE FROM hub_app WHERE id = :id`,
      { replacements: { id: E2E_APP_ID } },
    );

    // Clean up rollback-scenario rows
    await seq.query(
      `DELETE FROM o_auth_application WHERE id = :id`,
      { replacements: { id: ROLLBACK_COLLIDER_ID } },
    );
    // Defensive: these should not exist after the rollback, but clean anyway
    await seq.query(
      `DELETE FROM hub_app WHERE id = :id`,
      { replacements: { id: ROLLBACK_APP_ID } },
    );
    await seq.query(
      `DELETE FROM o_auth_application WHERE id = :id`,
      { replacements: { id: ROLLBACK_APPLICATION_ID } },
    );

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
      const rows = await selectRows(
        seq,
        `SELECT id, code FROM hub_app WHERE id = :id`,
        { id: E2E_APP_ID },
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['code']).toBe(E2E_CODE);
    });

    it('7.1 — OAuthApplication row exists with the same code as the HubApp', async () => {
      const rows = await selectRows(
        seq,
        `SELECT id, code FROM o_auth_application WHERE id = :id`,
        { id: E2E_APPLICATION_ID },
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['code']).toBe(E2E_CODE);
    });

    it('7.1 — HubApp.applicationId links to OAuthApplication.id', async () => {
      const rows = await selectRows(
        seq,
        `SELECT application_id FROM hub_app WHERE id = :id`,
        { id: E2E_APP_ID },
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['application_id']).toBe(E2E_APPLICATION_ID);
    });

    it('7.1 — OAuthClient with AUTHORIZATION_CODE grant is linked via the pivot', async () => {
      // Join through the pivot to scope by applicationId — avoids false hits from prior runs
      const rows = await selectRows(
        seq,
        `SELECT c.id, c.grant_type, c.redirect
         FROM o_auth_client c
         JOIN o_auth_application_client ac ON ac.client_id = c.id
         WHERE ac.application_id = :applicationId`,
        { applicationId: E2E_APPLICATION_ID },
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['grant_type']).toBe('AUTHORIZATION_CODE');
    });

    it('7.1 — pivot row links OAuthApplication ↔ OAuthClient', async () => {
      const rows = await selectRows(
        seq,
        `SELECT application_id, client_id
         FROM o_auth_application_client
         WHERE application_id = :applicationId`,
        { applicationId: E2E_APPLICATION_ID },
      );
      expect(rows).toHaveLength(1);
      expect(typeof rows[0]['client_id']).toBe('string');
      expect((rows[0]['client_id'] as string).length).toBeGreaterThan(0);
    });

    it('7.2 — provisioned OAuthClient has empty/null scopeOptions', async () => {
      const rows = await selectRows(
        seq,
        `SELECT c.scope_options
         FROM o_auth_client c
         JOIN o_auth_application_client ac ON ac.client_id = c.id
         WHERE ac.application_id = :applicationId`,
        { applicationId: E2E_APPLICATION_ID },
      );
      expect(rows).toHaveLength(1);
      const scopeOptions = rows[0]['scope_options'];
      const isEmpty =
        scopeOptions === null ||
        (Array.isArray(scopeOptions) && scopeOptions.length === 0);
      expect(isEmpty).toBe(true);
    });

    it('7.2 — OAuthClient.redirect equals the submitted redirectUri', async () => {
      const rows = await selectRows(
        seq,
        `SELECT c.redirect
         FROM o_auth_client c
         JOIN o_auth_application_client ac ON ac.client_id = c.id
         WHERE ac.application_id = :applicationId`,
        { applicationId: E2E_APPLICATION_ID },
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
      await seq.query(
        `INSERT INTO o_auth_application (id, code, name, secret, is_master)
         VALUES (:id, :code, :name, :secret, false)`,
        {
          replacements: {
            id: ROLLBACK_COLLIDER_ID,
            code: ROLLBACK_CODE,
            name: 'Collider — e2e rollback test; cleaned in afterAll',
            secret: 'irrelevant-collider-secret-e2e',
          },
        },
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
      const rows = await selectRows(
        seq,
        `SELECT id FROM hub_app WHERE id = :id`,
        { id: ROLLBACK_APP_ID },
      );
      expect(rows).toHaveLength(0);
    });

    it('NO OAuthApplication row with ROLLBACK_APPLICATION_ID was committed (real rollback)', async () => {
      const rows = await selectRows(
        seq,
        `SELECT id FROM o_auth_application WHERE id = :id`,
        { id: ROLLBACK_APPLICATION_ID },
      );
      expect(rows).toHaveLength(0);
    });
  });
});
