/**
 * Crown-jewel E2E — OAuthBootstrapSeeder idempotency + bcrypt secret hashing (Task 6.1).
 *
 * Proves the complete round-trip for the `add-oauth-application-secret-hashing` change:
 *
 *   1. First boot: seeder creates (or updates to) the OAuthApplication with a BCRYPT-HASHED
 *      secret. The stored value starts with $2b$.
 *   2. Password grant succeeds against the stored hash.
 *   3. Second boot (seeder.onApplicationBootstrap() called again):
 *      bcrypt.compare(plaintext, storedHash) is TRUE → NO write is issued.
 *   4. Stored hash UNCHANGED after second boot.
 *   5. Password grant still succeeds after second boot (idempotency proof).
 *
 * Strategy:
 *  - Bootstrap the full AppModule (real DB, real Sequelize) — seeder runs on app.init().
 *  - Create a self-sufficient test IAM account + user via raw SQL (pre-computed bcrypt hash)
 *    so the test is independent of any pre-existing DB state.
 *  - Call OAuthCreateTokenHandler.main() directly (no HTTP / no throttler).
 *  - Simulate second boot by calling OAuthBootstrapSeeder.onApplicationBootstrap() again.
 *  - Clean up test-specific IAM rows in afterAll.
 *
 * Jest + @Auth ESM limitation: the AuroraHubConsumerAdapter is mocked to avoid
 * the jwks-rsa ESM import that ts-jest cannot transform.
 *
 * Cleanup: test-specific IAM rows are deleted in afterAll; bootstrap seed rows
 * (OAuthApplication + OAuthClient + pivot) are left intact (idempotent by design).
 */

// Mock AuroraHubConsumerAdapter BEFORE any imports (ESM / jwks-rsa blocker).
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
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { AppModule } from '../src/app.module';
import { IamBootstrapSeeder } from '../src/@api/iam/iam-bootstrap.seeder';
import {
  BOOTSTRAP_OAUTH_APP_CODE,
  BOOTSTRAP_OAUTH_APP_SECRET,
  BOOTSTRAP_OAUTH_CLIENT_ID,
  OAuthBootstrapSeeder,
} from '../src/@api/o-auth/o-auth-bootstrap.seeder';
import { OAuthCreateTokenHandler } from '../src/@app/o-auth/flows/application/create-token/o-auth-create-token.handler';

// ---------------------------------------------------------------------------
// Test-specific IAM credentials — inserted via raw SQL; cleaned in afterAll
// ---------------------------------------------------------------------------

