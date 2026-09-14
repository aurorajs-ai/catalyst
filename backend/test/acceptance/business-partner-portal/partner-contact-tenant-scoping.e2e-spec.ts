/**
 * E2E acceptance test — `add-tenant-scope-decorators`, phase 8 (task group 8, → AC 3).
 *
 * This is the acceptance criterion the whole change exists for: proving the tenant filter
 * actually FILTERS. Phases 2-7 only proved the filter is EMITTED (unit tests over the decorators
 * in isolation, template assertions over the generated `.eta` output). This suite proves it runs,
 * end to end, through the REAL generated resolvers of `business-partner-portal/partner-contact`
 * (the first — and at authoring time, only — module regenerated with `hasTenant: true`).
 *
 * Strategy: boot the full `AppModule` (real DB, real Drizzle) and drive it over GraphQL with
 * `supertest`, never by pulling a handler out of the DI container and calling `handler.main()`
 * directly. This is a deliberate departure from the sibling
 * `business-partner-portal-iam-provisioning.e2e-spec.ts` (which calls handlers directly): here
 * `@TenantConstraint` / `@TenantPolicy` are METHOD decorators applied to the generated
 * RESOLVER/CONTROLLER methods themselves (see
 * `business-partner-portal-find-partner-contact.resolver.ts` and its siblings) — the mechanism
 * under test only runs when a request reaches those methods through NestJS's own request
 * pipeline (guards, `@CurrentAccount()`, GraphQL argument coercion included). Calling
 * `handler.main()` directly would skip the very decorator this phase exists to prove.
 *
 * Transport scope: GraphQL only. `@TenantConstraint`/`@TenantPolicy` wrap the resolver AND the
 * controller with the identical implementation (phase 6 already asserts, at the template level,
 * that both emit the same decorator arguments); this suite exercises the mechanism once, over the
 * transport that also lets it express the override attempts (task 8.3) most directly via named
 * `query`/`constraint` GraphQL arguments.
 *
 * Jest + @Auth ESM limitation: `AuroraHubConsumerAdapter` is mocked BEFORE any import, and
 * `OAUTH_STRATEGY=local-provider` + an ephemeral RSA keypair + `JWT_SIGNER` are used to mint a
 * real, guard-passing access token — same harness as `masked-property-query-guard.e2e-spec.ts`.
 *
 * RUN THIS FILE WITH `--forceExit`. The full `AppModule` boot wires the queue module's Redis
 * connections, whose handles stay open after every test has finished — jest itself completes and
 * prints nothing wrong, but the WORKER never exits, so the run looks hung at 0% CPU with no
 * summary line ever printed. Measured: the process sat `STAT S` holding seven established TCP
 * connections to Redis (6379) and zero to Postgres (5432), eleven minutes after the last
 * assertion had already run. Without `--forceExit` you lose the whole timeout window twice —
 * once waiting for a summary that never prints, once wondering whether the suite hung — for a
 * problem that is not in this suite's own async cleanup:
 *
 *   npx jest --config ./test/jest-e2e.json --testPathPatterns 'partner-contact-tenant-scoping' --forceExit
 *

 * Fixtures are seeded directly by raw SQL, NOT through `businessPartnerPortalCreatePartnerContact`
 * (the create handler forces `payload.tenantId` from the parent business partner — BR-BPP-003 —
 * which would make it impossible to seed a row whose tenant differs from its parent's for test
 * purposes). Neither `business_partner_portal_business_partner` nor
 * `business_partner_portal_partner_contact` declares a FOREIGN KEY on `tenant_id` or
 * `business_partner_id` (verified: `grep -n 'FOREIGN KEY' migration.sql` over
 * `20260707080202_business-partner-portal` returns nothing), so seeding a business-partner/contact
 * pair per tenant with fabricated ids is safe. `iam_account.client_id` likewise carries no FK
 * (only `iam_user.account_id` does, per the baseline migration), so the account fixture below uses
 * a bare `randomUUID()` for it, mirroring `PARENT_TENANT_ID`/`CONTACT_ROLE_ID` in the IAM
 * provisioning suite. `iam_tenant.row_id` and `iam_account.row_id` are `bigint NOT NULL` with no
 * identity/default in the tracked migration SQL, yet the live DB carries an out-of-band default
 * (measured by `hub-app-provisioning.e2e-spec.ts` and reused by every acceptance suite that raw-
 * inserts into these two tables) — `row_id` is omitted from both inserts below.
 *
 * Cleanup: every row this suite creates is deleted in `afterAll`, keyed to this run's own
 * `randomUUID()`s — the dev database is shared with other concurrently-running sessions.
 */

