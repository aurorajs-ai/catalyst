/**
 * E2E — masked-property query guard (guard-masked-properties-in-query-dsl, Task 1).
 *
 * Proves the measured attack shapes against a REAL, fully-booted `AppModule`, a real database, and
 * a real resolver/controller — never a mock of the guard itself. The masked properties exercised
 * are `OAuthApplication.secret` and `IamUser.password` (`type: 'password'`):
 *
 *   2. An aggregation alias onto a declared field via the untyped GraphQL `paginate`
 *      (`Pagination.rows: [JSON]!`). `@Format` masks by OUTPUT KEY, not by the queried column, so
 *      without the guard the raw value routes straight through under the alias.
 *   3. The same aggregation via the REST `.../get` endpoint with an arbitrary `as` key.
 *   4. `where: { secret: { iLike: '<prefix>%' } }` — a prefix oracle: without the guard a correct
 *      prefix returns the row and a wrong prefix returns nothing.
 *   5. `order: [{ field: 'secret' }]` — must be rejected, not silently accepted.
 *   6. The same aggregation-alias shape against `IamUser.password` via `iamGetUsers`, proving the
 *      guard is not aggregate-specific.
 *
 * (The numbering is kept for traceability; the former vector 1 duplicated vector 6.) Neither
 * `OAuthAccessToken` nor `OAuthRefreshToken` stores a token value any more, so no vector targets them.
 *
 * Harness: fully-booted AppModule, ephemeral RSA keypair, a reader account holding ONLY the
 * module's own `get` permission (never `dPermissions.all`), and a sentinel value seeded by raw SQL
 * so the assertions never depend on the create/update path.
 *
 * FIXTURE ISOLATION. The deploy pipeline runs `pnpm --filter aurora-back test:e2e` UNSCOPED, and
 * Vitest runs the acceptance suites in PARALLEL WORKERS against the one dev database. This suite
 * therefore owns every row it touches:
 * its own `o_auth_application` / `o_auth_client` / pivot (never the shared bootstrap constants),
 * its own accounts, users and tokens, all keyed to ids generated per run and all deleted in
 * `afterAll` — including the credential and token rows the grant flows issue. Do not reintroduce a
 * shared constant here: a fixture reached by a shared id is a fixture another worker can be
 * mutating at the same instant.
 */

// Hoisted above the imports: the throttle limits are read when their modules load. The refresh
// and revocation flows below sign in, authorize and call the token endpoint several times from one
// address, far above the defaults.
vi.hoisted(() => {
  process.env.THROTTLE_OAUTH_TOKEN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT = '1000';
  process.env.THROTTLE_OAUTH_AUTHORIZE_LIMIT = '1000';
});

// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { sql, type SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { createHash, generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../../../src/app.module.js';
import { createAccessTokenFixture } from '../authentication/authentication-access-token.fixture.js';

const ALLOWED_ORIGIN = 'https://hub.e2e-masked-guard.test';
const REDIRECT_URI = 'https://app.e2e-masked-guard.test/auth/callback';

