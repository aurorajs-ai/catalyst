/**
 * E2E — no token value on any read surface (`oauth-token-confidentiality`).
 *
 * Neither `OAuthAccessToken` nor `OAuthRefreshToken` stores a token value any more (the access JWT
 * is never persisted, the refresh token only as its SHA-256 digest in `tokenHash`), so no read
 * path can return a usable credential. This suite proves it end to end through a fully-booted
 * `AppModule`, a real database and the real GraphQL resolvers:
 *
 *   - A caller holding `oAuth.accessToken.get`/`oAuth.refreshToken.get` who reads the tokens of a
 *     DIFFERENT account gets the rows, and the only token-derived field is the `tokenHash` digest.
 *   - The relation sub-selection in BOTH directions carries no token value either.
 *   - Selecting a `token` field is rejected by GraphQL validation: the field does not exist.
 *
 * Strategy: same fully-booted AppModule + ephemeral RSA keypair + real Drizzle pattern as
 * `impersonate-token-guarded-transports.e2e-spec.ts`. Access-token/refresh-token FKs to
 * `iam_account` and to each other are `avoidConstraint: true` in the YAML, so this suite's rows
 * never risk orphaning a shared table and need no real `OAuthClient`.
 */

import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createHash, generateKeyPairSync, randomUUID } from 'node:crypto';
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

const ACCESS_TOKEN_GET_PERMISSION = 'oAuth.accessToken.get';
const REFRESH_TOKEN_GET_PERMISSION = 'oAuth.refreshToken.get';

describe('token confidentiality — access-token and refresh-token surfaces (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const READER_ID = randomUUID(); // the auditor account — never owns the tokens it reads
  const OWNER_ID = randomUUID(); // the account whose tokens are read by someone else
  const ACCESS_TOKEN_ID = randomUUID();
  const REFRESH_TOKEN_ID = randomUUID();
  const AUTH_CODE_ID = randomUUID();
  // 64 lowercase hex characters, the shape of a SHA-256 digest; the suite never needs the preimage.
  const TOKEN_HASH = createHash('sha256').update(`e2e-token-masking-${randomUUID()}`).digest('hex');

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
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    await insertAccount(READER_ID, [ACCESS_TOKEN_GET_PERMISSION, REFRESH_TOKEN_GET_PERMISSION]);
    await insertAccount(OWNER_ID, []);

    // Real rows, paired, written directly — clientId/accessTokenId FKs are avoidConstraint: true
    // in the YAML, so no real OAuthClient row is needed.
    await db.execute(sql`
      INSERT INTO o_auth_access_token (id, client_id, account_id, is_revoked, created_at)
      VALUES (${ACCESS_TOKEN_ID}, ${randomUUID()}, ${OWNER_ID}, false, NOW())
    `);
    // authorization_code_id is a real foreign key: the refresh row needs its code row.
    await db.execute(sql`
      INSERT INTO o_auth_authorization_code (id, code, client_id, account_id, redirect_uri, expires_at, is_used, created_at)
      VALUES (${AUTH_CODE_ID}, ${`e2e-code-${AUTH_CODE_ID}`}, ${randomUUID()}, ${OWNER_ID}, 'https://example.test/cb', NOW() + INTERVAL '1 hour', true, NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_refresh_token (id, access_token_id, token_hash, authorization_code_id, is_revoked, created_at)
      VALUES (${REFRESH_TOKEN_ID}, ${ACCESS_TOKEN_ID}, ${TOKEN_HASH}, ${AUTH_CODE_ID}, false, NOW())
    `);

    readerToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: READER_ID })).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      await db.execute(sql`DELETE FROM o_auth_refresh_token WHERE id = ${REFRESH_TOKEN_ID}`);
      await db.execute(sql`DELETE FROM o_auth_authorization_code WHERE id = ${AUTH_CODE_ID}`);
      await db.execute(sql`DELETE FROM o_auth_access_token WHERE id = ${ACCESS_TOKEN_ID}`);
      await db.execute(sql`DELETE FROM iam_account WHERE id IN (${READER_ID}, ${OWNER_ID})`);
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  it('oAuthGetAccessTokens: returns the row and a nested refreshToken that carries only the digest', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      oAuthGetAccessTokens(query: $query) {
        id
        accountId
        isRevoked
        refreshToken { id tokenHash }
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

    expect(res.body.errors).toBeUndefined();

    const rows = res.body.data.oAuthGetAccessTokens as Array<Record<string, unknown>>;
    expect(rows).toHaveLength(1);
    const [row] = rows;

    expect(row).toMatchObject({ id: ACCESS_TOKEN_ID, accountId: OWNER_ID });
    // The access row has no token-derived field at all; the paired refresh row exposes the digest only.
    expect(Object.keys(row).sort()).toEqual(['accountId', 'id', 'isRevoked', 'refreshToken']);
    expect(row.refreshToken).toEqual({ id: REFRESH_TOKEN_ID, tokenHash: TOKEN_HASH });
  });

  // `oAuthGetRefreshTokens` was retired (nothing consumed it); `oAuthPaginateRefreshTokens` is the
  // remaining read surface of the refresh-token rows. Its `rows` is a JSON scalar, so the whole
  // row (and the eager-loaded relation) is compared instead of a field selection.
  it('oAuthPaginateRefreshTokens: returns the row and a nested accessToken that carries no token value', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      oAuthPaginateRefreshTokens(query: $query) { total count rows }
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

    const rows = res.body.data.oAuthPaginateRefreshTokens.rows as Array<Record<string, unknown>>;
    expect(rows).toHaveLength(1);
    const [row] = rows;

    expect(row).toMatchObject({ id: REFRESH_TOKEN_ID, tokenHash: TOKEN_HASH });
    expect(row).not.toHaveProperty('token');
    expect(row.accessToken).toMatchObject({ id: ACCESS_TOKEN_ID, accountId: OWNER_ID });
    expect(row.accessToken).not.toHaveProperty('token');
  });

  it.each([
    ['oAuthGetAccessTokens', 'token'],
    ['oAuthGetAccessTokens', 'refreshToken { token }'],
  ])(
    '%s: selecting `%s` is rejected because the field does not exist',
    async (operation, selection) => {
      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${readerToken}`)
        .set('Content-Type', 'application/json')
        .send({ query: `query { ${operation} { id ${selection} } }` });

      expect(res.body.errors?.[0]?.message).toMatch(/Cannot query field "token"/);
      expect(res.body.data).toBeUndefined();
    },
  );
});