// The aurora-hub-consumer adapter imports jwks-rsa (ESM). Mock it before any import — mirrors
// every other acceptance suite that boots the full AppModule.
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

// Deep import (NOT the '@aurora/modules' barrel) — see the ESM note above.
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql, type SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../../../src/app.module';

const GET_PERMISSION = 'businessPartnerPortal.partnerContact.get';
const CREATE_PERMISSION = 'businessPartnerPortal.partnerContact.create';
const UPDATE_PERMISSION = 'businessPartnerPortal.partnerContact.update';

const RUN_KEY = randomUUID().slice(0, 8);

// ── Tenants ──────────────────────────────────────────────────────────────────────────────────
const TENANT_A_ID = randomUUID(); // the caller's OWN tenant scope: dTenants = [TENANT_A_ID]
const TENANT_B_ID = randomUUID(); // a FOREIGN tenant — must stay invisible throughout

// ── Business partners (parents; no FK on tenant_id, seeded directly) ───────────────────────────
const BP_A_ID = randomUUID();
const BP_B_ID = randomUUID();

// ── Partner contacts — one per tenant, seeded directly (see file header) ───────────────────────
const CONTACT_A_ID = randomUUID();
const CONTACT_B_ID = randomUUID();

// ── The caller — scoped to tenant A only ────────────────────────────────────────────────────────
const ACCOUNT_ID = randomUUID();

// ── An id used only by the create-rejection test (8.2) — must NEVER be persisted ───────────────
const REJECTED_CREATE_ID = randomUUID();

// ── FIX 1 fixtures: the payload's OWN tenantId is in-scope, but the business-partner it names
// (or, for the seeded row, the one it was seeded with) belongs to the FOREIGN tenant B ──────────
const FOREIGN_PARENT_CREATE_ID = randomUUID(); // must NEVER be persisted, no IamAccount provisioned
const CONTACT_A_WITH_FOREIGN_PARENT_ID = randomUUID(); // seeded row: tenant A, businessPartnerId → BP_B

type Row = Record<string, unknown>;

async function selectRows(db: NodePgDatabase, query: SQL): Promise<Row[]> {
  const { rows } = await db.execute<Row>(query);
  return rows;
}

/**
 * The rejection every `@TenantPolicy` write-half assertion below must produce, asserted
 * specifically (translation key + statusCode) rather than as "some error came back" — a future
 * regression that started rejecting writes for an unrelated reason (a broken permission seed, a
 * 500) would otherwise keep this suite green while the tenant-scope guard itself regressed.
 */
const expectTenantScopeViolation = (body: {
  errors?: { extensions?: { originalError?: Record<string, unknown> } }[];
}): void => {
  const originalError = body.errors?.[0]?.extensions?.originalError;
  expect(originalError).toBeDefined();
  expect(originalError?.statusCode).toBe(403);
  expect(originalError?.translation).toBe('Errors.TenantScopeViolation');
};