const TEST_USER_PASSWORD = 'CrownJewelE2ePass1234!';
const TEST_USER_EMAIL = `e2e-cj-${randomUUID().slice(0, 8)}@test.local`;
const TEST_ACCOUNT_ID = randomUUID();
const TEST_USER_ID = randomUUID();

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Row = Record<string, unknown>;

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe('OAuthBootstrapSeeder — idempotency + bcrypt secret hashing (e2e)', () => {
  let app: INestApplication;
  let iamSeeder: IamBootstrapSeeder;
  let oAuthSeeder: OAuthBootstrapSeeder;
  let tokenHandler: OAuthCreateTokenHandler;
  let seq: Sequelize;

  // The hash stored after the first observed boot.
  let hashAfterFirstBoot: string;

  beforeAll(async () => {
    // local-provider enables JWT signing (OAUTH_STRATEGY=none disables it).
    // AuroraHubConsumerAdapter is mocked to avoid the jwks-rsa ESM issue.
    process.env.OAUTH_STRATEGY = 'local-provider';

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    // init() triggers OnApplicationBootstrap — the seeder runs here (first boot).
    await app.init();

    iamSeeder = moduleRef.get(IamBootstrapSeeder, { strict: false });
    oAuthSeeder = moduleRef.get(OAuthBootstrapSeeder, { strict: false });
    tokenHandler = moduleRef.get(OAuthCreateTokenHandler, { strict: false });
    seq = moduleRef.get(Sequelize, { strict: false });

    // ── Create a fresh test IAM account + user via raw SQL ────────────────
    // Raw SQL is the most reliable way to create test data without depending
    // on Aurora's handler/service scaffolding. The password is bcrypt-hashed
    // manually to match what @ApplySchema would produce.
    const passwordHash = await bcrypt.hash(TEST_USER_PASSWORD, 10);

    // d_application_codes is varchar[], d_permissions is jsonb, d_tenants is uuid[]
    try {
      await seq.query(
        `INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
         VALUES (:id, 'USER', :email, :username, true, :clientId, ARRAY[:appCode]::varchar[], '{}'::jsonb, ARRAY[]::uuid[], NOW())`,
        {
          replacements: {
            id: TEST_ACCOUNT_ID,
            email: TEST_USER_EMAIL,
            username: TEST_USER_EMAIL,
            clientId: BOOTSTRAP_OAUTH_CLIENT_ID,
            appCode: BOOTSTRAP_OAUTH_APP_CODE,
          },
        },
      );
    } catch (err: unknown) {
      const e = err as Error & { original?: { message?: string } };
      console.error('[e2e-crown-jewel] iam_account INSERT error:', e.message, e.original?.message);
      throw err;
    }

    await seq.query(
      `INSERT INTO iam_user (id, account_id, name, password, is_two_factor_authentication_enabled, created_at)
       VALUES (:id, :accountId, :name, :password, false, NOW())`,
      {
        replacements: {
          id: TEST_USER_ID,
          accountId: TEST_ACCOUNT_ID,
          name: 'Crown Jewel E2E Test User',
          password: passwordHash,
        },
      },
    );

    // Run both seeders to ensure bootstrap data is consistent.
    await iamSeeder.onApplicationBootstrap();
    await oAuthSeeder.onApplicationBootstrap();

    // No warmup call needed. The warmup previously worked around a bug in
    // IamAccountLoaderAdapter.loadById(): when refreshPermissions triggered a
    // dPermissions update, the return path spread `{ ...account, dPermissions }` over
    // a Sequelize model instance whose column values (including `id`) live in
    // `dataValues` getters, not enumerable own properties. The spread silently lost
    // `id`, causing `OAuthCredential.accountId cannot be null` on the first grant.
    // Fixed: JSON.parse(JSON.stringify(account)) materialises all getter-backed
    // values into a real plain object before the override is applied.
  }, 60_000);

  afterAll(async () => {
    if (seq) {
      // Remove test-specific IAM rows (leave bootstrap seed rows intact)
      await seq.query(`DELETE FROM iam_user WHERE id = :id`, {
        replacements: { id: TEST_USER_ID },
      });
      await seq.query(`DELETE FROM iam_account WHERE id = :id`, {
        replacements: { id: TEST_ACCOUNT_ID },
      });
    }
    delete process.env.OAUTH_STRATEGY;
    await app?.close();
  });

  // ─── Step 1: verify the secret was stored as a bcrypt hash ────────────────

  it('step 1 — stored secret begins with $2b$ (bcrypt prefix)', async () => {
    const rows = await seq.query<Row>(
      `SELECT secret FROM o_auth_application WHERE code = :code LIMIT 1`,
      { replacements: { code: BOOTSTRAP_OAUTH_APP_CODE }, type: QueryTypes.SELECT },
    );

    expect(rows).toHaveLength(1);
    const secret = rows[0]['secret'] as string;
    expect(secret).toMatch(/^\$2[aby]\$/);

    // Persist for step 3 comparison.
    hashAfterFirstBoot = secret;
  });

  // ─── Step 2: password grant succeeds with the plaintext constant ──────────

  it('step 2 — password grant with configured plaintext returns access_token + refresh_token', async () => {
    const result = await tokenHandler.main({
      grantType: 'PASSWORD',
      clientId: BOOTSTRAP_OAUTH_APP_CODE,
      clientSecret: BOOTSTRAP_OAUTH_APP_SECRET,
      username: TEST_USER_EMAIL,
      password: TEST_USER_PASSWORD,
      ipAddress: '127.0.0.1',
      userAgent: 'e2e-crown-jewel/1.0',
    });

    expect(result).toMatchObject({
      access_token: expect.any(String),
      token_type: 'Bearer',
      expires_in: expect.any(Number),
      refresh_token: expect.any(String),
    });
    expect(result.access_token.length).toBeGreaterThan(0);
  }, 30_000);

  // ─── Step 3: second boot (simulated) — seeder must be a no-op ─────────────

  it('step 3 — second boot issues NO DB write (idempotency: stored hash unchanged)', async () => {
    // Simulate a second application boot: call OAuth seeder directly.
    await oAuthSeeder.onApplicationBootstrap();

    const rows = await seq.query<Row>(
      `SELECT secret FROM o_auth_application WHERE code = :code LIMIT 1`,
      { replacements: { code: BOOTSTRAP_OAUTH_APP_CODE }, type: QueryTypes.SELECT },
    );

    expect(rows).toHaveLength(1);
    const hashAfterSecondBoot = rows[0]['secret'] as string;

    // The hash must be IDENTICAL — seeder must NOT have written a new hash.
    expect(hashAfterSecondBoot).toBe(hashAfterFirstBoot);
  }, 30_000);

  // ─── Step 4: password grant STILL succeeds after second boot ──────────────

  it('step 4 — password grant still succeeds after second boot (hash not rotated)', async () => {
    const result = await tokenHandler.main({
      grantType: 'PASSWORD',
      clientId: BOOTSTRAP_OAUTH_APP_CODE,
      clientSecret: BOOTSTRAP_OAUTH_APP_SECRET,
      username: TEST_USER_EMAIL,
      password: TEST_USER_PASSWORD,
      ipAddress: '127.0.0.1',
      userAgent: 'e2e-crown-jewel/1.0',
    });

    expect(result).toMatchObject({
      access_token: expect.any(String),
      token_type: 'Bearer',
      expires_in: expect.any(Number),
    });
  }, 30_000);
});
