/**
 * E2E — impersonate-token flow, guarded transports (Task Group 6, add-account-impersonation).
 *
 * Covers what a unit test with a faked `ExecutionContext` cannot: the guard/permission
 * behavior of `OAuthCreateImpersonateTokenController` and `OAuthCreateImpersonateTokenResolver`
 * as NestJS's own request pipeline actually wires it, via a REAL, fully-booted `AppModule`
 * (real DB, real Drizzle, real RS256 signing) driven with `supertest`.
 *
 * The three anti-escalation vetoes (V1/V2/V3) and the not-found/inactive/no-client refusal are
 * ALREADY unit-tested against the composite handler directly (phase 4) — this suite does not
 * re-test them. It proves exactly what design D10 assigns to e2e: no token → 401; authenticated
 * without the permission → 403; with the permission → 200 with an access-token-only response
 * whose JWT carries the standard claims including `act.sub`; and exactly one `o_auth_credential` audit row.
 * Both REST (`POST /api/o-auth/impersonate`) and GraphQL (`oAuthCreateImpersonateToken`)
 * transports are exercised to prove they produce identical outcomes.
 *
 * Strategy:
 *  - Bootstrap the full AppModule (real DB, real Drizzle) — same pattern as
 *    `oauth-bootstrap-seeder-idempotency.e2e-spec.ts` / `hub-per-app-access.e2e-spec.ts`.
 *  - `OAUTH_STRATEGY=local-provider` with an ephemeral RSA keypair (this test's own, never the
 *    dev environment's `.keys/`) so `JwtSignerAdapter`/`LocalProviderAdapter` sign and verify
 *    real RS256 tokens — same trick as `custom-field-permissions.e2e-spec.ts`.
 *  - Real `iam_account` fixtures via raw SQL (dPermissions seeded directly), reusing the
 *    bootstrap `OAuthClient` id so `AuthenticatedAccount.clientId` resolves to something real.
 *    `o_auth_credential`/`o_auth_access_token` FKs to `iam_account` are `avoidConstraint: true`
 *    in the YAML (no DB-level FK), so this suite's rows never risk orphaning a shared table.
 *  - Self-sufficient: random ids per run; full cleanup in afterAll.
 */

import {
  BOOTSTRAP_OAUTH_APP_CODE,
  BOOTSTRAP_OAUTH_CLIENT_ID,
} from '@api/o-auth/o-auth-bootstrap.seeder.js';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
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
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

const IMPERSONALIZE_PERMISSION = 'oAuth.credential.impersonalize';
const CREDENTIAL_GET_PERMISSION = 'oAuth.credential.get';

type Row = Record<string, unknown>;

