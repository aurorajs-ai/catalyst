/**
 * Crown-jewel E2E — OAuthBootstrapSeeder idempotency + the confidential `aurora` client (change
 * `adopt-full-bff-browser-session`).
 *
 * Proves, against the real database the seeder ran on, that:
 *
 *   1. The `aurora` application is a CONFIDENTIAL client: `tokenEndpointAuthMethod` is
 *      `CLIENT_SECRET_BASIC` and the stored secret is the hash of `OAUTH_APPLICATION_SECRET`.
 *   2. The real login flow works for it: sign-in → authorize (cookie + PKCE) → token with
 *      `Authorization: Basic`.
 *   3. A second boot (seeder.onApplicationBootstrap() called again) writes nothing: the seeder only
 *      seeds an EMPTY `o_auth_application` table, so the application and client rows are unchanged.
 *   4. The login flow still works after the second boot.
 *   5. The upgrade of an installation whose `aurora` is public (the SQL of the migration, then the
 *      initializer) makes it confidential and changes no other application.
 *
 * Strategy:
 *  - Bootstrap the full AppModule (real DB, real Drizzle) — the seeder runs on app.init().
 *  - Create a self-sufficient test IAM account + user via raw SQL (pre-computed bcrypt hash)
 *    so the test is independent of any pre-existing DB state.
 *  - Drive sign-in, authorize and token over HTTP, with a local function in this file.
 *  - Simulate second boot by calling OAuthBootstrapSeeder.onApplicationBootstrap() again.
 *  - Clean up test-specific IAM and session rows in afterAll.
 *
 * Cleanup: test-specific rows are deleted in afterAll; bootstrap seed rows
 * (OAuthApplication + OAuthClient + pivot) are left intact (idempotent by design). Step 5 rewrites
 * `aurora` and puts its columns back.
 */

// Hoisted above the imports: the throttle limits are read when their modules load.
vi.hoisted(() => {
  process.env.THROTTLE_OAUTH_TOKEN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_AUTHORIZE_LIMIT = '1000';
});

import { IamBootstrapSeeder } from '@api/iam/iam-bootstrap.seeder.js';
import {
  BOOTSTRAP_OAUTH_APP_CODE,
  BOOTSTRAP_OAUTH_CLIENT_ID,
  OAuthBootstrapSeeder,
} from '@api/o-auth/o-auth-bootstrap.seeder.js';
import { OAuthCentralApplicationInitializer } from '@api/o-auth/o-auth-central-application.initializer.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';

// ---------------------------------------------------------------------------
// Test-specific IAM credentials — inserted via raw SQL; cleaned in afterAll
// ---------------------------------------------------------------------------

const ALLOWED_ORIGIN = 'https://hub.e2e-crown-jewel.test';
const TEST_USER_PASSWORD = 'CrownJewelE2ePass1234!';
const TEST_USER_EMAIL = `e2e-cj-${randomUUID().slice(0, 8)}@test.local`;
const TEST_ACCOUNT_ID = randomUUID();
const TEST_USER_ID = randomUUID();

