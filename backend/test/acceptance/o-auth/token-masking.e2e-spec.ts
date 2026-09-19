/**
 * E2E — token masking (mask-oauth-token-columns, Task 8.1).
 *
 * Proves the confidentiality guarantee `oauth-token-confidentiality` end to end, through the
 * REAL `@Format` pipeline (a fully-booted `AppModule`, real DB, real GraphQL resolver) — never a
 * mock of the masking mechanism itself:
 *
 *   - A caller holding `oAuth.accessToken.get`/`oAuth.refreshToken.get` who reads tokens
 *     belonging to a DIFFERENT account gets every other field but no usable `token` value.
 *   - The masking recurses through the one-to-one relation in BOTH directions
 *     (`accessToken.refreshToken.token` and `refreshToken.accessToken.token`).
 *   - The response carries NO GraphQL error — proves the output field's nullable declaration
 *     (task 4) actually prevents the non-null-violation availability defect design D4 warns
 *     about; a field still declared `GraphQLString!` would null the whole record instead.
 *
 * Anti-tautology gate (design D9): this test was run once against the ORIGINAL `type: text`
 * schema and FAILED (`token` came back as the raw string, not null) before the YAML/regen change
 * landed — see the task 8.1 checkbox in tasks.md for the manual revert-and-rerun evidence. That
 * proves this assertion is not a tautology; it depends on the real masking pipeline.
 *
 * Strategy: same fully-booted AppModule + ephemeral RSA keypair + real Drizzle pattern as
 * `impersonate-token-guarded-transports.e2e-spec.ts` and
 * `oauth-bootstrap-seeder-idempotency.e2e-spec.ts`. Access-token/refresh-token FKs to
 * `iam_account` and to each other are `avoidConstraint: true` in the YAML, so this suite's rows
 * never risk orphaning a shared table and need no real `OAuthClient`.
 *
 * Jest + @Auth ESM limitation: `AuroraHubConsumerAdapter` is mocked BEFORE any import to avoid
 * the jwks-rsa ESM chain ts-jest cannot transform (same mock every full-AppModule e2e uses).
 */

// Mock AuroraHubConsumerAdapter BEFORE any imports (ESM / jwks-rsa blocker).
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

import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
import { OAuthDrizzleAccessTokenRepository } from '@app/o-auth/access-token/index.js';
// Deep import (NOT the '@aurora/modules' barrel) — see the ESM note above.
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
import type { App } from 'supertest/types';
import { AppModule } from '../../../src/app.module.js';

const ACCESS_TOKEN_GET_PERMISSION = 'oAuth.accessToken.get';
const REFRESH_TOKEN_GET_PERMISSION = 'oAuth.refreshToken.get';

