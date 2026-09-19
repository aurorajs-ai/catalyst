/**
 * E2E — masked-property query guard (guard-masked-properties-in-query-dsl, Task 1).
 *
 * Proves each of the SIX measured attack shapes against a REAL, fully-booted `AppModule`, a real
 * database, and a real resolver/controller — never a mock of the guard itself:
 *
 *   1. GraphQL aggregation alias onto a declared field (`token` aliased as `name`, an unmasked
 *      field name — `@Format` masks by OUTPUT KEY, not by the queried column, so the raw value
 *      routes straight through under the alias).
 *   2. The same aggregation via the untyped GraphQL `paginate` (`Pagination.rows: [JSON]!`).
 *   3. The same aggregation via the REST `.../get` endpoint with an arbitrary `as` key.
 *   4. `where: { token: { iLike: '<prefix>%' } }` — a working prefix oracle: BEFORE the guard, a
 *      correct prefix returns the row and a wrong prefix returns nothing, letting a caller recover
 *      the token character by character.
 *   5. `order: [{ field: 'token' }]` — accepted today, not rejected.
 *   6. The same aggregation-alias shape against `IamUser.password` via `iamGetUsers`, proving the
 *      guard is not aggregate-specific.
 *
 * Harness copied from `token-masking.e2e-spec.ts`: fully-booted AppModule, ephemeral RSA keypair,
 * a reader account holding ONLY the module's own `get` permission (never `dPermissions.all`), and
 * a sentinel value seeded by raw SQL so the assertions never depend on the create/update path.
 *
 * Jest + @Auth ESM limitation: `AuroraHubConsumerAdapter` is mocked BEFORE any import — same mock
 * every full-AppModule e2e uses.
 *
 * FIXTURE ISOLATION. The deploy pipeline runs `pnpm --filter aurora-back test:e2e` UNSCOPED, and
 * `jest-e2e.json` sets neither `maxWorkers` nor `runInBand`, so all 20 acceptance suites execute in
 * PARALLEL WORKERS against the one dev database. This suite therefore owns every row it touches:
 * its own `o_auth_application` / `o_auth_client` / pivot (never the shared bootstrap constants),
 * its own accounts, users and tokens, all keyed to ids generated per run and all deleted in
 * `afterAll` — including the credential and token rows the grant flows issue. Do not reintroduce a
 * shared constant here: a fixture reached by a shared id is a fixture another worker can be
 * mutating at the same instant.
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

// Deep import (NOT the '@aurora/modules' barrel) — see the ESM note above.
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { sql, type SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../../../src/app.module.js';

const ACCESS_TOKEN_GET_PERMISSION = 'oAuth.accessToken.get';
const USER_GET_PERMISSION = 'iam.user.get';
// The bypass vectors go through aggregates that declare NO masked property of their own and reach
// one BY RELATION, so they need those parents' own read permissions — and nothing more.
const CREDENTIAL_GET_PERMISSION = 'oAuth.credential.get';
const ACCOUNT_GET_PERMISSION = 'iam.account.get';
// The write-path oracle needs only a WRITE permission on the parent, never a read of the secret.
const USER_UPDATE_PERMISSION = 'iam.user.update';
const USER_DELETE_PERMISSION = 'iam.user.delete';

/**
 * The rejection every vector below must produce, asserted specifically rather than as "some error
 * came back": a future change that started rejecting these for an unrelated reason (a renamed
 * field, a broken permission seed, a 500) would otherwise keep the suite green while the guard
 * itself regressed.
 */
const expectMaskedPropertyRejection = (
  body: { errors?: { extensions?: { originalError?: Record<string, unknown> } }[] },
  expectedAggregate: string,
): void => {
  const originalError = body.errors?.[0]?.extensions?.originalError;
  expect(originalError).toBeDefined();
  expect(originalError?.statusCode).toBe(403);
  expect(originalError?.translation).toBe('Errors.MaskedPropertyNotQueryable');
  expect((originalError?.params as { aggregate?: string }).aggregate).toBe(expectedAggregate);
};