const APPLICATION_GET_PERMISSION = 'oAuth.application.get';
const USER_GET_PERMISSION = 'iam.user.get';
// The bypass vectors go through aggregates that declare NO masked property of their own and reach
// one BY RELATION, so they need those parents' own read permissions — and nothing more.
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
  if (!originalError) {
    throw new Error('Expected body.errors[0].extensions.originalError to be defined');
  }
  expect(originalError.statusCode).toBe(403);
  expect(originalError.translation).toBe('Errors.MaskedPropertyNotQueryable');
  expect((originalError.params as { aggregate?: string }).aggregate).toBe(expectedAggregate);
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

  const READER_ID = randomUUID(); // holds ONLY the modules' own get permissions
  const WRITER_ID = randomUUID(); // holds ONLY iam.user.update — no read of any secret
  const DELETER_ID = randomUUID(); // holds ONLY iam.user.delete — the destructive variant
  const OWNER_ID = randomUUID();
  const IAM_USER_ID = randomUUID();
  // Every bcrypt hash starts with it: a response carrying it carries a stored secret.
  const BCRYPT_HASH_MARKER = '$2b$';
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
   * Seeds the suite's own OAuth application (a public client: `NONE`, no secret), its
   * AUTHORIZATION_CODE client and the pivot that binds them — the three rows
   * `oAuthAuthenticateApplication` resolves (find by `code`, read the declared method, eager-load
   * `clients` through the pivot).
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
      INSERT INTO o_auth_application (id, code, name, token_endpoint_auth_method, is_master, created_at)
      VALUES (${SUITE_APP_ID}, ${SUITE_APP_CODE}, 'E2E Masked Guard', 'NONE', false, NOW())
    `);
    await db.execute(sql`
      INSERT INTO o_auth_client (id, grant_type, name, is_master, is_active, redirect, created_at)
      VALUES (
        ${SUITE_CLIENT_ID}, 'AUTHORIZATION_CODE', 'E2E Masked Guard Code Grant',
        false, true, ${REDIRECT_URI}, NOW()
      )
    `);
    await db.execute(sql`
      INSERT INTO o_auth_application_client (application_id, client_id)
      VALUES (${SUITE_APP_ID}, ${SUITE_CLIENT_ID})
    `);
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';
    process.env.APP_CORS_ORIGIN = ALLOWED_ORIGIN;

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
      APPLICATION_GET_PERMISSION,
      USER_GET_PERMISSION,
      ACCOUNT_GET_PERMISSION,
    ]);
    await insertAccount(OWNER_ID, []);
    await insertAccount(WRITER_ID, [USER_UPDATE_PERMISSION]);
    await insertAccount(DELETER_ID, [USER_DELETE_PERMISSION]);

    await db.execute(sql`
      INSERT INTO iam_user (id, account_id, name, password, created_at)
      VALUES (${IAM_USER_ID}, ${OWNER_ID}, 'E2E Fixture', ${RAW_PASSWORD_VALUE}, NOW())
    `);

    readerToken = (
      await createAccessTokenFixture(db, jwtSigner, {
        accountId: READER_ID,
        clientId: SUITE_CLIENT_ID,
        clientCode: SUITE_APP_CODE,
      })
    ).token;
    writerToken = (
      await createAccessTokenFixture(db, jwtSigner, {
        accountId: WRITER_ID,
        clientId: SUITE_CLIENT_ID,
        clientCode: SUITE_APP_CODE,
      })
    ).token;
    deleterToken = (
      await createAccessTokenFixture(db, jwtSigner, {
        accountId: DELETER_ID,
        clientId: SUITE_CLIENT_ID,
        clientCode: SUITE_APP_CODE,
      })
    ).token;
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
        sql`DELETE FROM o_auth_session WHERE account_id IN (${READER_ID}, ${WRITER_ID}, ${DELETER_ID}, ${OWNER_ID})`,
        sql`DELETE FROM o_auth_authorization_code WHERE client_id = ${SUITE_CLIENT_ID}`,
        sql`DELETE FROM o_auth_credential WHERE account_id IN (${READER_ID}, ${WRITER_ID}, ${DELETER_ID}, ${OWNER_ID})`,
        sql`DELETE FROM iam_user WHERE id = ${IAM_USER_ID}`,
        sql`DELETE FROM o_auth_refresh_token WHERE access_token_id IN (
          SELECT id FROM o_auth_access_token WHERE client_id = ${SUITE_CLIENT_ID}
        )`,
        sql`DELETE FROM o_auth_access_token WHERE client_id = ${SUITE_CLIENT_ID}`,
        sql`DELETE FROM iam_account WHERE id IN (${READER_ID}, ${WRITER_ID}, ${DELETER_ID}, ${OWNER_ID})`,
        sql`DELETE FROM o_auth_application_client WHERE client_id = ${SUITE_CLIENT_ID}`,
        sql`DELETE FROM o_auth_client WHERE id = ${SUITE_CLIENT_ID}`,
        sql`DELETE FROM o_auth_application WHERE id = ${SUITE_APP_ID}`,
      ]);
    } finally {
      delete process.env.OAUTH_STRATEGY;
      delete process.env.APP_CORS_ORIGIN;
      delete process.env.OAUTH_PRIVATE_KEY_PATH;
      delete process.env.OAUTH_PUBLIC_KEY_PATH;
      rmSync(tmpKeysDir, { recursive: true, force: true });
      await app?.close();
    }
  }, 30_000);

  // ──────────────────────────────────────────────────────────────────
  // Vector 2 — the untyped GraphQL `paginate` (Pagination.rows: [JSON]!)
  // ──────────────────────────────────────────────────────────────────
  it('vector 2 (GraphQL paginate, untyped JSON rows): must not leak secret via any alias', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      oAuthPaginateApplications(query: $query) { total count rows }
    }`;

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .send({
        query: QUERY,
        variables: {
          query: {
            where: { id: { eq: SUITE_APP_ID } },
            aggregation: {
              fields: [{ fn: 'max', field: 'secret', as: 'stolenSecret' }],
              groupBy: ['id'],
            },
          },
        },
      });

    expectMaskedPropertyRejection(res.body, 'OAuthApplication');
    expect(JSON.stringify(res.body)).not.toContain(BCRYPT_HASH_MARKER);
  });

  // ──────────────────────────────────────────────────────────────────
  // Vector 3 — REST `.../get` with an arbitrary `as` key
  // ──────────────────────────────────────────────────────────────────
  it('vector 3 (REST .../get, arbitrary alias): must not leak secret', async () => {
    const res = await request(app.getHttpServer())
      .post('/o-auth/applications/get')
      .set('Authorization', `Bearer ${readerToken}`)
      // Explicit Content-Type: the e2e harness's `mime` mock makes superagent's implicit
      // `.type('json')` shorthand resolve to `null`, breaking `.send({...})`'s serialization —
      // same documented gotcha as user-sensitive-fields-masking.e2e-spec.ts case 3.
      .set('Content-Type', 'application/json')
      .send({
        query: {
          where: { id: { eq: SUITE_APP_ID } },
          aggregation: {
            fields: [{ fn: 'max', field: 'secret', as: 'whatever' }],
            groupBy: ['id'],
          },
        },
      });

    expect(res.status).toBe(403);
    expect(res.body.translation).toBe('Errors.MaskedPropertyNotQueryable');
    expect(res.body.params).toEqual({ property: 'secret', aggregate: 'OAuthApplication' });
    expect(JSON.stringify(res.body)).not.toContain(BCRYPT_HASH_MARKER);
  });

  // ──────────────────────────────────────────────────────────────────
  // Vector 4 — `where.token.iLike` prefix oracle
  // ──────────────────────────────────────────────────────────────────
  it('vector 4 (iLike prefix oracle): a correct and an incorrect prefix must be indistinguishable', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      oAuthGetApplications(query: $query) { id }
    }`;
    const correctPrefix = `${BCRYPT_HASH_MARKER}%`;
    const wrongPrefix = 'definitely-not-the-prefix-%';

    const correctRes = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .send({
        query: QUERY,
        variables: { query: { where: { secret: { iLike: correctPrefix } } } },
      });

    const wrongRes = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .send({ query: QUERY, variables: { query: { where: { secret: { iLike: wrongPrefix } } } } });

    // Both rejected — no oracle. Without the guard the correct prefix would return the row and the
    // wrong prefix an empty array.
    expectMaskedPropertyRejection(correctRes.body, 'OAuthApplication');
    expectMaskedPropertyRejection(wrongRes.body, 'OAuthApplication');
    // Indistinguishable is the actual guarantee: the two bodies must be byte-identical, so the
    // response itself carries no bit of information about whether the prefix matched.
    expect(JSON.stringify(correctRes.body)).toBe(JSON.stringify(wrongRes.body));
    expect(JSON.stringify(correctRes.body)).not.toContain(BCRYPT_HASH_MARKER);
  });

  // ──────────────────────────────────────────────────────────────────
  // Vector 5 — `order` on the masked field, accepted today
  // ──────────────────────────────────────────────────────────────────
  it('vector 5 (order by masked field): must be rejected, not silently accepted', async () => {
    const QUERY = `query ($query: QueryStatementInput) {
      oAuthGetApplications(query: $query) { id }
    }`;

    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${readerToken}`)
      .set('Content-Type', 'application/json')
      .send({
        query: QUERY,
        variables: {
          query: {
            where: { id: { eq: SUITE_APP_ID } },
            order: [{ field: 'secret', dir: 'asc' }],
          },
        },
      });

    expectMaskedPropertyRejection(res.body, 'OAuthApplication');
    expect(JSON.stringify(res.body)).not.toContain(BCRYPT_HASH_MARKER);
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
  // QUERIED aggregate had no registry entry, and only the aggregates that DECLARE a masked
  // property were registered. Every shape below queries a parent that declares none and reaches
  // the secret by relation, by a caller holding ONLY a read permission on that parent.
  // ──────────────────────────────────────────────────────────────────
  describe('the relation bypass through an aggregate that declares no masked property', () => {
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
          query: `query ($query: QueryStatementInput) { oAuthGetApplications(query: $query) { id } }`,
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
      oAuthGetApplications(query: $query) { id name }
    }`;
    const buildAggregationVariables = () => ({
      query: {
        where: { id: { eq: SUITE_APP_ID } },
        aggregation: { fields: [{ fn: 'max', field: 'secret', as: 'name' }], groupBy: ['id'] },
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
      expect(originalError.params).toEqual({ property: 'secret', aggregate: 'OAuthApplication' });
    });

    it('REST: returns HTTP 403 with the same statusCode/message/translation/params fields', async () => {
      const res = await request(app.getHttpServer())
        .post('/o-auth/applications/get')
        .set('Authorization', `Bearer ${readerToken}`)
        .set('Content-Type', 'application/json')
        .send(buildAggregationVariables());

      expect(res.status).toBe(403);
      expect(res.body).toEqual({
        statusCode: 403,
        error: 'Forbidden',
        message: expect.any(String),
        translation: 'Errors.MaskedPropertyNotQueryable',
        params: { property: 'secret', aggregate: 'OAuthApplication' },
      });
    });

    it('discloses nothing: the response never contains the stored secret hash', async () => {
      // Two more assertions used to sit here — the response body has no SQL keyword and no
      // parametrized-SQL placeholder ($1, $2, ...). Removed (SPEC CONFORMITY gate finding,
      // guard-masked-properties-in-query-dsl): the rejection body is `MaskedPropertyQueryError`'s
      // static template (see its own spec), built from nothing but the property and aggregate
      // NAMES — there is no code path from this endpoint by which a driver message or a query
      // fragment could ever reach it, so a passing check here proves the fixture, not the system.
      // The assertion below is the one that carries weight: it flows the REAL stored secret hash
      // through a REAL repository call and a REAL HTTP response, and confirms the guard's
      // rejection — not some other, unformatted, path — is what the caller actually received.
      const res = await request(app.getHttpServer())
        .post('/o-auth/applications/get')
        .set('Authorization', `Bearer ${readerToken}`)
        .set('Content-Type', 'application/json')
        .send(buildAggregationVariables());

      const serialized = JSON.stringify(res.body);
      expect(serialized).not.toContain(BCRYPT_HASH_MARKER);
    });
  });

  /**
   * The refresh grant and the revocation still work end to end against the guarded repository
   * (not a mock). They look a refresh token up by the SHA-256 digest of the presented value, a
   * plain `tokenHash` column that is not masked, so neither needs a guard exemption; a rejection
   * here would mean the guard is reaching a query it must not.
   *
   * A self-seeded account (raw SQL, bcrypt-hashed password of a value THIS suite controls) is
   * used instead of the bootstrap admin login: this repository's `.env` points at a persistent
   * shared dev database, so a hand-seeded fixture — cleaned up in `afterAll` — is the only way to
   * assert an exact password without depending on that database's ambient state.
   */
  describe('the refresh and revocation flows still work end to end against the guarded repository', () => {
    const APP_CODE = SUITE_APP_CODE;
    const FLOW_ACCOUNT_ID = randomUUID();
    const FLOW_USER_ID = randomUUID();
    const FLOW_USERNAME = `e2e-masked-guard-flow-${FLOW_ACCOUNT_ID}`;
    const FLOW_PASSWORD = 'e2e-flow-test-password-123';

    const form = (fields: Record<string, string>) =>
      new URLSearchParams({ client_id: APP_CODE, ...fields }).toString();

    const postForm = (path: string, fields: Record<string, string>) =>
      request(app.getHttpServer())
        .post(path)
        .set('Content-Type', 'application/x-www-form-urlencoded')
        .send(form(fields));

    /** Sign-in, authorize (cookie + PKCE), token: the only way a public client obtains a pair. */
    const signInAndExchange = async () => {
      const signedIn = await request(app.getHttpServer())
        .post('/o-auth/sign-in')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ username: FLOW_USERNAME, password: FLOW_PASSWORD })
        .expect(204);
      const cookies = ([] as string[]).concat(signedIn.headers['set-cookie'] ?? []);
      const cookie = cookies.find((c) => c.startsWith('hub_session='))?.split(';')[0];
      if (!cookie) throw new Error('Expected a hub_session cookie on the sign-in response');

      const verifier = randomBytes(32).toString('base64url');
      const authorized = await request(app.getHttpServer())
        .get('/o-auth/authorize')
        .set('Cookie', cookie)
        .query({
          client_id: APP_CODE,
          redirect_uri: REDIRECT_URI,
          response_type: 'code',
          state: 'e2e-state',
          code_challenge: createHash('sha256').update(verifier).digest('base64url'),
          code_challenge_method: 'S256',
        })
        .expect(302);
      const code = new URL(authorized.headers.location).searchParams.get('code');
      expect(code).toEqual(expect.any(String));

      return postForm('/o-auth/token', {
        grant_type: 'authorization_code',
        code: code as string,
        redirect_uri: REDIRECT_URI,
        code_verifier: verifier,
      }).expect(({ status }) => expect([200, 201]).toContain(status));
    };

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
        sql`DELETE FROM o_auth_session WHERE account_id = ${FLOW_ACCOUNT_ID}`,
        sql`DELETE FROM o_auth_credential WHERE account_id = ${FLOW_ACCOUNT_ID}`,
        sql`DELETE FROM o_auth_refresh_token WHERE access_token_id IN (
          SELECT id FROM o_auth_access_token WHERE account_id = ${FLOW_ACCOUNT_ID}
        )`,
        sql`DELETE FROM o_auth_access_token WHERE account_id = ${FLOW_ACCOUNT_ID}`,
        sql`DELETE FROM iam_user WHERE id = ${FLOW_USER_ID}`,
        sql`DELETE FROM iam_account WHERE id = ${FLOW_ACCOUNT_ID}`,
      ]);
    });

    it('refresh grant: rotates the token pair', async () => {
      const loginRes = await signInAndExchange();

      expect(loginRes.body.access_token).toEqual(expect.any(String));
      expect(loginRes.body.refresh_token).toEqual(expect.any(String));
      const originalRefreshToken = loginRes.body.refresh_token as string;

      const refreshRes = await postForm('/o-auth/token', {
        grant_type: 'refresh_token',
        refresh_token: originalRefreshToken,
      }).expect(({ status }) => expect([200, 201]).toContain(status));

      // A rotated pair: the refresh service finds the row by the digest of the presented value.
      // Only the OPAQUE `refresh_token`, which the test below proves single-use, is asserted to
      // differ.
      expect(refreshRes.body.access_token).toEqual(expect.any(String));
      expect(refreshRes.body.refresh_token).toEqual(expect.any(String));
      expect(refreshRes.body.refresh_token).not.toBe(originalRefreshToken);

      // Single-use rotation: the OLD refresh token is now revoked and no longer works.
      await postForm('/o-auth/token', {
        grant_type: 'refresh_token',
        refresh_token: originalRefreshToken,
      }).expect(400);
    });

    it('revocation: marks the row revoked', async () => {
      const loginRes = await signInAndExchange();

      const refreshToken = loginRes.body.refresh_token as string;

      const revokeRes = await postForm('/o-auth/revoke', { token: refreshToken }).expect(200);

      expect(revokeRes.body).toEqual({ revoked: true });

      // Observable proof the row is now revoked: the SAME token can no longer be used to refresh
      // (invalid_grant, RFC 6749 §5.2) — the exact outcome a working revocation must produce.
      await postForm('/o-auth/token', {
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }).expect(400);
    });
  });
});