describe('impersonate-token — guarded transports (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const REQUESTER_ID = randomUUID();
  const NO_PERMISSION_ID = randomUUID();
  const TARGET_ID_REST = randomUUID();
  const TARGET_ID_GRAPHQL = randomUUID();

  let requesterToken: string;
  let noPermissionToken: string;

  const insertAccount = async (id: string, permissions: string[]) => {
    const dPermissions = JSON.stringify({ all: permissions });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, 'USER', ${`e2e-impersonate-${id}@test.local`}, ${`e2e-impersonate-${id}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // Ephemeral RSA keypair — THIS suite's own, never the dev environment's `.keys/`.
    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-impersonate-keys-'));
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

    // Real iam_account fixtures — dPermissions seeded directly via raw SQL. REQUESTER also holds
    // oAuth.credential.get so it can double as the "auditor" reading the log back in the
    // read-side assertion below (plausible in practice: the same admin who can impersonate can
    // typically also review the audit trail).
    await insertAccount(REQUESTER_ID, [IMPERSONALIZE_PERMISSION, CREDENTIAL_GET_PERMISSION]);
    await insertAccount(NO_PERMISSION_ID, []);
    await insertAccount(TARGET_ID_REST, []);
    await insertAccount(TARGET_ID_GRAPHQL, []);

    requesterToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: REQUESTER_ID }))
      .token;
    noPermissionToken = (
      await createAccessTokenFixture(db, jwtSigner, { accountId: NO_PERMISSION_ID })
    ).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      await db.execute(
        sql`DELETE FROM o_auth_credential WHERE impersonator_account_id = ${REQUESTER_ID}`,
      );
      await db.execute(sql`
        DELETE FROM o_auth_access_token
        WHERE account_id IN (${TARGET_ID_REST}, ${TARGET_ID_GRAPHQL})
      `);
      await db.execute(sql`
        DELETE FROM iam_account
        WHERE id IN (${REQUESTER_ID}, ${NO_PERMISSION_ID}, ${TARGET_ID_REST}, ${TARGET_ID_GRAPHQL})
      `);
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  const decodeJwtPayload = (token: string): Record<string, unknown> =>
    JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf-8')) as Record<
      string,
      unknown
    >;

  // ─── REST transport ─────────────────────────────────────────────────────────

  describe('POST /api/o-auth/impersonate', () => {
    it('rejects an unauthenticated request with 401', async () => {
      await request(app.getHttpServer())
        .post('/o-auth/impersonate')
        // Explicit Content-Type, bypassing superagent's implicit `.type('json')` shorthand lookup.
        .set('Content-Type', 'application/json')
        .send({ targetAccountId: TARGET_ID_REST })
        .expect(401);
    });

    it('rejects an authenticated request without the permission with 403', async () => {
      const res = await request(app.getHttpServer())
        .post('/o-auth/impersonate')
        .set('Authorization', `Bearer ${noPermissionToken}`)
        .set('Content-Type', 'application/json')
        .send({ targetAccountId: TARGET_ID_REST })
        .expect(401); // AuthorizationPermissionsGuard's UnauthorizedException carries 403 in the body
      expect(res.body.statusCode).toBe(403);
    });

    it('issues an access-token-only credential with the standard claims including act.sub, and writes one audit row', async () => {
      const res = await request(app.getHttpServer())
        .post('/o-auth/impersonate')
        .set('Authorization', `Bearer ${requesterToken}`)
        .set('Content-Type', 'application/json')
        .send({ targetAccountId: TARGET_ID_REST })
        // S2 fix (judgment day, round 1): the controller now declares @HttpCode(HttpStatus.OK) —
        // 201 was NestJS's default for a bare @Post with no explicit @HttpCode, but it contradicted
        // this flow's own delta spec scenario, which requires 200.
        .expect(200);

      // RFC 6749 §5.1 body on REST; the GraphQL mutation keeps camelCase.
      expect(res.body).toEqual({
        access_token: expect.any(String),
        token_type: 'Bearer',
        expires_in: expect.any(Number),
      });
      expect(res.body).not.toHaveProperty('refresh_token');

      const payload = decodeJwtPayload(res.body.access_token);
      expect(Object.keys(payload).sort()).toEqual([
        'act',
        'aud',
        'client_id',
        'exp',
        'iat',
        'iss',
        'jti',
        'sub',
      ]);
      expect(payload.sub).toBe(TARGET_ID_REST);
      expect(payload.act).toEqual({ sub: REQUESTER_ID });
      // No client authentication on impersonation: `aud` is inherited from the operator's token.
      expect(payload.aud).toBe(BOOTSTRAP_OAUTH_APP_CODE);
      expect(payload.client_id).toBe(BOOTSTRAP_OAUTH_APP_CODE);

      const { rows } = await db.execute<Row>(sql`
        SELECT grant_type, account_id, impersonator_account_id, refresh_token_id
        FROM o_auth_credential
        WHERE account_id = ${TARGET_ID_REST} AND impersonator_account_id = ${REQUESTER_ID}
      `);
      expect(rows).toHaveLength(1);
      expect(rows[0].grant_type).toBe('IMPERSONATION');
      expect(rows[0].refresh_token_id).toBeNull();
    });

    // F9 (security review, gate 12.2): the controller took `@Body('targetAccountId')` with no
    // validation at all — a malformed value flowed straight into `accountLoader.loadById`, which
    // queries Postgres with `WHERE id = '<value>'` on a `uuid` column: an invalid UUID literal
    // is a raw, unhandled DB exception (500), not a client-input error (400).
    it('F9 — rejects a malformed targetAccountId with 400, not 500', async () => {
      const res = await request(app.getHttpServer())
        .post('/o-auth/impersonate')
        .set('Authorization', `Bearer ${requesterToken}`)
        .set('Content-Type', 'application/json')
        .send({ targetAccountId: 'not-a-uuid' })
        .expect(400);

      expect(res.body.statusCode).toBe(400);
    });

    it('F9 — rejects a missing targetAccountId with 400, not 500', async () => {
      const res = await request(app.getHttpServer())
        .post('/o-auth/impersonate')
        .set('Authorization', `Bearer ${requesterToken}`)
        .set('Content-Type', 'application/json')
        .send({})
        .expect(400);

      expect(res.body.statusCode).toBe(400);
    });
  });

  // ─── GraphQL transport ──────────────────────────────────────────────────────

  describe('mutation oAuthCreateImpersonateToken', () => {
    const MUTATION = `mutation ($payload: OAuthCreateImpersonateTokenInput!) {
      oAuthCreateImpersonateToken(payload: $payload) {
        accessToken
        tokenType
        expiresIn
      }
    }`;

    it('rejects an unauthenticated request with 401 (GraphQL error, no data)', async () => {
      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Content-Type', 'application/json')
        .send({ query: MUTATION, variables: { payload: { targetAccountId: TARGET_ID_GRAPHQL } } })
        .expect(200); // GraphQL transport: errors travel in the body, HTTP status stays 200

      expect(res.body.data?.oAuthCreateImpersonateToken).toBeFalsy();
      expect(res.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(401);
    });

    it('rejects an authenticated request without the permission (403 in the GraphQL error)', async () => {
      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${noPermissionToken}`)
        .set('Content-Type', 'application/json')
        .send({ query: MUTATION, variables: { payload: { targetAccountId: TARGET_ID_GRAPHQL } } })
        .expect(200);

      expect(res.body.data?.oAuthCreateImpersonateToken).toBeFalsy();
      expect(res.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(403);
    });

    // S1 (judgment day, round 1) — GraphQL validation parity with the REST F9 fix above. Before
    // this fix, `payload.targetAccountId` passed straight through to the loader with no
    // validation; a malformed id reached Postgres as `WHERE id = '<value>'` on a `uuid` column,
    // raised 22P02 invalid-uuid, and the handler's bare `catch` around the strict permission
    // load (F3, fail-closed) reported it as 503 impersonation_permission_refresh_failed instead
    // of the 400 a client-input error deserves.
    it('S1 — rejects a malformed targetAccountId with 400, not 503', async () => {
      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${requesterToken}`)
        .set('Content-Type', 'application/json')
        .send({ query: MUTATION, variables: { payload: { targetAccountId: 'not-a-uuid' } } })
        .expect(200);

      expect(res.body.data?.oAuthCreateImpersonateToken).toBeFalsy();
      expect(res.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(400);
    });

    it('issues an access-token-only credential with the standard claims including act.sub, and writes one audit row — identical outcome to REST', async () => {
      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${requesterToken}`)
        .set('Content-Type', 'application/json')
        .send({ query: MUTATION, variables: { payload: { targetAccountId: TARGET_ID_GRAPHQL } } })
        .expect(200);

      expect(res.body.errors).toBeUndefined();
      const result = res.body.data.oAuthCreateImpersonateToken;
      expect(result).toEqual({
        accessToken: expect.any(String),
        tokenType: 'Bearer',
        expiresIn: expect.any(Number),
      });

      const payload = decodeJwtPayload(result.accessToken);
      expect(Object.keys(payload).sort()).toEqual([
        'act',
        'aud',
        'client_id',
        'exp',
        'iat',
        'iss',
        'jti',
        'sub',
      ]);
      expect(payload.sub).toBe(TARGET_ID_GRAPHQL);
      expect(payload.act).toEqual({ sub: REQUESTER_ID });
      expect(payload.aud).toBe(BOOTSTRAP_OAUTH_APP_CODE);

      const { rows } = await db.execute<Row>(sql`
        SELECT grant_type, account_id, impersonator_account_id, refresh_token_id
        FROM o_auth_credential
        WHERE account_id = ${TARGET_ID_GRAPHQL} AND impersonator_account_id = ${REQUESTER_ID}
      `);
      expect(rows).toHaveLength(1);
      expect(rows[0].grant_type).toBe('IMPERSONATION');
      expect(rows[0].refresh_token_id).toBeNull();
    });

    // Closes the exact scenario "Impersonations are queryable by actor" from the
    // oauth-account-impersonation delta spec: an auditor queries the credential audit log
    // filtered by acting account and gets every impersonation that account performed, without
    // decoding any token. Depends on the IMPERSONATION row the previous test just wrote — also
    // proves the row is REPRESENTABLE over GraphQL (the actor was hand-maintained SDL that the
    // regen never touches; before this fix, reading it raised
    // `Enum "OAuthCredentialGrantTypeEnum" cannot represent value: "IMPERSONATION"`).
    it('is queryable by acting account via oAuthGetCredentials, with the actor selectable — no enum error', async () => {
      const QUERY = `query ($query: QueryStatementInput) {
        oAuthGetCredentials(query: $query) {
          grantType
          accountId
          impersonatorAccountId
          impersonatorAccount { id }
        }
      }`;

      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${requesterToken}`)
        .set('Content-Type', 'application/json')
        .send({
          query: QUERY,
          variables: {
            query: {
              where: { impersonatorAccountId: { eq: REQUESTER_ID } },
              relations: { impersonatorAccount: true },
            },
          },
        })
        .expect(200);

      expect(res.body.errors).toBeUndefined();
      const rows = res.body.data.oAuthGetCredentials as Array<Record<string, unknown>>;
      // REQUESTER performed TWO impersonations in this suite (REST + GraphQL happy-path tests
      // above) — "every impersonation this account performed is returned" means BOTH, proving
      // the filter-by-actor scenario for real rather than trivially matching a single row.
      expect(rows).toHaveLength(2);

      const graphqlRow = rows.find((row) => row.accountId === TARGET_ID_GRAPHQL);
      const restRow = rows.find((row) => row.accountId === TARGET_ID_REST);
      expect(graphqlRow).toMatchObject({
        grantType: 'IMPERSONATION',
        accountId: TARGET_ID_GRAPHQL,
        impersonatorAccountId: REQUESTER_ID,
      });
      expect(restRow).toMatchObject({
        grantType: 'IMPERSONATION',
        accountId: TARGET_ID_REST,
        impersonatorAccountId: REQUESTER_ID,
      });
      expect((graphqlRow!.impersonatorAccount as { id: string }).id).toBe(REQUESTER_ID);
    });
  });
});