describe('business-partner-portal/partner-contact — tenant isolation end to end (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let token: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-tenant-scope-keys-'));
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

    // Tenants — `row_id` omitted (out-of-band default, see file header); `code` is nullable.
    await db.execute(sql`
      INSERT INTO iam_tenant (id, name, is_active)
      VALUES (${TENANT_A_ID}, ${`E2E Tenant A ${RUN_KEY}`}, true)
    `);
    await db.execute(sql`
      INSERT INTO iam_tenant (id, name, is_active)
      VALUES (${TENANT_B_ID}, ${`E2E Tenant B ${RUN_KEY}`}, true)
    `);

    // Business partners — no FK on tenant_id (see file header); `row_id`/`type` have DB defaults.
    await db.execute(sql`
      INSERT INTO business_partner_portal_business_partner (id, tenant_id, email, created_at)
      VALUES (${BP_A_ID}, ${TENANT_A_ID}, ${`bp-a-${RUN_KEY}@e2e-tenant-scope.test`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO business_partner_portal_business_partner (id, tenant_id, email, created_at)
      VALUES (${BP_B_ID}, ${TENANT_B_ID}, ${`bp-b-${RUN_KEY}@e2e-tenant-scope.test`}, NOW())
    `);

    // Partner contacts — one per tenant. `is_principal`/`is_active`/`is_user` all default.
    await db.execute(sql`
      INSERT INTO business_partner_portal_partner_contact
        (id, tenant_id, business_partner_id, first_name, last_name, email, created_at)
      VALUES
        (${CONTACT_A_ID}, ${TENANT_A_ID}, ${BP_A_ID}, 'Tenant', 'A-Contact',
         ${`contact-a-${RUN_KEY}@e2e-tenant-scope.test`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO business_partner_portal_partner_contact
        (id, tenant_id, business_partner_id, first_name, last_name, email, created_at)
      VALUES
        (${CONTACT_B_ID}, ${TENANT_B_ID}, ${BP_B_ID}, 'Tenant', 'B-Contact',
         ${`contact-b-${RUN_KEY}@e2e-tenant-scope.test`}, NOW())
    `);

    // The caller — `dTenants = [TENANT_A_ID]` ONLY. `client_id` carries no FK (see file header).
    const dPermissions = JSON.stringify({ all: [GET_PERMISSION, CREATE_PERMISSION, UPDATE_PERMISSION] });
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-tenant-scope-${RUN_KEY}@test.local`}, ${`e2e-tenant-scope-${RUN_KEY}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[${TENANT_A_ID}]::uuid[], NOW()
      )
    `);

    token = (await jwtSigner.signAccess({ aci: ACCOUNT_ID })).token;
  }, 60_000);

  /**
   * COMPLETE-ON-FAILURE cleanup (mirrors `masked-property-query-guard.e2e-spec.ts`): a plain
   * sequence of `await`s would abort on the FIRST rejection and skip both the remaining deletes
   * and `app.close()` — leaking rows in a database other concurrently-running agents share, on
   * top of a hanging Nest app with no `--forceExit` in the runner. Every statement is attempted,
   * failures are collected and reported together, and the close happens in a `finally`.
   */
  afterAll(async () => {
    const failures: string[] = [];
    if (db) {
      const statements: SQL[] = [
        sql`DELETE FROM business_partner_portal_partner_contact WHERE id IN (${CONTACT_A_ID}, ${CONTACT_B_ID}, ${REJECTED_CREATE_ID}, ${FOREIGN_PARENT_CREATE_ID}, ${CONTACT_A_WITH_FOREIGN_PARENT_ID})`,
        sql`DELETE FROM business_partner_portal_business_partner WHERE id IN (${BP_A_ID}, ${BP_B_ID})`,
        sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID} OR email = ${`foreign-parent-${RUN_KEY}@e2e-tenant-scope.test`}`,
        sql`DELETE FROM iam_tenant WHERE id IN (${TENANT_A_ID}, ${TENANT_B_ID})`,
      ];
      for (const statement of statements) {
        try {
          await db.execute(statement);
        } catch (error) {
          failures.push(error instanceof Error ? error.message : String(error));
        }
      }
    }

    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();

    if (failures.length > 0) {
      throw new Error(`e2e cleanup left rows behind:\n- ${failures.join('\n- ')}`);
    }
  }, 30_000);

  const graphql = (body: { query: string; variables?: Record<string, unknown> }) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send(body);

  // ──────────────────────────────────────────────────────────────────────────────────────────
  // 8.1 — the read half: paginate / get / find return only the A row; find-by-id on B is
  // not-found; count excludes the B row.
  // ──────────────────────────────────────────────────────────────────────────────────────────
  describe('8.1 — reads are scoped to the caller tenant with no filter of its own', () => {
    it('paginate: total/count exclude the B row, and rows contains only the A row', async () => {
      const QUERY = `query {
        businessPartnerPortalPaginatePartnerContacts { total count rows }
      }`;

      const res = await graphql({ query: QUERY });

      expect(res.body.errors).toBeUndefined();
      const pagination = res.body.data.businessPartnerPortalPaginatePartnerContacts;
      expect(pagination.count).toBe(1);
      expect(pagination.total).toBe(1);
      const ids = (pagination.rows as { id: string }[]).map((r) => r.id);
      expect(ids).toEqual([CONTACT_A_ID]);
      expect(ids).not.toContain(CONTACT_B_ID);
    });

    it('get: returns only the A row', async () => {
      const QUERY = `query {
        businessPartnerPortalGetPartnerContacts { id tenantId }
      }`;

      const res = await graphql({ query: QUERY });

      expect(res.body.errors).toBeUndefined();
      const rows = res.body.data.businessPartnerPortalGetPartnerContacts as {
        id: string;
        tenantId: string;
      }[];
      expect(rows).toHaveLength(1);
      expect(rows[0].id).toBe(CONTACT_A_ID);
      expect(rows[0].tenantId).toBe(TENANT_A_ID);
    });

    it('find: resolves the A row when filtered by its own id', async () => {
      const QUERY = `query ($query: QueryStatementInput) {
        businessPartnerPortalFindPartnerContact(query: $query) { id tenantId }
      }`;

      const res = await graphql({
        query: QUERY,
        variables: { query: { where: { id: { eq: CONTACT_A_ID } } } },
      });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalFindPartnerContact.id).toBe(CONTACT_A_ID);
    });

    it('find: rejects as not-found when filtered by the B row id (invisible, not just filtered)', async () => {
      const QUERY = `query ($query: QueryStatementInput) {
        businessPartnerPortalFindPartnerContact(query: $query) { id }
      }`;

      const res = await graphql({
        query: QUERY,
        variables: { query: { where: { id: { eq: CONTACT_B_ID } } } },
      });

      expect(res.body.data?.businessPartnerPortalFindPartnerContact ?? null).toBeNull();
      expect(res.body.errors?.[0]?.message).toContain('not found');
    });

    it('find-by-id: the B row yields a not-found outcome, disclosing none of its fields', async () => {
      const QUERY = `query ($id: ID) {
        businessPartnerPortalFindPartnerContactById(id: $id) { id firstName lastName email }
      }`;

      const res = await graphql({ query: QUERY, variables: { id: CONTACT_B_ID } });

      expect(res.body.data?.businessPartnerPortalFindPartnerContactById ?? null).toBeNull();
      expect(res.body.errors?.[0]?.message).toContain('not found');
      expect(JSON.stringify(res.body)).not.toContain('B-Contact');
    });

    it('find-by-id: the A row resolves normally', async () => {
      const QUERY = `query ($id: ID) {
        businessPartnerPortalFindPartnerContactById(id: $id) { id lastName }
      }`;

      const res = await graphql({ query: QUERY, variables: { id: CONTACT_A_ID } });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalFindPartnerContactById).toEqual({
        id: CONTACT_A_ID,
        lastName: 'A-Contact',
      });
    });
  });

  // ──────────────────────────────────────────────────────────────────────────────────────────
  // 8.2 — the write half: creating in a foreign tenant, and moving an existing row into one,
  // are both rejected — and NOTHING is persisted (asserted against the database, not just the
  // HTTP status).
  // ──────────────────────────────────────────────────────────────────────────────────────────
  describe('8.2 — writes targeting a foreign tenant are rejected and persist nothing', () => {
    it('create: a payload whose tenantId is the foreign tenant B is rejected, and no row is persisted', async () => {
      const MUTATION = `mutation ($payload: BusinessPartnerPortalCreatePartnerContactInput!) {
        businessPartnerPortalCreatePartnerContact(payload: $payload) { id }
      }`;

      const res = await graphql({
        query: MUTATION,
        variables: {
          payload: {
            id: REJECTED_CREATE_ID,
            tenantId: TENANT_B_ID, // foreign — outside the caller's {TENANT_A_ID} scope
            businessPartnerId: BP_A_ID,
            firstName: 'Should',
            lastName: 'NeverPersist',
            email: `rejected-${RUN_KEY}@e2e-tenant-scope.test`,
            isPrincipal: false,
            isActive: true,
            isUser: false,
          },
        },
      });

      expectTenantScopeViolation(res.body);

      const persisted = await selectRows(
        db,
        sql`SELECT id FROM business_partner_portal_partner_contact WHERE id = ${REJECTED_CREATE_ID}`,
      );
      expect(persisted).toHaveLength(0);
    });

    it('updateById: moving the A row to the foreign tenant B is rejected, and the stored row is unchanged', async () => {
      const MUTATION = `mutation ($payload: BusinessPartnerPortalUpdatePartnerContactByIdInput!) {
        businessPartnerPortalUpdatePartnerContactById(payload: $payload) { id }
      }`;

      const res = await graphql({
        query: MUTATION,
        variables: { payload: { id: CONTACT_A_ID, tenantId: TENANT_B_ID } },
      });

      expectTenantScopeViolation(res.body);

      const rows = await selectRows(
        db,
        sql`SELECT tenant_id FROM business_partner_portal_partner_contact WHERE id = ${CONTACT_A_ID}`,
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['tenant_id']).toBe(TENANT_A_ID);
    });

    // ────────────────────────────────────────────────────────────────────────────────────────
    // The ROW-TAKEOVER case: the inverse of the test above. There the caller's PAYLOAD named a
    // foreign tenant and @TenantPolicy alone was enough to catch it. Here the payload's tenantId
    // is the caller's OWN tenant A — @TenantPolicy's value-level check passes — but the id being
    // targeted belongs to tenant B, a row the caller does not own. Without a row-level guard
    // (@TenantConstraint) the update reaches the B row unfiltered by tenant and moves it into A:
    // a cross-tenant write plus row takeover. This is AC3 of Backlog task T-65 ("no lee ni
    // ESCRIBE la fila"), asserted at the ROW, not the payload VALUE.
    //
    // @TenantConstraint SCOPES the query rather than throwing a distinguishable authorization
    // error (that is @TenantPolicy's job, for the payload-value case above) — so the observable
    // outcome here is "no such row reachable", the same not-found shape 8.1 already asserts for
    // reads, never disclosing that a same-id row exists in another tenant.
    // ────────────────────────────────────────────────────────────────────────────────────────
    it('updateById: targeting the foreign B row with an in-scope payload tenantId yields not-found, and the B row is byte-unchanged', async () => {
      const MUTATION = `mutation ($payload: BusinessPartnerPortalUpdatePartnerContactByIdInput!) {
        businessPartnerPortalUpdatePartnerContactById(payload: $payload) { id }
      }`;

      const res = await graphql({
        query: MUTATION,
        // tenantId is TENANT_A_ID — inside the caller's OWN scope. Only the TARGET id (B's row)
        // is foreign. @TenantPolicy sees nothing wrong with this payload on its own.
        variables: { payload: { id: CONTACT_B_ID, tenantId: TENANT_A_ID } },
      });

      expect(res.body.data?.businessPartnerPortalUpdatePartnerContactById ?? null).toBeNull();
      expect(res.body.errors?.[0]?.message).toContain('not found');

      const rows = await selectRows(
        db,
        sql`SELECT tenant_id, last_name FROM business_partner_portal_partner_contact WHERE id = ${CONTACT_B_ID}`,
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['tenant_id']).toBe(TENANT_B_ID);
      expect(rows[0]['last_name']).toBe('B-Contact');
    });

    it('update (bulk): a query naming the foreign B row with an in-scope payload tenantId matches nothing, and the B row is byte-unchanged', async () => {
      const MUTATION = `mutation (
        $payload: BusinessPartnerPortalUpdatePartnerContactsInput!
        $query: QueryStatementInput
      ) {
        businessPartnerPortalUpdatePartnerContacts(payload: $payload, query: $query) { id }
      }`;

      const res = await graphql({
        query: MUTATION,
        variables: {
          payload: { tenantId: TENANT_A_ID, lastName: 'Hijacked' },
          query: { where: { id: { eq: CONTACT_B_ID } } },
        },
      });

      // The tenant predicate ANDs with the caller's query — a query that ONLY resolves to a
      // foreign row is narrowed to nothing. No error: an empty bulk update is not a caller
      // mistake, it is the tenant-scoped query correctly matching zero rows.
      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalUpdatePartnerContacts).toEqual([]);

      const rows = await selectRows(
        db,
        sql`SELECT tenant_id, last_name FROM business_partner_portal_partner_contact WHERE id = ${CONTACT_B_ID}`,
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['tenant_id']).toBe(TENANT_B_ID);
      expect(rows[0]['last_name']).toBe('B-Contact');
    });
  });

  // ──────────────────────────────────────────────────────────────────────────────────────────
  // 8.3 — the override attempt: THIS is the criterion's real subject. The A-scoped caller
  // supplies its OWN `constraint` naming tenant B, and separately its OWN `queryStatement`
  // disjunction, and in both cases the B row stays invisible.
  //
  // Mechanism cited per the task: `packages/core-back/src/infrastructure/persistence/drizzle/
  // drizzle.criteria.ts:204-224` (`mergeQueryConstraintStatement`). It combines the caller's
  // `where` (whichever of `query`/`constraint` supplies one) and the server's
  // `constraint.where` — itself already `{ and: [callerConstraint.where, tenantWhere] }` per
  // `TenantConstraint`'s own construction — under an explicit, OUTER `and`, never a shallow
  // merge. A caller's `where` can therefore narrow the eventual predicate but can never cancel
  // the tenant clause sitting alongside it in the same conjunction.
  //
  // The disjunction case is the one the legacy `lodash.merge` implementation got wrong:
  // `_.merge` combines arrays BY INDEX, so a tenant predicate merged into a caller's
  // `or: [{A},{B},{C}]` landed on the FIRST operand only, leaving the rest unscoped. The
  // current implementation never merges into the caller's object — it builds a NEW `and`
  // wrapper — so this test is what keeps that regression from coming back unnoticed.
  // ──────────────────────────────────────────────────────────────────────────────────────────
  describe('8.3 — the caller cannot widen the scope through its own constraint or disjunction', () => {
    it('constraint naming the foreign tenant B returns no rows (narrows, never cancels)', async () => {
      const QUERY = `query ($constraint: QueryStatementInput) {
        businessPartnerPortalGetPartnerContacts(constraint: $constraint) { id }
      }`;

      const res = await graphql({
        query: QUERY,
        variables: { constraint: { where: { tenantId: { eq: TENANT_B_ID } } } },
      });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalGetPartnerContacts).toEqual([]);
    });

    it('a caller disjunction that never mentions tenantId still excludes every B row', async () => {
      const QUERY = `query ($query: QueryStatementInput) {
        businessPartnerPortalGetPartnerContacts(query: $query) { id tenantId }
      }`;

      // Neither operand of this OR mentions the tenant column at all — matches BOTH seeded
      // rows on its own. If the tenant predicate were merged by index (the legacy `_.merge`
      // bug), it would land on the FIRST operand only and the B row would leak through the
      // second. The current implementation wraps the WHOLE disjunction in one AND operand
      // alongside the tenant predicate, so it never can.
      const res = await graphql({
        query: QUERY,
        variables: {
          query: {
            where: {
              or: [{ isActive: { eq: true } }, { isActive: { eq: false } }],
            },
          },
        },
      });

      expect(res.body.errors).toBeUndefined();
      const rows = res.body.data.businessPartnerPortalGetPartnerContacts as {
        id: string;
        tenantId: string;
      }[];
      expect(rows.map((r) => r.id)).toEqual([CONTACT_A_ID]);
      expect(rows.every((r) => r.tenantId === TENANT_A_ID)).toBe(true);
    });
  });

  // ──────────────────────────────────────────────────────────────────────────────────────────
  // 8.4 — FIX 1 (judgment-day round 1): a payload whose OWN tenantId is in the caller's scope
  // still gets rejected once the business-partner it names resolves to a FOREIGN tenant.
  // `@TenantPolicy` alone (8.2 above) only checks the tenantId the CLIENT sends — it cannot see
  // that `business-partner-portal-iam-provisioning.service.ts` later overwrites that value with
  // the parent business-partner's REAL tenant. Without the guard this fix adds, that overwrite
  // would silently re-target the write at tenant B, isUser=true would provision an IamAccount
  // inside it, and the caller would never see a rejection tied to the tenant it targeted.
  // ──────────────────────────────────────────────────────────────────────────────────────────
  describe('8.4 — a payload resolving (via businessPartnerId) to a foreign tenant is rejected, even when its own tenantId is in scope', () => {
    // Seeded HERE (not in the top-level beforeAll) so it never inflates the row counts 8.1/8.3
    // assert against — a row whose OWN tenant_id is A (in the caller's scope — findable) but
    // whose business_partner_id points at the FOREIGN partner BP_B. Only reachable via a direct
    // seed (see file header on why a real create/update can never produce this today — this
    // fixture stands in for a data anomaly / the pre-fix window), which is exactly the guard's
    // job to also cover.
    beforeAll(async () => {
      await db.execute(sql`
        INSERT INTO business_partner_portal_partner_contact
          (id, tenant_id, business_partner_id, first_name, last_name, email, created_at)
        VALUES
          (${CONTACT_A_WITH_FOREIGN_PARENT_ID}, ${TENANT_A_ID}, ${BP_B_ID}, 'Tenant',
           'A-ForeignParent-Contact', ${`contact-a-foreign-parent-${RUN_KEY}@e2e-tenant-scope.test`}, NOW())
      `);
    });

    afterAll(async () => {
      await db.execute(
        sql`DELETE FROM business_partner_portal_partner_contact WHERE id = ${CONTACT_A_WITH_FOREIGN_PARENT_ID}`,
      );
    });

    it('create: tenantId is the caller\'s OWN tenant A, but businessPartnerId names the foreign partner BP_B — rejected, no row and no IamAccount persisted', async () => {
      const MUTATION = `mutation ($payload: BusinessPartnerPortalCreatePartnerContactInput!) {
        businessPartnerPortalCreatePartnerContact(payload: $payload) { id }
      }`;

      const res = await graphql({
        query: MUTATION,
        variables: {
          payload: {
            id: FOREIGN_PARENT_CREATE_ID,
            tenantId: TENANT_A_ID, // in scope — @TenantPolicy alone would let this through
            businessPartnerId: BP_B_ID, // resolves to the FOREIGN tenant B
            firstName: 'Should',
            lastName: 'NeverPersist',
            email: `foreign-parent-${RUN_KEY}@e2e-tenant-scope.test`,
            isPrincipal: false,
            isActive: true,
            isUser: true,
            password: 'hunter2',
          },
        },
      });

      expectTenantScopeViolation(res.body);

      const persistedContact = await selectRows(
        db,
        sql`SELECT id FROM business_partner_portal_partner_contact WHERE id = ${FOREIGN_PARENT_CREATE_ID}`,
      );
      expect(persistedContact).toHaveLength(0);

      const persistedAccount = await selectRows(
        db,
        sql`SELECT id FROM iam_account WHERE email = ${`foreign-parent-${RUN_KEY}@e2e-tenant-scope.test`}`,
      );
      expect(persistedAccount).toHaveLength(0);
    });

    it('updateById: the resolved (already-persisted) parent business-partner is foreign — rejected, and the row is byte-unchanged', async () => {
      const MUTATION = `mutation ($payload: BusinessPartnerPortalUpdatePartnerContactByIdInput!) {
        businessPartnerPortalUpdatePartnerContactById(payload: $payload) { id }
      }`;

      const res = await graphql({
        query: MUTATION,
        // The row itself is in scope (tenant A, findable) and the payload's OWN tenantId is the
        // caller's own tenant A too — @TenantPolicy alone sees nothing wrong. Only the
        // (already-persisted) businessPartnerId this row was seeded with is foreign.
        variables: {
          payload: { id: CONTACT_A_WITH_FOREIGN_PARENT_ID, tenantId: TENANT_A_ID, lastName: 'Hijacked' },
        },
      });

      expectTenantScopeViolation(res.body);

      const rows = await selectRows(
        db,
        sql`SELECT last_name FROM business_partner_portal_partner_contact WHERE id = ${CONTACT_A_WITH_FOREIGN_PARENT_ID}`,
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]['last_name']).toBe('A-ForeignParent-Contact');
    });
  });
});
