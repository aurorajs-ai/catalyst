/**
 * E2E — the GraphQL API does not offer create or update of an authorization code (T-353).
 *
 * Only the `/authorize` flow may create a code, and a consumed code must never be reopened.
 * `oAuthCreateAuthorizationCode` let any holder of `oAuth.authorizationCode.create` mint a code
 * for any account; `oAuthUpdateAuthorizationCodeById` could flip `isUsed` back to false or extend
 * `expiresAt`. Both are now excluded in the `api` layer of the YAML, so the fields must not exist
 * in the schema: GraphQL rejects them at validation time, before any guard or handler runs.
 *
 * The caller below HAS both permissions, so a rejection cannot be explained by a 403: the only
 * thing that stops the request is the missing field. Re-enabling either mutation makes this
 * suite fail (the request succeeds and the row is created / reopened).
 *
 * Strategy: full AppModule (real DB), ephemeral RSA keypair, same pattern as
 * `impersonate-token-guarded-transports.e2e-spec.ts`. Random ids per run, full cleanup.
 *
 * @rule BR-OAUTH-AUTHCODE-007 — only `/authorize` issues a code; the API neither creates nor modifies it.
 */

import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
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
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

type Row = Record<string, unknown>;

describe('authorization-code — API surface (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let tmpKeysDir: string;

  const CALLER_ID = randomUUID();
  const VICTIM_ID = randomUUID();
  const USED_CODE_ID = randomUUID();
  const FORGED_CODE = `e2e-forged-${randomUUID()}`.slice(0, 64);
  const USED_CODE = `e2e-used-${randomUUID()}`.slice(0, 64);

  let callerToken: string;

  const insertAccount = async (id: string, permissions: string[]) => {
    const dPermissions = JSON.stringify({ all: permissions });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, 'USER', ${`e2e-authcode-${id}@test.local`}, ${`e2e-authcode-${id}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
  };

  const rows = async (query: ReturnType<typeof sql>): Promise<Row[]> => {
    const result = await db.execute(query);
    // execute() is also typed for multi-statement SQL, which returns one result per statement.
    if (Array.isArray(result)) throw new Error('rows() expects a single-statement query');
    return result.rows as Row[];
  };

  const graphql = (query: string, variables: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${callerToken}`)
      .set('Content-Type', 'application/json')
      .send({ query, variables });

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-authcode-keys-'));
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
    const jwtSigner: IJwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    // The caller holds BOTH permissions: only the missing schema field can stop the request.
    await insertAccount(CALLER_ID, [
      'oAuth.authorizationCode.create',
      'oAuth.authorizationCode.update',
    ]);
    await insertAccount(VICTIM_ID, []);
    callerToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: CALLER_ID })).token;

    // A code already consumed by the /authorize + token flow.
    await db.execute(sql`
      INSERT INTO o_auth_authorization_code
        (id, code, client_id, account_id, redirect_uri, expires_at, is_used, created_at)
      VALUES (
        ${USED_CODE_ID}, ${USED_CODE}, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ${VICTIM_ID},
        'https://example.test/cb', NOW() - INTERVAL '1 hour', true, NOW()
      )
    `);
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      await db.execute(sql`
        DELETE FROM o_auth_authorization_code WHERE id = ${USED_CODE_ID} OR code = ${FORGED_CODE}
      `);
      await db.execute(sql`DELETE FROM iam_account WHERE id IN (${CALLER_ID}, ${VICTIM_ID})`);
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  it('does not offer oAuthCreateAuthorizationCode: no code can be minted for another account', async () => {
    const res = await graphql(
      `
        mutation ($payload: OAuthCreateAuthorizationCodeInput!) {
          oAuthCreateAuthorizationCode(payload: $payload) {
            id
          }
        }
      `,
      {
        payload: {
          id: randomUUID(),
          code: FORGED_CODE,
          clientId: BOOTSTRAP_OAUTH_CLIENT_ID,
          accountId: VICTIM_ID,
          redirectUri: 'https://attacker.test/cb',
          codeChallenge: 'attacker-chosen-challenge',
          codeChallengeMethod: 'S256',
          expiresAt: new Date(Date.now() + 60_000).toISOString(),
          isUsed: false,
        },
      },
    );

    expect(res.body.data?.oAuthCreateAuthorizationCode).toBeFalsy();
    expect(res.body.errors?.[0]?.extensions?.code).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(res.body.errors?.[0]?.message).toContain(
      'Cannot query field "oAuthCreateAuthorizationCode" on type "Mutation"',
    );

    const created = await rows(
      sql`SELECT id FROM o_auth_authorization_code WHERE code = ${FORGED_CODE}`,
    );
    expect(created).toHaveLength(0);
  });

  it('does not offer oAuthUpdateAuthorizationCodeById: a used code cannot be reopened', async () => {
    const res = await graphql(
      `
        mutation ($payload: OAuthUpdateAuthorizationCodeByIdInput!) {
          oAuthUpdateAuthorizationCodeById(payload: $payload) {
            id
          }
        }
      `,
      {
        payload: {
          id: USED_CODE_ID,
          isUsed: false,
          expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
        },
      },
    );

    expect(res.body.data?.oAuthUpdateAuthorizationCodeById).toBeFalsy();
    expect(res.body.errors?.[0]?.extensions?.code).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(res.body.errors?.[0]?.message).toContain(
      'Cannot query field "oAuthUpdateAuthorizationCodeById" on type "Mutation"',
    );

    const [row] = await rows(
      sql`SELECT is_used, expires_at < NOW() AS expired FROM o_auth_authorization_code WHERE id = ${USED_CODE_ID}`,
    );
    expect(row.is_used).toBe(true);
    expect(row.expired).toBe(true);
  });
});