const UPGRADE_MIGRATION = new URL(
  '../../../src/database/migrations/drizzle/20261223055941_o-auth-confidential-central-application/migration.sql',
  import.meta.url,
);

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Row = Record<string, unknown>;

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe('OAuthBootstrapSeeder — idempotency + confidential aurora client (e2e)', () => {
  let app: INestApplication<App>;
  let iamSeeder: IamBootstrapSeeder;
  let oAuthSeeder: OAuthBootstrapSeeder;
  let initializer: OAuthCentralApplicationInitializer;
  let db: NodePgDatabase;

  // The rows as observed after the first boot.
  let applicationAfterFirstBoot: Row;
  let clientAfterFirstBoot: Row;
  // The redirect registered on the seeded client: what the SPA presents at /authorize.
  let redirectUri: string;

  const readApplication = async (): Promise<Row> => {
    const { rows } = await db.execute<Row>(
      sql`SELECT * FROM o_auth_application WHERE code = ${BOOTSTRAP_OAUTH_APP_CODE} LIMIT 1`,
    );
    expect(rows).toHaveLength(1);
    return rows[0];
  };

  const readClient = async (): Promise<Row> => {
    const { rows } = await db.execute<Row>(
      sql`SELECT * FROM o_auth_client WHERE id = ${BOOTSTRAP_OAUTH_CLIENT_ID} LIMIT 1`,
    );
    expect(rows).toHaveLength(1);
    return rows[0];
  };

  /** The real flow for the confidential `aurora` client: sign-in → authorize (cookie + PKCE) → token. */
  const signInAndExchange = async () => {
    const signedIn = await request(app.getHttpServer())
      .post('/o-auth/sign-in')
      .set('Origin', ALLOWED_ORIGIN)
      .send({ username: TEST_USER_EMAIL, password: TEST_USER_PASSWORD })
      .expect(204);
    const cookies = ([] as string[]).concat(signedIn.headers['set-cookie'] ?? []);
    const cookie = cookies.find((c) => c.startsWith('hub_session='))?.split(';')[0];
    if (!cookie) throw new Error('Expected a hub_session cookie on the sign-in response');

    const verifier = randomBytes(32).toString('base64url');
    const authorized = await request(app.getHttpServer())
      .get('/o-auth/authorize')
      .set('Cookie', cookie)
      .query({
        client_id: BOOTSTRAP_OAUTH_APP_CODE,
        redirect_uri: redirectUri,
        response_type: 'code',
        state: 'e2e-state',
        code_challenge: createHash('sha256').update(verifier).digest('base64url'),
        code_challenge_method: 'S256',
      })
      .expect(302);
    const code = new URL(authorized.headers.location).searchParams.get('code');
    expect(code).toEqual(expect.any(String));

    return request(app.getHttpServer())
      .post('/o-auth/token')
      .auth(BOOTSTRAP_OAUTH_APP_CODE, process.env.OAUTH_APPLICATION_SECRET as string)
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .send(
        new URLSearchParams({
          grant_type: 'authorization_code',
          code: code as string,
          redirect_uri: redirectUri,
          code_verifier: verifier,
        }).toString(),
      );
  };

  beforeAll(async () => {
    // local-provider enables JWT signing (OAUTH_STRATEGY=none disables it).
    process.env.OAUTH_STRATEGY = 'local-provider';
    process.env.APP_CORS_ORIGIN = ALLOWED_ORIGIN;

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    // init() triggers OnApplicationBootstrap — the seeder runs here (first boot).
    await app.listen(0, '127.0.0.1');

    iamSeeder = moduleRef.get(IamBootstrapSeeder, { strict: false });
    oAuthSeeder = moduleRef.get(OAuthBootstrapSeeder, { strict: false });
    initializer = moduleRef.get(OAuthCentralApplicationInitializer, { strict: false });
    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });

    // ── Create a fresh test IAM account + user via raw SQL ────────────────
    // Raw SQL is the most reliable way to create test data without depending
    // on Aurora's handler/service scaffolding. The password is bcrypt-hashed
    // manually to match what @ApplySchema would produce.
    const passwordHash = await bcrypt.hash(TEST_USER_PASSWORD, 10);

    // d_application_codes is varchar[], d_permissions is jsonb, d_tenants is uuid[]
    try {
      await db.execute(sql`
        INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
        VALUES (${TEST_ACCOUNT_ID}, 'USER', ${TEST_USER_EMAIL}, ${TEST_USER_EMAIL}, true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[${BOOTSTRAP_OAUTH_APP_CODE}]::varchar[], '{}'::jsonb, ARRAY[]::uuid[], NOW())
      `);
    } catch (err: unknown) {
      // A non-Error throw stringifies to "[object Object]" via String(); JSON.stringify gives an
      // actually readable diagnostic line for whatever the driver threw.
      const message = err instanceof Error ? err.message : JSON.stringify(err);
      console.error('[e2e-crown-jewel] iam_account INSERT error:', message);
      throw err;
    }

    await db.execute(sql`
      INSERT INTO iam_user (id, account_id, name, password, created_at)
      VALUES (${TEST_USER_ID}, ${TEST_ACCOUNT_ID}, 'Crown Jewel E2E Test User', ${passwordHash}, NOW())
    `);

    // Run both seeders to ensure bootstrap data is consistent.
    await iamSeeder.onApplicationBootstrap();
    await oAuthSeeder.onApplicationBootstrap();

    applicationAfterFirstBoot = await readApplication();
    clientAfterFirstBoot = await readClient();
    redirectUri = clientAfterFirstBoot['redirect'] as string;
  }, 60_000);

  afterAll(async () => {
    try {
      if (db) {
        // Remove test-specific rows (leave bootstrap seed rows intact)
        await db.execute(sql`DELETE FROM o_auth_credential WHERE account_id = ${TEST_ACCOUNT_ID}`);
        await db.execute(sql`
          DELETE FROM o_auth_refresh_token WHERE access_token_id IN (
            SELECT id FROM o_auth_access_token WHERE account_id = ${TEST_ACCOUNT_ID}
          )
        `);
        await db.execute(
          sql`DELETE FROM o_auth_access_token WHERE account_id = ${TEST_ACCOUNT_ID}`,
        );
        await db.execute(sql`DELETE FROM o_auth_session WHERE account_id = ${TEST_ACCOUNT_ID}`);
        await db.execute(
          sql`DELETE FROM o_auth_authorization_code WHERE client_id = ${BOOTSTRAP_OAUTH_CLIENT_ID}
              AND account_id = ${TEST_ACCOUNT_ID}`,
        );
        await db.execute(sql`DELETE FROM iam_user WHERE id = ${TEST_USER_ID}`);
        await db.execute(sql`DELETE FROM iam_account WHERE id = ${TEST_ACCOUNT_ID}`);
      }
    } finally {
      delete process.env.OAUTH_STRATEGY;
      delete process.env.APP_CORS_ORIGIN;
      await app?.close();
    }
  });

  // ─── Step 1: the application is a confidential client ─────────────────────

  it('step 1 — aurora is a confidential client that stores the hash of its secret', async () => {
    expect(applicationAfterFirstBoot['token_endpoint_auth_method']).toBe('CLIENT_SECRET_BASIC');
    expect(
      await bcrypt.compare(
        process.env.OAUTH_APPLICATION_SECRET as string,
        applicationAfterFirstBoot['secret'] as string,
      ),
    ).toBe(true);
  });

  // ─── Step 2: the real login flow succeeds with the secret ─────────────────

  it('step 2 — sign-in → authorize → token with Basic authentication returns access_token + refresh_token', async () => {
    const res = await signInAndExchange();

    expect([200, 201]).toContain(res.status);
    expect(res.body).toMatchObject({
      access_token: expect.any(String),
      token_type: 'Bearer',
      expires_in: expect.any(Number),
      refresh_token: expect.any(String),
    });
  }, 30_000);

  // ─── Step 3: second boot (simulated) — seeder must be a no-op ─────────────

  it('step 3 — second boot issues NO DB write (application and client rows unchanged)', async () => {
    // Simulate a second application boot: call OAuth seeder directly.
    await oAuthSeeder.onApplicationBootstrap();

    expect(await readApplication()).toEqual(applicationAfterFirstBoot);
    expect(await readClient()).toEqual(clientAfterFirstBoot);
  }, 30_000);

  // ─── Step 4: the login flow STILL succeeds after second boot ──────────────

  it('step 4 — the login flow still succeeds after second boot', async () => {
    const res = await signInAndExchange();

    expect([200, 201]).toContain(res.status);
    expect(res.body).toMatchObject({
      access_token: expect.any(String),
      token_type: 'Bearer',
      expires_in: expect.any(Number),
    });
  }, 30_000);

  // ─── Step 5: the upgrade of an installation whose aurora is public ────────

  it('step 5 — the upgrade makes a public aurora confidential and changes no other application', async () => {
    const original = await readApplication();
    const otherId = randomUUID();
    const readOther = async (): Promise<Row> => {
      const { rows } = await db.execute<Row>(
        sql`SELECT * FROM o_auth_application WHERE id = ${otherId}`,
      );
      return rows[0];
    };

    try {
      await db.execute(sql`
        UPDATE o_auth_application SET token_endpoint_auth_method = 'NONE', secret = NULL
        WHERE code = ${BOOTSTRAP_OAUTH_APP_CODE}
      `);
      await db.execute(sql`
        INSERT INTO o_auth_application (id, code, name, secret, token_endpoint_auth_method, created_at)
        VALUES (${otherId}, ${`e2e-public-${otherId.slice(0, 8)}`}, 'E2E Public', NULL, 'NONE', NOW())
      `);
      const otherBefore = await readOther();

      await db.execute(sql.raw(readFileSync(UPGRADE_MIGRATION, 'utf8')));
      await initializer.onApplicationBootstrap();

      expect((await readApplication())['token_endpoint_auth_method']).toBe('CLIENT_SECRET_BASIC');
      expect([200, 201]).toContain((await signInAndExchange()).status);
      expect(await readOther()).toEqual(otherBefore);
    } finally {
      await db.execute(sql`DELETE FROM o_auth_application WHERE id = ${otherId}`);
      await db.execute(sql`
        UPDATE o_auth_application
        SET token_endpoint_auth_method = ${original['token_endpoint_auth_method']},
          secret = ${original['secret']}, updated_at = ${original['updated_at']}
        WHERE id = ${original['id']}
      `);
    }
  }, 30_000);
});