describe('masked-property query guard — the six measured attack shapes (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  // ── Suite-OWNED OAuth application/client (isolation) ────────────────────────────────────────
  // This suite seeds its own `o_auth_application` + `o_auth_client` + pivot instead of borrowing
  // the shared bootstrap ones. `pnpm --filter aurora-back test:e2e` (the command the deploy
  // pipeline runs, unscoped) executes all 20 acceptance suites in PARALLEL WORKERS against the one
  // dev database, so any fixture reached by a shared constant is a fixture another worker can be
  // mutating at the same instant. Everything below is keyed to ids generated per run, and every
  // row is deleted in `afterAll` — including the credential/token rows the grant flows create,
  // which previously accumulated in the shared database run after run.
  const SUITE_APP_ID = randomUUID();
  const SUITE_CLIENT_ID = randomUUID();
  const SUITE_RUN_KEY = randomUUID().slice(0, 8);
  const SUITE_APP_CODE = `e2e-masked-guard-${SUITE_RUN_KEY}`;
  const SUITE_APP_SECRET = `e2e-masked-guard-secret-${randomUUID()}`;

  const READER_ID = randomUUID(); // holds ONLY the modules' own get permissions
  const WRITER_ID = randomUUID(); // holds ONLY iam.user.update — no read of any secret
  const DELETER_ID = randomUUID(); // holds ONLY iam.user.delete — the destructive variant
  const OWNER_ID = randomUUID();
  const ACCESS_TOKEN_ID = randomUUID();
  const CREDENTIAL_ID = randomUUID();
  const IAM_USER_ID = randomUUID();
  const RAW_TOKEN_VALUE = `sentinel-prefix-oracle-${randomUUID()}`;
  const RAW_PASSWORD_VALUE = `sentinel-password-hash-${randomUUID()}`;

  let readerToken: string;
  let writerToken: string;
  let deleterToken: string;

  const insertAccount = async (id: string, permissions: string[]) => {
    const dPermissions = JSON.stringify({ all: permissions });
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, 'USER', ${`e2e-masked-guard-${id}@test.local`}, ${`e2e-masked-guard-${id}`},
        true, ${SUITE_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
  };

  /**
   * Runs every cleanup statement even if an earlier one rejects, then reports the failures
   * together. `Promise.allSettled` would lose the FK ORDER these statements depend on, so they are
   * awaited in sequence inside a loop that records rather than throws.
   */
  const deleteAllScoped = async (statements: SQL[]): Promise<void> => {
    if (!db) return;

    const failures: string[] = [];
    for (const statement of statements) {
      try {
        await db.execute(statement);
      } catch (error) {
        failures.push(error instanceof Error ? error.message : String(error));
      }
    }

    if (failures.length > 0) {
      throw new Error(`e2e cleanup left rows behind:\n- ${failures.join('\n- ')}`);
    }
  };

  /**
   * Seeds the suite's own OAuth application, its PASSWORD-grant client and the pivot that binds
   * them — the three rows `oAuthAuthenticateApplication` resolves (find by `code`, `bcrypt.compare`
   * the secret, eager-load `clients` through the pivot).
   *
   * `row_id` is deliberately OMITTED. The tracked migration SQL declares it `bigint NOT NULL` with
   * no identity and no default, but the live database carries an out-of-band default that is not
   * in the versioned migration — measured by `hub-app-provisioning.e2e-spec.ts`, which raw-INSERTs
   * an `o_auth_application` row without `row_id` and passes, and recorded in
   * `business-partner-portal-iam-provisioning.e2e-spec.ts`'s header. Supplying a value derived from
   * `Date.now()` would be worse than redundant: `o_auth_application_row_id` is a UNIQUE index, so
   * two workers starting in the same millisecond would collide — in exactly the concurrent run this
   * suite's fixture isolation exists to survive.
   */
  const insertSuiteOAuthClient = async () => {
    await db.execute(sql`
      INSERT INTO o_auth_application (id, code, name, secret, is_master, created_at)
      VALUES (
        ${SUITE_APP_ID}, ${SUITE_APP_CODE}, 'E2E Masked Guard',
        ${bcrypt.hashSync(SUITE_APP_SECRET, 10)}, false, NOW()
      )
    `);
    await db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, created_at)
      VALUES (
        ${SUITE_CLIENT_ID}, 'PASSWORD', 'E2E Masked Guard Password Grant',
        false, true, NOW()
      )
    `);
    await db.execute(sql`
      INSERT INTO o_auth_application_client (application_id, client_id)
      VALUES (${SUITE_APP_ID}, ${SUITE_CLIENT_ID})
    `);
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-masked-guard-keys-'));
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

    // The suite's own OAuth application/client must exist BEFORE the accounts, which carry a
    // `client_id` FK pointing at it.
    await insertSuiteOAuthClient();

    // The reader holds ONLY the two `get` permissions this suite exercises — never
    // `dPermissions.all` — so every rejection below is a guard decision, not an authz gap.
    await insertAccount(READER_ID, [
      ACCESS_TOKEN_GET_PERMISSION,
      USER_GET_PERMISSION,
      CREDENTIAL_GET_PERMISSION,
      ACCOUNT_GET_PERMISSION,
    ]);
    await insertAccount(OWNER_ID, []);
    await insertAccount(WRITER_ID, [USER_UPDATE_PERMISSION]);
    await insertAccount(DELETER_ID, [USER_DELETE_PERMISSION]);

    await db.execute(sql`
      INSERT INTO o_auth_access_token (id, client_id, account_id, token, name, is_revoked, created_at)
      VALUES (${ACCESS_TOKEN_ID}, ${randomUUID()}, ${OWNER_ID}, ${RAW_TOKEN_VALUE}, 'e2e fixture', false, NOW())
    `);

    // `row_id` omitted for the same measured reason as the OAuth fixture above: the live database
    // carries an out-of-band default absent from the tracked migration, and the column is uniquely
    // indexed, so a `Date.now()`-derived value is a collision surface between parallel workers.
    await db.execute(sql`
      INSERT INTO iam_user (id, account_id, name, password, created_at)
      VALUES (${IAM_USER_ID}, ${OWNER_ID}, 'E2E Fixture', ${RAW_PASSWORD_VALUE}, NOW())
    `);

    // The credential row is the unregistered PARENT the bypass went through: it declares no masked
    // property of its own and reaches `OAuthAccessToken.token` by relation.
    await db.execute(sql`
      INSERT INTO o_auth_credential (id, grant_type, account_id, access_token_id, ip_address, created_at)
      VALUES (${CREDENTIAL_ID}, 'PASSWORD', ${OWNER_ID}, ${ACCESS_TOKEN_ID}, '10.0.0.1', NOW())
    `);

    readerToken = (await jwtSigner.signAccess({ aci: READER_ID })).token;
    writerToken = (await jwtSigner.signAccess({ aci: WRITER_ID })).token;
    deleterToken = (await jwtSigner.signAccess({ aci: DELETER_ID })).token;
  }, 60_000);

  afterAll(async () => {
    // COMPLETE-ON-FAILURE. A plain sequence of `await`s aborts the whole hook on the first
    // rejection: every remaining DELETE is skipped AND `app.close()` never runs, which — with no
    // `--forceExit` in the `test:e2e` script — leaks a booted Nest application and its pg pool as a
    // hanging worker, on top of the orphan rows. So every statement is attempted, failures are
    // collected, and the close is in a `finally`. Order is still FK order, because a statement that
    // fails must not be the reason the NEXT one fails; a genuine failure is reported at the end
    // rather than swallowed.
    try {
      await deleteAllScoped([
        // Rows this suite created, in FK order, keyed to THIS run's ids only — never a bare
        // DELETE over a shared table. The credential/token rows the grant flows issue are
        // included: without them they piled up in the shared dev database on every run.
        sql`DELETE FROM o_auth_credential WHERE id = ${CREDENTIAL_ID}`,
        sql`DELETE FROM o_auth_credential WHERE account_id IN (${READER_ID}, ${WRITER_ID}, ${DELETER_ID}, ${OWNER_ID})`,
        sql`DELETE FROM iam_user WHERE id = ${IAM_USER_ID}`,
        sql`DELETE FROM o_auth_refresh_token WHERE access_token_id IN (
          SELECT id FROM o_auth_access_token WHERE client_id = ${SUITE_CLIENT_ID}
        )`,
        sql`DELETE FROM o_auth_access_token WHERE id = ${ACCESS_TOKEN_ID}`,
        sql`DELETE FROM o_auth_access_token WHERE client_id = ${SUITE_CLIENT_ID}`,
        sql`DELETE FROM iam_account WHERE id IN (${READER_ID}, ${WRITER_ID}, ${DELETER_ID}, ${OWNER_ID})`,
        sql`DELETE FROM o_auth_application_client WHERE client_id = ${SUITE_CLIENT_ID}`,
        sql`DELETE FROM o_auth_client WHERE id = ${SUITE_CLIENT_ID}`,
        sql`DELETE FROM o_auth_application WHERE id = ${SUITE_APP_ID}`,
      ]);
    } finally {
      delete process.env.OAUTH_STRATEGY;
      delete process.env.OAUTH_PRIVATE_KEY_PATH;
      delete process.env.OAUTH_PUBLIC_KEY_PATH;
      rmSync(tmpKeysDir, { recursive: true, force: true });
      await app?.close();
    }
  }, 30_000);

  // ──────────────────────────────────────────────────────────────────
  // Vector 1 — GraphQL aggregation alias onto a declared field
  // ──────────────────────────────────────────────────────────────────
  it('vector 1 (GraphQL aggregation alias): oAuthGetAccessTokens must not leak token via an alias onto "name"', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      oAuthGetAccessTokens(query: $query) { id name }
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
            aggregation: { fields: [{ fn: 'max', field: 'token', as: 'name' }], groupBy: ['id'] },
          },
        },
      });

    // POST-GUARD expectation: rejected BY THE GUARD (a GraphQL error, HTTP 200 per Apollo
    // convention). Asserted specifically — `errors` merely being defined would also be satisfied
    // by an unrelated failure.
    expectMaskedPropertyRejection(res.body, 'OAuthAccessToken');
    // Whatever the transport shape, the raw sentinel must never appear in the response body.
    expect(JSON.stringify(res.body)).not.toContain(RAW_TOKEN_VALUE);
  });

  // ──────────────────────────────────────────────────────────────────
  // Vector 2 — the untyped GraphQL `paginate` (Pagination.rows: [JSON]!)
  // ──────────────────────────────────────────────────────────────────
  it('vector 2 (GraphQL paginate, untyped JSON rows): must not leak token via any alias', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      oAuthPaginateAccessTokens(query: $query) { total count rows }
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
            aggregation: {
              fields: [{ fn: 'max', field: 'token', as: 'stolenToken' }],
              groupBy: ['id'],
            },
          },
        },
      });

    expectMaskedPropertyRejection(res.body, 'OAuthAccessToken');
    expect(JSON.stringify(res.body)).not.toContain(RAW_TOKEN_VALUE);
  });

  // ──────────────────────────────────────────────────────────────────
  // Vector 3 — REST `.../get` with an arbitrary `as` key
  // ──────────────────────────────────────────────────────────────────
  it('vector 3 (REST .../get, arbitrary alias): must not leak token', async () => {
    const res = await request(app.getHttpServer())
      .post('/o-auth/access-tokens/get')
      .set('Authorization', `Bearer ${readerToken}`)
      // Explicit Content-Type: the e2e harness's `mime` mock makes superagent's implicit
      // `.type('json')` shorthand resolve to `null`, breaking `.send({...})`'s serialization —
      // same documented gotcha as user-sensitive-fields-masking.e2e-spec.ts case 3.
      .set('Content-Type', 'application/json')
      .send({
        query: {
          where: { id: { eq: ACCESS_TOKEN_ID } },
          aggregation: {
            fields: [{ fn: 'max', field: 'token', as: 'whatever' }],
            groupBy: ['id'],
          },
        },
      });

    expect(res.status).toBe(403);
    expect(res.body.translation).toBe('Errors.MaskedPropertyNotQueryable');
    expect(res.body.params).toEqual({ property: 'token', aggregate: 'OAuthAccessToken' });
    expect(JSON.stringify(res.body)).not.toContain(RAW_TOKEN_VALUE);
  });

  // ──────────────────────────────────────────────────────────────────
  // Vector 4 — `where.token.iLike` prefix oracle
  // ──────────────────────────────────────────────────────────────────
  it('vector 4 (iLike prefix oracle): a correct and an incorrect prefix must be indistinguishable', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      oAuthGetAccessTokens(query: $query) { id }
    }`;
    const correctPrefix = `${RAW_TOKEN_VALUE.slice(0, 20)}%`;
    const wrongPrefix = 'definitely-not-the-prefix-%';

    const correctRes = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .send({ query: QUERY, variables: { query: { where: { token: { iLike: correctPrefix } } } } });

    const wrongRes = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .send({ query: QUERY, variables: { query: { where: { token: { iLike: wrongPrefix } } } } });

    // POST-GUARD: both rejected — no oracle. PRE-GUARD (today): the correct prefix returns the
    // row (`data.oAuthGetAccessTokens` has 1 entry) and the wrong prefix returns an empty array —
    // a working oracle, asserted as the RED baseline below.
    expectMaskedPropertyRejection(correctRes.body, 'OAuthAccessToken');
    expectMaskedPropertyRejection(wrongRes.body, 'OAuthAccessToken');
    // Indistinguishable is the actual guarantee: the two bodies must be byte-identical, so the
    // response itself carries no bit of information about whether the prefix matched.
    expect(JSON.stringify(correctRes.body)).toBe(JSON.stringify(wrongRes.body));
    expect(JSON.stringify(correctRes.body)).not.toContain(RAW_TOKEN_VALUE);
  });

  // ──────────────────────────────────────────────────────────────────
  // Vector 5 — `order` on the masked field, accepted today
  // ──────────────────────────────────────────────────────────────────
  it('vector 5 (order by masked field): must be rejected, not silently accepted', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      oAuthGetAccessTokens(query: $query) { id }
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
            order: [{ field: 'token', dir: 'asc' }],
          },
        },
      });

    expectMaskedPropertyRejection(res.body, 'OAuthAccessToken');
    expect(JSON.stringify(res.body)).not.toContain(RAW_TOKEN_VALUE);
  });

  // ──────────────────────────────────────────────────────────────────
  // Vector 6 — the same aggregation-alias shape against IamUser.password
  // ──────────────────────────────────────────────────────────────────
  it('vector 6 (IamUser variant): iamGetUsers must not leak password via an alias', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      iamGetUsers(query: $query) { id name }
    }`;

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .send({
        query: QUERY,
        variables: {
          query: {
            where: { id: { eq: IAM_USER_ID } },
            aggregation: {
              fields: [{ fn: 'max', field: 'password', as: 'name' }],
              groupBy: ['id'],
            },
          },
        },
      });

    expectMaskedPropertyRejection(res.body, 'IamUser');
    expect(JSON.stringify(res.body)).not.toContain(RAW_PASSWORD_VALUE);
  });

  // ──────────────────────────────────────────────────────────────────
  // The relation bypass (FIX 1) — the guard used to short-circuit the ENTIRE walk whenever the
  // QUERIED aggregate had no registry entry, and only the four aggregates that DECLARE a masked
  // property were registered. Every shape below queries a parent that declares none and reaches
  // the secret by relation; all three were exploited end to end with the sentinel recovered
  // verbatim, by a caller holding ONLY a read permission on that parent.
  // ──────────────────────────────────────────────────────────────────
  describe('the relation bypass through an aggregate that declares no masked property', () => {
    it('oAuthPaginateCredentials cannot aggregate accessToken.token under an alias', async () => {
      const QUERY = `query ($query: QueryStatementInput) {
        oAuthPaginateCredentials(query: $query) { total count rows }
      }`;

      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${readerToken}`)
        .set('Content-Type', 'application/json')
        .send({
          query: QUERY,
          variables: {
            query: {
              where: { id: { eq: CREDENTIAL_ID } },
              aggregation: {
                fields: [{ fn: 'max', field: 'accessToken.token', as: 'stolen' }],
                groupBy: ['id'],
              },
            },
          },
        });

      // Reports the OWNING aggregate of `token` (masked-property-guard-hardening), not the
      // `OAuthCredential` root the query was issued against — `token` lives on `OAuthAccessToken`.
      expectMaskedPropertyRejection(res.body, 'OAuthAccessToken');
      expect(JSON.stringify(res.body)).not.toContain(RAW_TOKEN_VALUE);
    });

    it('oAuthGetCredentials cannot route accessToken.token through a DECLARED varchar key', async () => {
      // `as: 'ipAddress'` names a real, unmasked varchar field of the parent, so `@Format` passes
      // the value straight through: masking is keyed by OUTPUT NAME, never by the queried column.
      const QUERY = `query ($query: QueryStatementInput) {
        oAuthGetCredentials(query: $query) { id ipAddress }
      }`;

      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${readerToken}`)
        .set('Content-Type', 'application/json')
        .send({
          query: QUERY,
          variables: {
            query: {
              where: { id: { eq: CREDENTIAL_ID } },
              aggregation: {
                fields: [{ fn: 'max', field: 'accessToken.token', as: 'ipAddress' }],
                groupBy: ['id'],
              },
            },
          },
        });

      // Owning aggregate, same reasoning as the alias variant above.
      expectMaskedPropertyRejection(res.body, 'OAuthAccessToken');
      expect(JSON.stringify(res.body)).not.toContain(RAW_TOKEN_VALUE);
    });

    it('oAuthPaginateCredentials cannot group by accessToken.token (no alias needed at all)', async () => {
      const QUERY = `query ($query: QueryStatementInput) {
        oAuthPaginateCredentials(query: $query) { total count rows }
      }`;

      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${readerToken}`)
        .set('Content-Type', 'application/json')
        .send({
          query: QUERY,
          variables: {
            query: {
              where: { id: { eq: CREDENTIAL_ID } },
              aggregation: {
                fields: [{ fn: 'count', field: 'id' }],
                groupBy: ['accessToken.token'],
              },
            },
          },
        });

      // Owning aggregate, same reasoning as the two variants above.
      expectMaskedPropertyRejection(res.body, 'OAuthAccessToken');
      expect(JSON.stringify(res.body)).not.toContain(RAW_TOKEN_VALUE);
    });

    it('iamPaginateAccounts cannot aggregate user.password', async () => {
      const QUERY = `query ($query: QueryStatementInput) {
        iamPaginateAccounts(query: $query) { total count rows }
      }`;

      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${readerToken}`)
        .set('Content-Type', 'application/json')
        .send({
          query: QUERY,
          variables: {
            query: {
              where: { id: { eq: OWNER_ID } },
              aggregation: {
                fields: [{ fn: 'max', field: 'user.password', as: 'stolen' }],
                groupBy: ['id'],
              },
            },
          },
        });

      // Reports the OWNING aggregate of `password` (masked-property-guard-hardening) — `IamUser`,
      // not the `IamAccount` root the query was issued against.
      expectMaskedPropertyRejection(res.body, 'IamUser');
      expect(JSON.stringify(res.body)).not.toContain(RAW_PASSWORD_VALUE);
    });

    it('iamPaginateAccounts closes the relation-keyed where oracle on user.password', async () => {
      // This is the scenario the change's OWN spec already claimed ("A relation-keyed where
      // predicate is rejected"): `IamAccount` is exactly "an aggregate related to iam/user", and
      // before this fix a matching vs non-matching prefix returned count 1 vs 0 — a working
      // character-by-character oracle over a stored hash. The rejection itself now names the
      // OWNING aggregate (`IamUser`), not the `IamAccount` root — see masked-property-guard-hardening.
      const QUERY = `query ($query: QueryStatementInput) {
        iamPaginateAccounts(query: $query) { total count }
      }`;
      const send = (pattern: string) =>
        request(app.getHttpServer())
          .post('/graphql')
          .set('Authorization', `Bearer ${readerToken}`)
          .set('Content-Type', 'application/json')
          .send({
            query: QUERY,
            variables: { query: { where: { user: { password: { iLike: pattern } } } } },
          });

      const hit = await send(`${RAW_PASSWORD_VALUE.slice(0, 20)}%`);
      const miss = await send('definitely-not-the-prefix-%');

      expectMaskedPropertyRejection(hit.body, 'IamUser');
      expectMaskedPropertyRejection(miss.body, 'IamUser');
      expect(JSON.stringify(hit.body)).toBe(JSON.stringify(miss.body));
    });
  });

  // ──────────────────────────────────────────────────────────────────
  // The WRITE paths (FIX 2) — `update`, `updateById` and `delete` accept a wire-reachable
  // `queryStatement`/`constraint` too. Measured before the fix: `updateById` gave a clean binary
  // oracle (200 on a prefix hit, 404 on a miss) on a WRITE permission alone, and `update`
  // COMMITTED the row and only THEN returned 403 from the guarded read that followed.
  // ──────────────────────────────────────────────────────────────────
  describe('the write paths are guarded, and a rejected write mutates nothing', () => {
    const readPersistedName = async (): Promise<string> => {
      const result = await db.execute(sql`SELECT name FROM iam_user WHERE id = ${IAM_USER_ID}`);
      return (result as unknown as { rows: { name: string }[] }).rows[0].name;
    };

    it('iamUpdateUserById cannot be used as a prefix oracle through constraint', async () => {
      const MUTATION = `mutation ($payload: IamUpdateUserByIdInput!, $constraint: QueryStatementInput) {
        iamUpdateUserById(payload: $payload, constraint: $constraint) { id }
      }`;
      const nameBefore = await readPersistedName();
      const send = (pattern: string) =>
        request(app.getHttpServer())
          .post('/graphql')
          .set('Authorization', `Bearer ${writerToken}`)
          .set('Content-Type', 'application/json')
          .send({
            query: MUTATION,
            variables: {
              payload: { id: IAM_USER_ID, name: 'MUTATED-BY-ORACLE' },
              constraint: { where: { password: { iLike: pattern } } },
            },
          });

      const hit = await send(`${RAW_PASSWORD_VALUE.slice(0, 20)}%`);
      const miss = await send('definitely-not-the-prefix-%');

      expectMaskedPropertyRejection(hit.body, 'IamUser');
      expectMaskedPropertyRejection(miss.body, 'IamUser');
      // No oracle: the two responses are byte-identical instead of 200-vs-404.
      expect(JSON.stringify(hit.body)).toBe(JSON.stringify(miss.body));
      // Data integrity: the assertion ran BEFORE any SQL, so the row was never touched.
      expect(await readPersistedName()).toBe(nameBefore);
    });

    it('iamDeleteUserById cannot be used as an oracle, and the row survives the rejection', async () => {
      // The destructive variant: a caller holding ONLY iam.user.delete. Before the guard this was
      // the same 200-vs-404 binary as the update oracle, except a HIT also destroyed the row.
      const MUTATION = `mutation ($id: ID!, $constraint: QueryStatementInput) {
        iamDeleteUserById(id: $id, constraint: $constraint) { id }
      }`;
      const send = (pattern: string) =>
        request(app.getHttpServer())
          .post('/graphql')
          .set('Authorization', `Bearer ${deleterToken}`)
          .set('Content-Type', 'application/json')
          .send({
            query: MUTATION,
            variables: {
              id: IAM_USER_ID,
              constraint: { where: { password: { iLike: pattern } } },
            },
          });

      const hit = await send(`${RAW_PASSWORD_VALUE.slice(0, 20)}%`);
      const miss = await send('definitely-not-the-prefix-%');

      expectMaskedPropertyRejection(hit.body, 'IamUser');
      expectMaskedPropertyRejection(miss.body, 'IamUser');
      expect(JSON.stringify(hit.body)).toBe(JSON.stringify(miss.body));

      // Data integrity, the half that matters most here: the row is still there.
      const survivors = await db.execute(sql`SELECT id FROM iam_user WHERE id = ${IAM_USER_ID}`);
      expect((survivors as unknown as { rows: unknown[] }).rows).toHaveLength(1);
    });

    it('iamUpdateUsers does not commit the row before rejecting', async () => {
      const MUTATION = `mutation ($payload: IamUpdateUsersInput!, $query: QueryStatementInput) {
        iamUpdateUsers(payload: $payload, query: $query) { id }
      }`;
      const nameBefore = await readPersistedName();

      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${writerToken}`)
        .set('Content-Type', 'application/json')
        .send({
          query: MUTATION,
          variables: {
            payload: { name: 'MUTATED-BEFORE-403' },
            query: { where: { password: { iLike: `${RAW_PASSWORD_VALUE.slice(0, 20)}%` } } },
          },
        });

      expectMaskedPropertyRejection(res.body, 'IamUser');
      expect(await readPersistedName()).toBe(nameBefore);
    });
  });

  // ──────────────────────────────────────────────────────────────────
  // Malformed statements (FIX 7) — the guard runs on the hook seam, BEFORE
  // `QueryDslValidator.validate`, and the REST body is untyped with no ValidationPipe. A shape the
  // DSL would reject must still reach the validator's own error instead of an anonymous TypeError
  // thrown from inside a guard loop.
  // ──────────────────────────────────────────────────────────────────
  describe('a malformed statement still reaches the DSL validator', () => {
    // Routed through /graphql, NOT REST: with no exception filter anywhere in the backend, the
    // REST path serializes BOTH the validator's `QueryDslError` and any regression to the identical
    // `{"statusCode":500,"message":"Internal server error"}`, so an assertion there cannot
    // discriminate at all. Apollo surfaces the thrown message in `errors[0].message`, which lets
    // this assert POSITIVELY that the validator's own path annotation arrived — the thing a guard
    // `TypeError` could never produce.
    const postMalformed = (query: unknown) =>
      request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${readerToken}`)
        .set('Content-Type', 'application/json')
        .send({
          query: `query ($query: QueryStatementInput) { oAuthGetAccessTokens(query: $query) { id } }`,
          variables: { query },
        });

    it('an aggregation block with no fields array reaches the validator, annotated with $.aggregation', async () => {
      const res = await postMalformed({ aggregation: {} });

      expect(res.body.errors?.[0]?.message).toContain('$.aggregation');
    });

    it('a non-array order reaches the validator, annotated with $.order', async () => {
      const res = await postMalformed({ order: 123 });

      expect(res.body.errors?.[0]?.message).toContain('$.order');
    });

    it('a null relation node reaches the validator, annotated with $.relations', async () => {
      const res = await postMalformed({ relations: { client: null } });

      expect(res.body.errors?.[0]?.message).toContain('$.relations');
    });
  });

  // ──────────────────────────────────────────────────────────────────
  // The translated-error-contract shape reaches the caller (tasks 8.2-8.4).
  // ──────────────────────────────────────────────────────────────────
  describe('the rejection body conforms to the translated-error-contract', () => {
    const AGGREGATION_QUERY = `query ($query: QueryStatementInput) {
      oAuthGetAccessTokens(query: $query) { id name }
    }`;
    const buildAggregationVariables = () => ({
      query: {
        where: { id: { eq: ACCESS_TOKEN_ID } },
        aggregation: { fields: [{ fn: 'max', field: 'token', as: 'name' }], groupBy: ['id'] },
      },
    });

    it('GraphQL: exposes statusCode 403 and the translation key in extensions.originalError', async () => {
      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${readerToken}`)
        .set('Content-Type', 'application/json')
        .send({ query: AGGREGATION_QUERY, variables: buildAggregationVariables() });

      const error = res.body.errors?.[0];
      expect(error).toBeDefined();
      const originalError = error.extensions?.originalError;

      // This is the EXACT defect `systematize-translated-errors` documents: without `statusCode`
      // present in the thrown body, the Apollo driver's `createTransformHttpErrorFn` never
      // populates `extensions.originalError` at all — this assertion fails the moment that field
      // is dropped, which is precisely what it exists to catch.
      expect(originalError).toBeDefined();
      expect(originalError.statusCode).toBe(403);
      expect(originalError.translation).toBe('Errors.MaskedPropertyNotQueryable');
      expect(originalError.params).toEqual({ property: 'token', aggregate: 'OAuthAccessToken' });
    });

    it('REST: returns HTTP 403 with the same statusCode/message/translation/params fields', async () => {
      const res = await request(app.getHttpServer())
        .post('/o-auth/access-tokens/get')
        .set('Authorization', `Bearer ${readerToken}`)
        .set('Content-Type', 'application/json')
        .send(buildAggregationVariables());

      expect(res.status).toBe(403);
      expect(res.body).toEqual({
        statusCode: 403,
        error: 'Forbidden',
        message: expect.any(String),
        translation: 'Errors.MaskedPropertyNotQueryable',
        params: { property: 'token', aggregate: 'OAuthAccessToken' },
      });
    });

    it('discloses nothing: the response never contains the stored token value', async () => {
      // Two more assertions used to sit here — the response body has no SQL keyword and no
      // parametrized-SQL placeholder ($1, $2, ...). Removed (SPEC CONFORMITY gate finding,
      // guard-masked-properties-in-query-dsl): the rejection body is `MaskedPropertyQueryError`'s
      // static template (see its own spec), built from nothing but the property and aggregate
      // NAMES — there is no code path from this endpoint by which a driver message or a query
      // fragment could ever reach it, so a passing check here proves the fixture, not the system.
      // The assertion below is the one that carries weight: it flows the REAL sentinel token value
      // through a REAL repository call and a REAL HTTP response, and confirms the guard's
      // rejection — not some other, unformatted, path — is what the caller actually received.
      const res = await request(app.getHttpServer())
        .post('/o-auth/access-tokens/get')
        .set('Authorization', `Bearer ${readerToken}`)
        .set('Content-Type', 'application/json')
        .send(buildAggregationVariables());

      const serialized = JSON.stringify(res.body);
      expect(serialized).not.toContain(RAW_TOKEN_VALUE);
    });
  });

  /**
   * Task 7.7 — proof the two exempted internal call sites still work end to end AGAINST THE
   * REAL, NOW-GUARDED repository (not a mock): the refresh grant and the revocation both filter
   * `OAuthRefreshToken` by `token` (`masked-property-query-guard.error.ts`'s subject), and both
   * declared an exemption in group 6. A rejection here would mean the exemption is not reaching
   * the guard — the exact regression the ordering rule in tasks.md group 6/7 exists to prevent.
   *
   * A self-seeded account (raw SQL, bcrypt-hashed password of a value THIS suite controls) is
   * used instead of the bootstrap admin login: this repository's `.env` points at a persistent
   * shared dev database, so a hand-seeded fixture — cleaned up in `afterAll` — is the only way to
   * assert an exact password without depending on that database's ambient state.
   */
  describe('the two exempted flows still work end to end against the guarded repository (task 7.7)', () => {
    const APP_CODE = SUITE_APP_CODE;
    const APP_SECRET = SUITE_APP_SECRET;
    const FLOW_ACCOUNT_ID = randomUUID();
    const FLOW_USER_ID = randomUUID();
    const FLOW_USERNAME = `e2e-masked-guard-flow-${FLOW_ACCOUNT_ID}`;
    const FLOW_PASSWORD = 'e2e-flow-test-password-123';
    const basicAuth = `Basic ${Buffer.from(`${APP_CODE}:${APP_SECRET}`).toString('base64')}`;

    beforeAll(async () => {
      const dPermissions = JSON.stringify({ all: [] });
      await db.execute(sql`
        INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
        VALUES (
          ${FLOW_ACCOUNT_ID}, 'USER', ${`${FLOW_USERNAME}@test.local`}, ${FLOW_USERNAME},
          true, ${SUITE_CLIENT_ID}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
          ARRAY[]::uuid[], NOW()
        )
      `);
      await db.execute(sql`
        INSERT INTO iam_user (id, account_id, name, password, created_at)
        VALUES (${FLOW_USER_ID}, ${FLOW_ACCOUNT_ID}, 'E2E Flow Fixture', ${bcrypt.hashSync(FLOW_PASSWORD, 10)}, NOW())
      `);
    });

    afterAll(async () => {
      // Same complete-on-failure shape as the outer hook, and for a reason beyond tidiness: if THIS
      // hook aborted half-way, the flow-issued credential rows survived and made the outer hook's
      // `DELETE FROM o_auth_access_token WHERE client_id = …` fail on the foreign key — one failure
      // cascading into another, ending with the app never closed.
      await deleteAllScoped([
        sql`DELETE FROM o_auth_credential WHERE account_id = ${FLOW_ACCOUNT_ID}`,
        sql`DELETE FROM o_auth_refresh_token WHERE access_token_id IN (
          SELECT id FROM o_auth_access_token WHERE account_id = ${FLOW_ACCOUNT_ID}
        )`,
        sql`DELETE FROM o_auth_access_token WHERE account_id = ${FLOW_ACCOUNT_ID}`,
        sql`DELETE FROM iam_user WHERE id = ${FLOW_USER_ID}`,
        sql`DELETE FROM iam_account WHERE id = ${FLOW_ACCOUNT_ID}`,
      ]);
    });

    it('refresh grant: rotates the token pair (the exemption in o-auth-create-token-refresh.service.ts reaches the guard)', async () => {
      const loginRes = await request(app.getHttpServer())
        .post('/o-auth/token')
        .set('Authorization', basicAuth)
        .set('Content-Type', 'application/x-www-form-urlencoded')
        .send(`grant_type=password&username=${FLOW_USERNAME}&password=${FLOW_PASSWORD}`)
        .expect(({ status }) => expect([200, 201]).toContain(status));

      expect(loginRes.body.access_token).toEqual(expect.any(String));
      expect(loginRes.body.refresh_token).toEqual(expect.any(String));
      const originalRefreshToken = loginRes.body.refresh_token as string;

      const refreshRes = await request(app.getHttpServer())
        .post('/o-auth/token')
        .set('Authorization', basicAuth)
        .set('Content-Type', 'application/x-www-form-urlencoded')
        .send(`grant_type=refresh_token&refresh_token=${originalRefreshToken}`)
        .expect(({ status }) => expect([200, 201]).toContain(status));

      // A rotated pair — the exact behavior o-auth-create-token-refresh.service.ts's
      // findRefreshToken() must still deliver under its exemption. (`access_token` is a
      // deterministic JWT of `aci`+`iat`+`exp` truncated to the second — it can legitimately
      // match the prior one when both grants land in the same second, so only the OPAQUE
      // `refresh_token`, which the test below proves single-use, is asserted to differ.)
      expect(refreshRes.body.access_token).toEqual(expect.any(String));
      expect(refreshRes.body.refresh_token).toEqual(expect.any(String));
      expect(refreshRes.body.refresh_token).not.toBe(originalRefreshToken);

      // Single-use rotation: the OLD refresh token is now revoked and no longer works.
      await request(app.getHttpServer())
        .post('/o-auth/token')
        .set('Authorization', basicAuth)
        .set('Content-Type', 'application/x-www-form-urlencoded')
        .send(`grant_type=refresh_token&refresh_token=${originalRefreshToken}`)
        .expect(400);
    });

    it('revocation: marks the row revoked (the exemption in o-auth-revoke-token.service.ts reaches the guard)', async () => {
      const loginRes = await request(app.getHttpServer())
        .post('/o-auth/token')
        .set('Authorization', basicAuth)
        .set('Content-Type', 'application/x-www-form-urlencoded')
        .send(`grant_type=password&username=${FLOW_USERNAME}&password=${FLOW_PASSWORD}`)
        .expect(({ status }) => expect([200, 201]).toContain(status));

      const refreshToken = loginRes.body.refresh_token as string;

      const revokeRes = await request(app.getHttpServer())
        .post('/o-auth/revoke')
        .set('Authorization', basicAuth)
        .set('Content-Type', 'application/x-www-form-urlencoded')
        .send(`token=${refreshToken}`)
        .expect(200);

      expect(revokeRes.body).toEqual({ revoked: true });

      // Observable proof the row is now revoked: the SAME token can no longer be used to refresh
      // (invalid_grant, RFC 6749 §5.2) — the exact outcome a working revocation must produce.
      await request(app.getHttpServer())
        .post('/o-auth/token')
        .set('Authorization', basicAuth)
        .set('Content-Type', 'application/x-www-form-urlencoded')
        .send(`grant_type=refresh_token&refresh_token=${refreshToken}`)
        .expect(400);
    });
  });
});