describe('token masking — access-token and refresh-token surfaces (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let accessTokenRepo: OAuthDrizzleAccessTokenRepository;
  let tmpKeysDir: string;

  const READER_ID = randomUUID(); // the auditor account — never owns the tokens it reads
  const OWNER_ID = randomUUID(); // the account whose tokens are read by someone else
  const ACCESS_TOKEN_ID = randomUUID();
  const REFRESH_TOKEN_ID = randomUUID();
  const RAW_ACCESS_TOKEN_VALUE = `raw-access-token-secret-${randomUUID()}`;
  const RAW_REFRESH_TOKEN_VALUE = `raw-refresh-token-secret-${randomUUID()}`;

  let readerToken: string;

  const insertAccount = async (id: string, permissions: string[]) => {
    const dPermissions = JSON.stringify({ all: permissions });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, 'USER', ${`e2e-token-masking-${id}@test.local`}, ${`e2e-token-masking-${id}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // Ephemeral RSA keypair — this suite's own, never the dev environment's `.keys/`.
    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-token-masking-keys-'));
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
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });
    accessTokenRepo = moduleRef.get(OAuthDrizzleAccessTokenRepository);

    await insertAccount(READER_ID, [ACCESS_TOKEN_GET_PERMISSION, REFRESH_TOKEN_GET_PERMISSION]);
    await insertAccount(OWNER_ID, []);

    // Real rows, paired, written directly — clientId/accessTokenId FKs are avoidConstraint: true
    // in the YAML, so no real OAuthClient row is needed.
    await db.execute(sql`
      INSERT INTO o_auth_access_token (id, client_id, account_id, token, name, is_revoked, created_at)
      VALUES (${ACCESS_TOKEN_ID}, ${randomUUID()}, ${OWNER_ID}, ${RAW_ACCESS_TOKEN_VALUE}, 'e2e fixture', false, NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_refresh_token (id, access_token_id, token, is_revoked, created_at)
      VALUES (${REFRESH_TOKEN_ID}, ${ACCESS_TOKEN_ID}, ${RAW_REFRESH_TOKEN_VALUE}, false, NOW())
    `);

    readerToken = (await jwtSigner.signAccess({ aci: READER_ID })).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await db.execute(sql`DELETE FROM o_auth_refresh_token WHERE id = ${REFRESH_TOKEN_ID}`);
      await db.execute(sql`DELETE FROM o_auth_access_token WHERE id = ${ACCESS_TOKEN_ID}`);
      await db.execute(sql`DELETE FROM iam_account WHERE id IN (${READER_ID}, ${OWNER_ID})`);
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  it('oAuthGetAccessTokens: masks the own token AND the nested refreshToken.token, no GraphQL error', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      oAuthGetAccessTokens(query: $query) {
        id
        accountId
        token
        name
        isRevoked
        refreshToken { id token }
      }
    }`;

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .send({
        query: QUERY,
        variables: {
          query: {
            where: { id: { eq: ACCESS_TOKEN_ID } },
            relations: { refreshToken: true },
          },
        },
      })
      .expect(200);

    // No error: the nullable output field (task 4) tolerates the masked value instead of
    // nulling the whole record with a non-null violation.
    expect(res.body.errors).toBeUndefined();

    const rows = res.body.data.oAuthGetAccessTokens as Array<Record<string, unknown>>;
    expect(rows).toHaveLength(1);
    const [row] = rows;

    // Sibling fields survive intact — this is a READER on someone else's tokens, not a
    // record wiped by an error.
    expect(row).toMatchObject({ id: ACCESS_TOKEN_ID, accountId: OWNER_ID, name: 'e2e fixture' });

    // The confidentiality guarantee itself: no usable token value, own or nested.
    expect(row.token).toBeNull();
    expect((row.refreshToken as { id: string; token: unknown }).id).toBe(REFRESH_TOKEN_ID);
    expect((row.refreshToken as { token: unknown }).token).toBeNull();
  });

  it('oAuthGetRefreshTokens: masks the own token AND the nested accessToken.token, no GraphQL error', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      oAuthGetRefreshTokens(query: $query) {
        id
        token
        isRevoked
        accessToken { id token accountId }
      }
    }`;

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .send({
        query: QUERY,
        variables: {
          query: {
            where: { id: { eq: REFRESH_TOKEN_ID } },
            relations: { accessToken: true },
          },
        },
      })
      .expect(200);

    expect(res.body.errors).toBeUndefined();

    const rows = res.body.data.oAuthGetRefreshTokens as Array<Record<string, unknown>>;
    expect(rows).toHaveLength(1);
    const [row] = rows;

    expect(row).toMatchObject({ id: REFRESH_TOKEN_ID });
    expect(row.token).toBeNull();
    expect((row.accessToken as { id: string; token: unknown; accountId: string }).id).toBe(
      ACCESS_TOKEN_ID,
    );
    expect((row.accessToken as { token: unknown }).token).toBeNull();
    expect((row.accessToken as { accountId: string }).accountId).toBe(OWNER_ID);
  });

  it('server-side repository read still observes the raw stored value (masking is a read-formatting concern, not a storage concern)', async () => {
    // Routed through the real repository (not raw SQL): this is the exact code path the refresh
    // and revoke flows depend on — a repository call never passes through `@Format`, so it must
    // still see the raw value even though the same row is masked on every typed API read above.
    const row = await accessTokenRepo.find({
      queryStatement: { where: { id: { eq: ACCESS_TOKEN_ID } } },
    });

    expect(row?.token).toBe(RAW_ACCESS_TOKEN_VALUE);
  });
});
