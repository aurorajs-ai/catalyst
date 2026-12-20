/**
 * E2E acceptance test — tenant isolation on `partner-contact`.
 *
 * Proves the tenant filter actually FILTERS — not merely that it is emitted. Unit tests over the
 * decorators in isolation and template assertions over the generated `.eta` output both stop at
 * "the filter is attached"; this suite proves it runs, end to end, through the REAL generated
 * resolvers of `business-partner-portal/partner-contact`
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
 * Transport scope: GraphQL for the row-scoping cases (`@TenantConstraint`/`@TenantPolicy` wrap the
 * resolver AND the controller with the identical implementation, and a unit spec asserts that both
 * emit the same decorator arguments). The relation-traversal and admin-shape cases (T-241) run over
 * GraphQL AND REST, since each transport has its own generated call site.
 *
 * `OAUTH_STRATEGY=local-provider` + an ephemeral RSA keypair + `JWT_SIGNER` are used to mint a
 * real, guard-passing access token — same harness as `masked-property-query-guard.e2e-spec.ts`.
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

// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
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
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

const GET_PERMISSION = 'businessPartnerPortal.partnerContact.get';
const CREATE_PERMISSION = 'businessPartnerPortal.partnerContact.create';
const UPDATE_PERMISSION = 'businessPartnerPortal.partnerContact.update';
const DELETE_PERMISSION = 'businessPartnerPortal.partnerContact.delete';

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

// ── Oracle fixtures: one legal entity linked to BOTH business partners, and a partner payment
// method with an IBAN on the FOREIGN partner BP_B. Walking contact A → BP_A → legal entity → BP_B →
// payment methods reaches that IBAN, so a relation traversal that were NOT rejected would answer
// yes/no about tenant B's data through `total` ──────────────────────────────────────────────────
const LEGAL_ENTITY_ID = randomUUID();
const PAYMENT_METHOD_ID = randomUUID();
const PARTNER_PAYMENT_METHOD_ID = randomUUID();
const FOREIGN_IBAN = 'ES1200000000000000000000';

// ── The caller — scoped to tenant A only ────────────────────────────────────────────────────────
const ACCOUNT_ID = randomUUID();

// ── An id used only by the create-rejection test below — must NEVER be persisted ───────────────
const REJECTED_CREATE_ID = randomUUID();

// ── Indirect-scope fixtures: the payload's OWN tenantId is in-scope, but the business-partner it names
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
    await app.listen(0, '127.0.0.1');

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
    const dPermissions = JSON.stringify({
      all: [GET_PERMISSION, CREATE_PERMISSION, UPDATE_PERMISSION, DELETE_PERMISSION],
    });
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-tenant-scope-${RUN_KEY}@test.local`}, ${`e2e-tenant-scope-${RUN_KEY}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[${TENANT_A_ID}]::uuid[], NOW()
      )
    `);

    // The admin list loads `account`: link the caller's own account to contact A so the relation
    // comes back populated.
    await db.execute(sql`
      UPDATE business_partner_portal_partner_contact SET account_id = ${ACCOUNT_ID} WHERE id = ${CONTACT_A_ID}
    `);

    // Oracle fixtures (see the constants above). `country_id` is NOT NULL: reuse any seeded country.
    const [country] = await selectRows(db, sql`SELECT id FROM common_country LIMIT 1`);
    await db.execute(sql`
      INSERT INTO business_partner_portal_legal_entity (id, code, name, tin, country_id, created_at)
      VALUES (${LEGAL_ENTITY_ID}, ${`E2E-LE-${RUN_KEY}`}, ${`E2E Legal Entity ${RUN_KEY}`},
        ${`TIN-LE-${RUN_KEY}`}, ${country.id as string}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO business_partner_portal_business_partner_legal_entity (business_partner_id, legal_entity_id)
      VALUES (${BP_A_ID}, ${LEGAL_ENTITY_ID}), (${BP_B_ID}, ${LEGAL_ENTITY_ID})
    `);
    await db.execute(sql`
      INSERT INTO business_partner_portal_partner_payment_method
        (id, business_partner_id, payment_method_id, iban, created_at)
      VALUES (${PARTNER_PAYMENT_METHOD_ID}, ${BP_B_ID}, ${PAYMENT_METHOD_ID}, ${FOREIGN_IBAN}, NOW())
    `);

    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_ID })).token;
  }, 60_000);

  /**
   * COMPLETE-ON-FAILURE cleanup (mirrors `masked-property-query-guard.e2e-spec.ts`): a plain
   * sequence of `await`s would abort on the FIRST rejection and skip both the remaining deletes
   * and `app.close()` — leaking rows in a database other concurrently-running agents share, on
   * top of a hanging Nest app with no `--forceExit` in the runner. Every statement is attempted,
   * failures are collected and reported together, and the close happens in a `finally`.
   */
  afterAll(async () => {
    if (db) await deleteAccessTokenFixtures(db);
    const failures: string[] = [];
    if (db) {
      const statements: SQL[] = [
        sql`DELETE FROM business_partner_portal_partner_payment_method WHERE id = ${PARTNER_PAYMENT_METHOD_ID}`,
        sql`DELETE FROM business_partner_portal_business_partner_legal_entity WHERE legal_entity_id = ${LEGAL_ENTITY_ID}`,
        sql`DELETE FROM business_partner_portal_legal_entity WHERE id = ${LEGAL_ENTITY_ID}`,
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
  // Reads: paginate / get / find return only the A row; find-by-id on B is not-found; count
  // excludes the B row.
  // ──────────────────────────────────────────────────────────────────────────────────────────
  describe('reads are scoped to the caller tenant with no filter of its own', () => {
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
  // Writes: creating in a foreign tenant, and moving an existing row into one, are both
  // rejected — and NOTHING is persisted (asserted against the database, not just the HTTP
  // status).
  // ──────────────────────────────────────────────────────────────────────────────────────────
  describe('writes targeting a foreign tenant are rejected and persist nothing', () => {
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
    // a cross-tenant write plus row takeover — asserted at the ROW, not the payload VALUE.
    //
    // @TenantConstraint SCOPES the query rather than throwing a distinguishable authorization
    // error (that is @TenantPolicy's job, for the payload-value case above) — so the observable
    // outcome here is "no such row reachable", the same not-found shape the read tests above
    // already assert, never disclosing that a same-id row exists in another tenant.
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

    // The payload carries no tenantId: the bulk path rejects that property outright, and this case
    // is about the tenant predicate narrowing the caller's query.
    it('update (bulk): a query naming the foreign B row matches nothing, and the B row is byte-unchanged', async () => {
      const MUTATION = `mutation (
        $payload: BusinessPartnerPortalUpdatePartnerContactsInput!
        $query: QueryStatementInput
      ) {
        businessPartnerPortalUpdatePartnerContacts(payload: $payload, query: $query) { id }
      }`;

      const res = await graphql({
        query: MUTATION,
        variables: {
          payload: { lastName: 'Hijacked' },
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
  // The override attempt: THIS is the criterion's real subject. The A-scoped caller supplies
  // its OWN `constraint` naming tenant B, and separately its OWN `queryStatement` disjunction,
  // and in both cases the B row stays invisible.
  //
  // Mechanism: `mergeQueryConstraintStatement`, in
  // `packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts`. It combines
  // the caller's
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
  describe('the caller cannot widen the scope through its own constraint or disjunction', () => {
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
  // Indirect scope: a payload whose OWN tenantId is in the caller's scope still gets rejected
  // once the business-partner it names resolves to a FOREIGN tenant. `@TenantPolicy` alone (the
  // write tests above) only checks the tenantId the CLIENT sends — it cannot see that
  // `business-partner-portal-iam-provisioning.service.ts` later overwrites that value with the
  // parent business-partner's REAL tenant. Without the guard this fix adds, that overwrite
  // would silently re-target the write at tenant B, isUser=true would provision an IamAccount
  // inside it, and the caller would never see a rejection tied to the tenant it targeted.
  // ──────────────────────────────────────────────────────────────────────────────────────────
  describe('a payload resolving (via businessPartnerId) to a foreign tenant is rejected, even when its own tenantId is in scope', () => {
    // Seeded HERE (not in the top-level beforeAll) so it never inflates the row counts the read
    // and override-attempt tests above assert against — a row whose OWN tenant_id is A (in the
    // caller's scope — findable) but
    // whose business_partner_id points at the FOREIGN partner BP_B. Only reachable via a direct
    // seed (see file header on why a real create/update can never produce this today — this
    // fixture stands in for a data anomaly), which the guard has to cover all the same.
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

    it("create: tenantId is the caller's OWN tenant A, but businessPartnerId names the foreign partner BP_B — rejected, no row and no IamAccount persisted", async () => {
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
          payload: {
            id: CONTACT_A_WITH_FOREIGN_PARENT_ID,
            tenantId: TENANT_A_ID,
            lastName: 'Hijacked',
          },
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

  // ──────────────────────────────────────────────────────────────────────────────────────────
  // Relation traversal (T-241). A relation key inside `where` compiles to an EXISTS with no tenant
  // filter, and `total` turns it into a yes/no oracle over other tenants' data: here, "does any
  // business partner reachable through my partner's legal entities hold an ES12… IBAN?" — true
  // because BP_B (tenant B) does. `@TenantConstraint` rejects every relation the module did not
  // declare traversable, in the query AND in the client constraint, before any data is read.
  //
  // Each case is asserted as a 400 with `Errors.TenantScopeQueryRejected` that discloses only the
  // offending path (no IBAN, no tenant id). Removing the check makes every one of them answer 200.
  // ──────────────────────────────────────────────────────────────────────────────────────────
  describe('relation traversal outside the declared relations is rejected (oracle)', () => {
    const REJECTED = 'Errors.TenantScopeQueryRejected';

    const ORACLES: { label: string; statement: Record<string, unknown> }[] = [
      {
        label:
          'a where crossing businessPartner → legalEntities → businessPartners → payment methods',
        statement: {
          where: {
            businessPartner: {
              legalEntities: {
                businessPartners: { partnerPaymentMethods: { iban: { iLike: 'ES12%' } } },
              },
            },
          },
        },
      },
      {
        label: 'a where crossing businessPartner → partnerPaymentMethods',
        statement: {
          where: { businessPartner: { partnerPaymentMethods: { iban: { iLike: 'ES12%' } } } },
        },
      },
      {
        label: 'a relations block loading businessPartner → partnerPaymentMethods',
        statement: {
          relations: { businessPartner: { relations: { partnerPaymentMethods: true } } },
        },
      },
      {
        label: 'a dotted order across businessPartner → legalEntities',
        statement: { order: [{ field: 'businessPartner.legalEntities.name', dir: 'asc' }] },
      },
    ];

    type Surface = 'query' | 'constraint';
    type Call = {
      gql: { query: string; variables: Record<string, unknown> };
      rest: () => request.Test;
    };

    const withToken = (test: request.Test) =>
      test.set('Authorization', `Bearer ${token}`).set('Content-Type', 'application/json');
    const server = () => app.getHttpServer();

    const ARGS = '$query: QueryStatementInput, $constraint: QueryStatementInput';
    const PASS = 'query: $query, constraint: $constraint';

    // Which surfaces each operation exposes: find-by-id and delete-by-id carry no `query`.
    const OPERATIONS: {
      name: string;
      surfaces: Surface[];
      build: (surface: Surface, statement: Record<string, unknown>) => Call;
    }[] = [
      {
        name: 'paginate',
        surfaces: ['query', 'constraint'],
        build: (surface, statement) => ({
          gql: {
            query: `query (${ARGS}) { businessPartnerPortalPaginatePartnerContacts(${PASS}) { total rows } }`,
            variables: { [surface]: statement },
          },
          rest: () =>
            withToken(
              request(server()).post('/business-partner-portal/partner-contacts/paginate'),
            ).send({ [surface]: statement }),
        }),
      },
      {
        name: 'get',
        surfaces: ['query', 'constraint'],
        build: (surface, statement) => ({
          gql: {
            query: `query (${ARGS}) { businessPartnerPortalGetPartnerContacts(${PASS}) { id } }`,
            variables: { [surface]: statement },
          },
          rest: () =>
            withToken(request(server()).post('/business-partner-portal/partner-contacts/get')).send(
              {
                [surface]: statement,
              },
            ),
        }),
      },
      {
        name: 'find',
        surfaces: ['query', 'constraint'],
        build: (surface, statement) => ({
          gql: {
            query: `query (${ARGS}) { businessPartnerPortalFindPartnerContact(${PASS}) { id } }`,
            variables: { [surface]: statement },
          },
          rest: () =>
            withToken(request(server()).post('/business-partner-portal/partner-contact/find')).send(
              {
                [surface]: statement,
              },
            ),
        }),
      },
      {
        name: 'find-by-id',
        surfaces: ['constraint'],
        build: (_surface, statement) => ({
          gql: {
            query: `query ($id: ID, $constraint: QueryStatementInput) {
              businessPartnerPortalFindPartnerContactById(id: $id, constraint: $constraint) { id }
            }`,
            variables: { id: CONTACT_A_ID, constraint: statement },
          },
          rest: () =>
            withToken(
              request(server()).post(
                `/business-partner-portal/partner-contact/find/${CONTACT_A_ID}`,
              ),
            ).send({ constraint: statement }),
        }),
      },
      {
        name: 'update (bulk)',
        surfaces: ['query', 'constraint'],
        build: (surface, statement) => ({
          gql: {
            query: `mutation ($payload: BusinessPartnerPortalUpdatePartnerContactsInput!, ${ARGS}) {
              businessPartnerPortalUpdatePartnerContacts(payload: $payload, ${PASS}) { id }
            }`,
            variables: { payload: { lastName: 'Hijacked' }, [surface]: statement },
          },
          rest: () =>
            withToken(
              request(server()).put('/business-partner-portal/partner-contacts/update'),
            ).send({
              payload: { lastName: 'Hijacked' },
              [surface]: statement,
            }),
        }),
      },
      {
        name: 'delete-by-id',
        surfaces: ['constraint'],
        build: (_surface, statement) => ({
          gql: {
            query: `mutation ($id: ID!, $constraint: QueryStatementInput) {
              businessPartnerPortalDeletePartnerContactById(id: $id, constraint: $constraint) { id }
            }`,
            variables: { id: CONTACT_A_ID, constraint: statement },
          },
          rest: () =>
            withToken(
              request(server()).delete(
                `/business-partner-portal/partner-contact/delete/${CONTACT_A_ID}`,
              ),
            ).send({ constraint: statement }),
        }),
      },
    ];

    const expectNoLeak = (body: unknown) => {
      const serialized = JSON.stringify(body).toLowerCase();
      expect(serialized).not.toContain('iban');
      expect(serialized).not.toContain('es12');
      expect(serialized).not.toContain(TENANT_B_ID.toLowerCase());
    };

    const cases = OPERATIONS.flatMap((operation) =>
      operation.surfaces.flatMap((surface) =>
        ORACLES.map((oracle) => ({ operation, surface, oracle })),
      ),
    );

    it.each(cases)(
      'GraphQL $operation.name: $oracle.label in `$surface` answers 400',
      async ({ operation, surface, oracle }) => {
        const { gql } = operation.build(surface, oracle.statement);

        const res = await graphql(gql);

        const originalError = res.body.errors?.[0]?.extensions?.originalError;
        expect(originalError?.statusCode).toBe(400);
        expect(originalError?.translation).toBe(REJECTED);
        expect(originalError?.params?.path).toEqual(
          expect.stringMatching(new RegExp(`^${surface}\\.`)),
        );
        expectNoLeak(res.body);
      },
    );

    it.each(cases)(
      'REST $operation.name: $oracle.label in `$surface` answers 400',
      async ({ operation, surface, oracle }) => {
        const res = await operation.build(surface, oracle.statement).rest();

        expect(res.status).toBe(400);
        expect(res.body.translation).toBe(REJECTED);
        expect(res.body.params.path).toEqual(expect.stringMatching(new RegExp(`^${surface}\\.`)));
        expectNoLeak(res.body);
      },
    );

    it('names only the offending node of a where oracle', async () => {
      const paginate = OPERATIONS.find((candidate) => candidate.name === 'paginate')!;

      const res = await paginate.build('query', ORACLES[1].statement).rest();

      expect(res.body.params).toEqual({
        path: 'query.where.businessPartner.partnerPaymentMethods',
      });
    });

    // An aggregated row has no identity: the `as: 'id'` alias plants the id `attachRelations`
    // would load the relations from. The DSL validator rejects aggregation + relations outright.
    // The validator's `QueryDslError` carries no translation key and the backend has no exception
    // filter, so REST answers a generic 500 and GraphQL surfaces the validator's message.
    describe('aggregation combined with relations is rejected (forged parent id)', () => {
      const FORGED_ID_STATEMENT = {
        aggregation: { fields: [{ fn: 'max', field: 'notes', as: 'id' }] },
        relations: { businessPartner: true, account: true, tenant: true },
      };

      const expectNoForeignRow = (body: unknown) => {
        const serialized = JSON.stringify(body).toLowerCase();
        expect(serialized).not.toContain(CONTACT_B_ID.toLowerCase());
        expect(serialized).not.toContain(TENANT_B_ID.toLowerCase());
        expect(serialized).not.toContain('b-contact');
      };

      it('REST paginate: rejected, and the body carries no row of the other tenant', async () => {
        const paginate = OPERATIONS.find((candidate) => candidate.name === 'paginate')!;

        const res = await paginate.build('query', FORGED_ID_STATEMENT).rest();

        expect(res.status).toBeGreaterThanOrEqual(400);
        expectNoForeignRow(res.body);
      });

      it('GraphQL paginate: rejected with the validator message, and no row of the other tenant', async () => {
        const paginate = OPERATIONS.find((candidate) => candidate.name === 'paginate')!;

        const res = await graphql(paginate.build('query', FORGED_ID_STATEMENT).gql);

        expect(res.body.errors?.[0]?.message).toContain('$.relations');
        expect(res.body.data?.businessPartnerPortalPaginatePartnerContacts ?? null).toBeNull();
        expectNoForeignRow(res.body);
      });
    });

    it('leaves every contact row untouched after the rejected writes', async () => {
      const rows = await selectRows(
        db,
        sql`SELECT id, last_name FROM business_partner_portal_partner_contact
            WHERE id IN (${CONTACT_A_ID}, ${CONTACT_B_ID})`,
      );

      expect(rows.map((row) => row['last_name']).sort()).toEqual(['A-Contact', 'B-Contact']);
    });
  });

  // ──────────────────────────────────────────────────────────────────────────────────────────
  // AC4 — the admin partner-contact list keeps working. This is the EXACT statement the admin
  // screen sends (`usePaginatedDataTable` in `@aurora/composables/presets`): the query carries the
  // `or` search over the searchable columns (relation columns as nested relation objects), the
  // dotted `order` of the sorted column plus the `rowId` fallback, and `relations` from the column
  // definitions (`getRelationsNode`); the constraint MIRRORS `{ where, relations }`. Those three
  // relations are declared traversable in the YAML, so none of it may be rejected.
  // ──────────────────────────────────────────────────────────────────────────────────────────
  describe('the admin partner-contact list statement is accepted (AC4)', () => {
    const ADMIN_RELATIONS = { tenant: true, businessPartner: true, account: true };
    const SEARCH_TERM = `%${RUN_KEY}%`;
    // The searchable columns of `getPartnerContactStandaloneColumns`, in the shape `buildSearchWhere`
    // produces: relation columns become nested relation objects, scalars stay flat.
    const searchWhere = {
      or: [
        { tenant: { name: { iLike: SEARCH_TERM } } },
        { businessPartner: { tin: { iLike: SEARCH_TERM } } },
        { firstName: { iLike: SEARCH_TERM } },
        { lastName: { iLike: SEARCH_TERM } },
        { position: { iLike: SEARCH_TERM } },
        { department: { iLike: SEARCH_TERM } },
        { email: { iLike: SEARCH_TERM } },
        { phone: { iLike: SEARCH_TERM } },
        { mobile: { iLike: SEARCH_TERM } },
        { account: { email: { iLike: SEARCH_TERM } } },
        { notes: { iLike: SEARCH_TERM } },
      ],
    };
    const adminStatement = (orderField: string) => {
      const order = [{ field: orderField, dir: 'asc' }];
      if (orderField !== 'rowId') order.push({ field: 'rowId', dir: 'asc' });

      return {
        query: { where: searchWhere, order, offset: 0, limit: 25, relations: ADMIN_RELATIONS },
        constraint: { where: searchWhere, relations: ADMIN_RELATIONS },
      };
    };

    const expectAdminRows = (pagination: { total: number; rows: Record<string, any>[] }) => {
      expect(pagination.total).toBe(1);
      expect(pagination.rows.map((row) => row.id)).toEqual([CONTACT_A_ID]);
      expect(pagination.rows[0].tenant.name).toBe(`E2E Tenant A ${RUN_KEY}`);
      expect(pagination.rows[0].businessPartner.id).toBe(BP_A_ID);
      expect(pagination.rows[0].account.id).toBe(ACCOUNT_ID);
      expect(JSON.stringify(pagination)).not.toContain(TENANT_B_ID);
    };

    it.each(['businessPartner.tin', 'tenant.name', 'account.email', 'rowId'])(
      'GraphQL paginate: search + order by %s + relations returns only the tenant A row with relations loaded',
      async (orderField) => {
        const res = await graphql({
          query: `query ($query: QueryStatementInput, $constraint: QueryStatementInput) {
            businessPartnerPortalPaginatePartnerContacts(query: $query, constraint: $constraint) { total count rows }
          }`,
          variables: adminStatement(orderField),
        });

        expect(res.body.errors).toBeUndefined();
        expectAdminRows(res.body.data.businessPartnerPortalPaginatePartnerContacts);
      },
    );

    it.each(['businessPartner.tin', 'tenant.name', 'account.email', 'rowId'])(
      'REST paginate: search + order by %s + relations returns only the tenant A row with relations loaded',
      async (orderField) => {
        const res = await request(app.getHttpServer())
          .post('/business-partner-portal/partner-contacts/paginate')
          .set('Authorization', `Bearer ${token}`)
          .send(adminStatement(orderField));

        expect(res.status).toBe(200);
        expectAdminRows(res.body);
      },
    );

    it('GraphQL paginate: the embedded list of a business-partner detail (parent filter) is accepted', async () => {
      const where = { businessPartnerId: { eq: BP_A_ID } };
      const res = await graphql({
        query: `query ($query: QueryStatementInput, $constraint: QueryStatementInput) {
          businessPartnerPortalPaginatePartnerContacts(query: $query, constraint: $constraint) { total rows }
        }`,
        variables: {
          query: {
            where,
            order: [{ field: 'rowId', dir: 'desc' }],
            offset: 0,
            limit: 25,
            relations: ADMIN_RELATIONS,
          },
          constraint: { where, relations: ADMIN_RELATIONS },
        },
      });

      expect(res.body.errors).toBeUndefined();
      const pagination = res.body.data.businessPartnerPortalPaginatePartnerContacts;
      expect(pagination.total).toBe(1);
      expect((pagination.rows as { id: string }[]).map((row) => row.id)).toEqual([CONTACT_A_ID]);
    });

    it('GraphQL find-by-id: the edit dialog fetch (relations in the constraint) is accepted', async () => {
      const res = await graphql({
        query: `query ($id: ID, $constraint: QueryStatementInput) {
          businessPartnerPortalFindPartnerContactById(id: $id, constraint: $constraint) { id }
        }`,
        variables: { id: CONTACT_A_ID, constraint: { relations: ADMIN_RELATIONS } },
      });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalFindPartnerContactById.id).toBe(CONTACT_A_ID);
    });
  });

  // ──────────────────────────────────────────────────────────────────────────────────────────
  // AC4 — a LEGITIMATE in-scope save passes the decorators. The payload is the admin edit dialog's
  // snapshot (`partner-contact-form.component.ts`: every form field, `id` included, no `password`
  // because `isUser` is false) and the call carries NO `constraint` argument. Contact A has
  // `isUser = false` and stays so: no IamAccount is provisioned, synced or deprovisioned
  // (BR-BPP-003), so the only row touched is contact A itself, restored after each case.
  // The bulk `update` endpoint is not covered: the admin UI never calls it (`updateMutation` is
  // generated but wired into no detail config, shell or list), and its handler rejects the
  // provisioning-owned properties the dialog sends.
  // ──────────────────────────────────────────────────────────────────────────────────────────
  describe('an in-scope admin edit save is accepted (AC4)', () => {
    const adminEditPayload = (position: string): Record<string, unknown> => ({
      id: CONTACT_A_ID,
      tenantId: TENANT_A_ID,
      businessPartnerId: BP_A_ID,
      firstName: 'Tenant',
      lastName: 'A-Contact',
      position,
      department: '',
      email: `contact-a-${RUN_KEY}@e2e-tenant-scope.test`,
      phone: '',
      phoneCountryPrefix: '',
      phoneSanitized: '',
      mobile: '',
      mobileCountryPrefix: '',
      mobileSanitized: '',
      isPrincipal: false,
      isActive: true,
      isUser: false,
      accountId: ACCOUNT_ID,
      notes: '',
    });

    const readPosition = async (): Promise<unknown> => {
      const rows = await selectRows(
        db,
        sql`SELECT position FROM business_partner_portal_partner_contact WHERE id = ${CONTACT_A_ID}`,
      );
      expect(rows).toHaveLength(1);

      return rows[0]['position'];
    };

    // Seeded contact A has no position: restore keeps the suite idempotent.
    afterEach(async () => {
      await db.execute(
        sql`UPDATE business_partner_portal_partner_contact SET position = NULL WHERE id = ${CONTACT_A_ID}`,
      );
    });

    it('GraphQL update-by-id: the dialog payload without a constraint saves and persists the change', async () => {
      const position = `GraphQL ${RUN_KEY}`;

      const res = await graphql({
        query: `mutation ($payload: BusinessPartnerPortalUpdatePartnerContactByIdInput!) {
          businessPartnerPortalUpdatePartnerContactById(payload: $payload) { id tenantId position }
        }`,
        variables: { payload: adminEditPayload(position) },
      });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalUpdatePartnerContactById).toMatchObject({
        id: CONTACT_A_ID,
        tenantId: TENANT_A_ID,
        position,
      });
      expect(await readPosition()).toBe(position);
    });

    it('REST update-by-id: the dialog payload without a constraint saves and persists the change', async () => {
      const position = `REST ${RUN_KEY}`;

      const res = await request(app.getHttpServer())
        .put('/business-partner-portal/partner-contact/update')
        .set('Authorization', `Bearer ${token}`)
        .send(adminEditPayload(position));

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: CONTACT_A_ID, tenantId: TENANT_A_ID, position });
      expect(await readPosition()).toBe(position);
    });
  });
  // ──────────────────────────────────────────────────────────────────────────────────────────
  // Delete-by-id reads the row with the client's constraint, then deletes. An `id`-aliased
  // aggregation over a text column must never make the service delete a row other than the one
  // whose id was requested (T-513, mirrors the iam T-510 attack test).
  // ──────────────────────────────────────────────────────────────────────────────────────────
  describe('delete-by-id never deletes a different row when the constraint aliases a column as id', () => {
    const SAME_TENANT_TARGET_ID = randomUUID();
    const SAME_TENANT_VICTIM_ID = randomUUID();
    const CROSS_TENANT_TARGET_ID = randomUUID();
    const CROSS_TENANT_VICTIM_ID = randomUUID();
    const REST_TARGET_ID = randomUUID();
    const REST_VICTIM_ID = randomUUID();
    const CONTROL_FOREIGN_ID = randomUUID();
    const EMPTY_SET_FOREIGN_IDS = [randomUUID(), randomUUID()];
    const insertContact = (
      id: string,
      tenantId: string,
      businessPartnerId: string,
      firstName: string,
    ) =>
      db.execute(sql`
        INSERT INTO business_partner_portal_partner_contact
          (id, tenant_id, business_partner_id, first_name, last_name, email, created_at)
        VALUES (${id}, ${tenantId}, ${businessPartnerId}, ${firstName}, 'Del-Attack',
          ${`del-${id}@e2e-tenant-scope.test`}, NOW())
      `);
    const exists = async (id: string) =>
      (
        await selectRows(
          db,
          sql`SELECT id FROM business_partner_portal_partner_contact WHERE id = ${id}`,
        )
      ).length === 1;
    const DELETE = `mutation ($id: ID!, $constraint: QueryStatementInput) {
      businessPartnerPortalDeletePartnerContactById(id: $id, constraint: $constraint) { id }
    }`;
    const aliasAsId = { aggregation: { fields: [{ fn: 'max', field: 'firstName', as: 'id' }] } };

    beforeAll(async () => {
      // Targets hold the victim's id in `first_name` (varchar(128) fits a UUID).
      await insertContact(SAME_TENANT_VICTIM_ID, TENANT_A_ID, BP_A_ID, 'Victim');
      await insertContact(SAME_TENANT_TARGET_ID, TENANT_A_ID, BP_A_ID, SAME_TENANT_VICTIM_ID);
      await insertContact(CROSS_TENANT_VICTIM_ID, TENANT_B_ID, BP_B_ID, 'Victim');
      await insertContact(CROSS_TENANT_TARGET_ID, TENANT_A_ID, BP_A_ID, CROSS_TENANT_VICTIM_ID);
      await insertContact(REST_VICTIM_ID, TENANT_B_ID, BP_B_ID, 'Victim');
      await insertContact(REST_TARGET_ID, TENANT_A_ID, BP_A_ID, REST_VICTIM_ID);
      await insertContact(CONTROL_FOREIGN_ID, TENANT_B_ID, BP_B_ID, 'Control');
      for (const id of EMPTY_SET_FOREIGN_IDS)
        await insertContact(id, TENANT_B_ID, BP_B_ID, 'Empty');
    });

    afterAll(async () => {
      await db.execute(sql`
        DELETE FROM business_partner_portal_partner_contact WHERE id IN
          (${SAME_TENANT_TARGET_ID}, ${SAME_TENANT_VICTIM_ID}, ${CROSS_TENANT_TARGET_ID}, ${CROSS_TENANT_VICTIM_ID},
           ${REST_TARGET_ID}, ${REST_VICTIM_ID}, ${CONTROL_FOREIGN_ID}, ${EMPTY_SET_FOREIGN_IDS[0]}, ${EMPTY_SET_FOREIGN_IDS[1]})
      `);
    });

    it('same tenant: GraphQL delete of A with an id-aliased aggregation leaves record B alive', async () => {
      const res = await graphql({
        query: DELETE,
        variables: { id: SAME_TENANT_TARGET_ID, constraint: aliasAsId },
      });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalDeletePartnerContactById.id).toBe(
        SAME_TENANT_TARGET_ID,
      );
      expect(await exists(SAME_TENANT_TARGET_ID)).toBe(false);
      expect(await exists(SAME_TENANT_VICTIM_ID)).toBe(true);
    });

    it('cross tenant: GraphQL delete of A with an id-aliased aggregation leaves the other tenant record alive', async () => {
      const res = await graphql({
        query: DELETE,
        variables: { id: CROSS_TENANT_TARGET_ID, constraint: aliasAsId },
      });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalDeletePartnerContactById.id).toBe(
        CROSS_TENANT_TARGET_ID,
      );
      expect(await exists(CROSS_TENANT_TARGET_ID)).toBe(false);
      expect(await exists(CROSS_TENANT_VICTIM_ID)).toBe(true);
    });

    it('REST: the same cross-tenant attack leaves the other tenant record alive', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/business-partner-portal/partner-contact/delete/${REST_TARGET_ID}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ constraint: aliasAsId });

      expect(res.status).toBeGreaterThanOrEqual(200);
      expect(res.status).toBeLessThan(300);
      expect(res.body.id).toBe(REST_TARGET_ID);
      expect(await exists(REST_TARGET_ID)).toBe(false);
      expect(await exists(REST_VICTIM_ID)).toBe(true);
    });

    it('control: a plain delete of a record outside the caller scope is refused and deletes nothing', async () => {
      const res = await graphql({ query: DELETE, variables: { id: CONTROL_FOREIGN_ID } });

      expect(res.body.errors).toBeDefined();
      expect(await exists(CONTROL_FOREIGN_ID)).toBe(true);
    });
    it.each([
      ['firstName', 0],
      ['id', 1],
    ])(
      'empty set: deleting a tenant-B row by its own id with an aggregation aliased as %s leaves it alive',
      async (alias, index) => {
        const res = await graphql({
          query: DELETE,
          variables: {
            id: EMPTY_SET_FOREIGN_IDS[index],
            constraint: { aggregation: { fields: [{ fn: 'max', field: 'firstName', as: alias }] } },
          },
        });

        expect(res.body.errors?.[0]?.message).toContain('not found');
        expect(res.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(404);
        expect(await exists(EMPTY_SET_FOREIGN_IDS[index])).toBe(true);
      },
    );
  });
});
