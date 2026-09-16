/**
 * E2E acceptance test — tenant isolation on `business-partner`'s eager-loaded `contacts` relation.
 *
 * Sibling suite to `partner-contact-tenant-scoping.e2e-spec.ts` rather than an addition to it: that
 * suite is entirely about `partner-contact`'s OWN root-row scoping (`hasTenant: true`, generated
 * `@TenantConstraint`/`@TenantPolicy`). This suite is about a different mechanism — design D4's
 * OPTIONAL relation declaration on `@TenantConstraint` (`tenantRelations`), hand-applied to
 * `business-partner`'s four read endpoints per design D6, because `business-partner` itself stays
 * `hasTenant: false` (see the note beside that flag in
 * `cliter/business-partner-portal/business-partner.aurora.yaml`). Mixing the two into one file
 * would blur which mechanism a failing test actually points at.
 *
 * Strategy: boot the full `AppModule` and drive it over GraphQL with `supertest`, never
 * `handler.main()` directly — `@TenantConstraint`'s relation predicate is built inside the method
 * decorator wrapping the RESOLVER, so only a real request through NestJS's pipeline exercises it
 * (same reasoning as `partner-contact-tenant-scoping.e2e-spec.ts`'s file header).
 *
 * Fixtures: neither `business_partner_portal_business_partner` nor
 * `business_partner_portal_partner_contact` declares a FOREIGN KEY on `tenant_id` OR
 * `business_partner_id` (confirmed by the sibling suite's own header comment), so a partner-contact
 * row can be seeded with a `tenant_id` that disagrees with its own `business_partner_id`'s parent
 * tenant — the exact anomaly `tenantRelations` has to defend against, and the one the normal
 * create/update API can no longer produce after this change (see design.md's own acceptance-test
 * strategy, D8).
 *
 * Jest + @Auth ESM limitation / RUN THIS FILE WITH `--forceExit`: identical reasoning to
 * `partner-contact-tenant-scoping.e2e-spec.ts` — see that file's header for the full explanation.
 *
 *   npx jest --config ./test/jest-e2e.json --testPathPatterns 'business-partner-tenant-scoping' --forceExit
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

const GET_PERMISSION = 'businessPartnerPortal.businessPartner.get';

const RUN_KEY = randomUUID().slice(0, 8);

// ── Tenants ──────────────────────────────────────────────────────────────────────────────────
const TENANT_A_ID = randomUUID(); // the ordinary caller's OWN tenant scope: dTenants = [TENANT_A_ID]
const TENANT_B_ID = randomUUID(); // a FOREIGN tenant for the ordinary caller

// ── Business partners ───────────────────────────────────────────────────────────────────────
const BP_A_ID = randomUUID(); // tenant A
const BP_B_ID = randomUUID(); // tenant B — a whole partner foreign to the ordinary caller

// ── Partner contacts ─────────────────────────────────────────────────────────────────────────
const CONTACT_A_ID = randomUUID(); // tenant A, businessPartnerId = BP_A — ordinary, in-scope
// The leak fixture: its OWN tenant_id is the FOREIGN tenant B, but its business_partner_id
// parents it under BP_A (tenant A) — a data anomaly no FK prevents, and exactly the shape
// `tenantRelations` has to catch: a relation loaded by business_partner_id alone, with no tenant
// filter of its own, would return this row for anyone who can read BP_A.
const CONTACT_B_ID = randomUUID(); // tenant B, businessPartnerId = BP_A — the leak fixture
const CONTACT_C_ID = randomUUID(); // tenant B, businessPartnerId = BP_B — ordinary, tenant B's own

// ── Callers ──────────────────────────────────────────────────────────────────────────────────
const CALLER_ACCOUNT_ID = randomUUID(); // dTenants = [TENANT_A_ID] only
// dTenants = [TENANT_A_ID, TENANT_B_ID] — stands in for an administrator whose scope was already
// EXPANDED to its descendant tenants at token issuance (design D6): this suite asserts against the
// already-expanded array directly rather than modelling the real iam_tenant parent/child hierarchy
// and the recompute path that produces it, which is a different mechanism (`dTenants` refresh,
// tracked separately) and not what task 6.3 is testing.
const ADMIN_ACCOUNT_ID = randomUUID();

type Row = Record<string, unknown>;

async function selectRows(db: NodePgDatabase, query: SQL): Promise<Row[]> {
  const { rows } = await db.execute<Row>(query);
  return rows;
}

describe('business-partner-portal/business-partner — contacts relation tenant isolation (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let callerToken: string;
  let adminToken: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-bp-tenant-scope-keys-'));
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

    // Tenants — `row_id` omitted (out-of-band default; see partner-contact-tenant-scoping's file
    // header), `code` is nullable.
    await db.execute(sql`
      INSERT INTO iam_tenant (id, name, is_active)
      VALUES (${TENANT_A_ID}, ${`E2E BP Tenant A ${RUN_KEY}`}, true)
    `);
    await db.execute(sql`
      INSERT INTO iam_tenant (id, name, is_active)
      VALUES (${TENANT_B_ID}, ${`E2E BP Tenant B ${RUN_KEY}`}, true)
    `);

    // Business partners — no FK on tenant_id.
    await db.execute(sql`
      INSERT INTO business_partner_portal_business_partner (id, tenant_id, email, created_at)
      VALUES (${BP_A_ID}, ${TENANT_A_ID}, ${`bp-a-${RUN_KEY}@e2e-bp-tenant-scope.test`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO business_partner_portal_business_partner (id, tenant_id, email, created_at)
      VALUES (${BP_B_ID}, ${TENANT_B_ID}, ${`bp-b-${RUN_KEY}@e2e-bp-tenant-scope.test`}, NOW())
    `);

    // Partner contacts — CONTACT_B is the leak fixture: its own tenant_id (B) disagrees with its
    // parent BP_A's tenant (A). No FK on business_partner_id or tenant_id makes this insertable.
    await db.execute(sql`
      INSERT INTO business_partner_portal_partner_contact
        (id, tenant_id, business_partner_id, first_name, last_name, email, created_at)
      VALUES
        (${CONTACT_A_ID}, ${TENANT_A_ID}, ${BP_A_ID}, 'Tenant', 'A-Contact',
         ${`contact-a-${RUN_KEY}@e2e-bp-tenant-scope.test`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO business_partner_portal_partner_contact
        (id, tenant_id, business_partner_id, first_name, last_name, email, created_at)
      VALUES
        (${CONTACT_B_ID}, ${TENANT_B_ID}, ${BP_A_ID}, 'Tenant', 'B-Contact-Under-A-Partner',
         ${`contact-b-${RUN_KEY}@e2e-bp-tenant-scope.test`}, NOW())
    `);
    await db.execute(sql`
      INSERT INTO business_partner_portal_partner_contact
        (id, tenant_id, business_partner_id, first_name, last_name, email, created_at)
      VALUES
        (${CONTACT_C_ID}, ${TENANT_B_ID}, ${BP_B_ID}, 'Tenant', 'B-Own-Contact',
         ${`contact-c-${RUN_KEY}@e2e-bp-tenant-scope.test`}, NOW())
    `);

    // Callers — `client_id` carries no FK (see sibling suite's file header).
    const dPermissions = JSON.stringify({ all: [GET_PERMISSION] });
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${CALLER_ACCOUNT_ID}, 'USER', ${`e2e-bp-tenant-scope-caller-${RUN_KEY}@test.local`},
        ${`e2e-bp-tenant-scope-caller-${RUN_KEY}`}, true, ${randomUUID()}, ARRAY[]::varchar[],
        ${dPermissions}::jsonb, ARRAY[${TENANT_A_ID}]::uuid[], NOW()
      )
    `);
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ADMIN_ACCOUNT_ID}, 'USER', ${`e2e-bp-tenant-scope-admin-${RUN_KEY}@test.local`},
        ${`e2e-bp-tenant-scope-admin-${RUN_KEY}`}, true, ${randomUUID()}, ARRAY[]::varchar[],
        ${dPermissions}::jsonb, ARRAY[${TENANT_A_ID}, ${TENANT_B_ID}]::uuid[], NOW()
      )
    `);

    callerToken = (await jwtSigner.signAccess({ aci: CALLER_ACCOUNT_ID })).token;
    adminToken = (await jwtSigner.signAccess({ aci: ADMIN_ACCOUNT_ID })).token;
  }, 60_000);

  /**
   * COMPLETE-ON-FAILURE cleanup (mirrors the sibling suite): every statement is attempted,
   * failures are collected and reported together, and `app.close()` happens in a `finally`.
   */
  afterAll(async () => {
    const failures: string[] = [];
    if (db) {
      const statements: SQL[] = [
        sql`DELETE FROM business_partner_portal_partner_contact WHERE id IN (${CONTACT_A_ID}, ${CONTACT_B_ID}, ${CONTACT_C_ID})`,
        sql`DELETE FROM business_partner_portal_business_partner WHERE id IN (${BP_A_ID}, ${BP_B_ID})`,
        sql`DELETE FROM iam_account WHERE id IN (${CALLER_ACCOUNT_ID}, ${ADMIN_ACCOUNT_ID})`,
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

  const graphql = (token: string, body: { query: string; variables?: Record<string, unknown> }) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send(body);

  const GET_WITH_CONTACTS = `query ($query: QueryStatementInput) {
    businessPartnerPortalGetBusinessPartners(query: $query) {
      id
      tenantId
      contacts { id tenantId }
    }
  }`;

  // ──────────────────────────────────────────────────────────────────────────────────────────
  // 6.2 — the leak: a business partner the caller legitimately owns still hides a cross-tenant
  // contact attached under it, even though the caller explicitly requested the relation.
  // ──────────────────────────────────────────────────────────────────────────────────────────
  it("an ordinary caller's requested contacts relation excludes a cross-tenant contact seeded under its own business partner", async () => {
    const res = await graphql(callerToken, {
      query: GET_WITH_CONTACTS,
      variables: { query: { where: { id: { eq: BP_A_ID } }, relations: { contacts: true } } },
    });

    expect(res.body.errors).toBeUndefined();
    const partners = res.body.data.businessPartnerPortalGetBusinessPartners as {
      id: string;
      tenantId: string;
      contacts: { id: string; tenantId: string }[];
    }[];

    expect(partners).toHaveLength(1);
    expect(partners[0].id).toBe(BP_A_ID);
    const contactIds = partners[0].contacts.map((c) => c.id);
    expect(contactIds).toEqual([CONTACT_A_ID]);
    expect(contactIds).not.toContain(CONTACT_B_ID);
  });

  it("an ordinary caller's root read never sees the foreign business partner at all", async () => {
    const res = await graphql(callerToken, { query: GET_WITH_CONTACTS, variables: { query: {} } });

    expect(res.body.errors).toBeUndefined();
    const ids = (res.body.data.businessPartnerPortalGetBusinessPartners as { id: string }[]).map(
      (p) => p.id,
    );
    expect(ids).toEqual([BP_A_ID]);
    expect(ids).not.toContain(BP_B_ID);
  });

  // ──────────────────────────────────────────────────────────────────────────────────────────
  // 6.3 — design D6's stated risk: an administrator whose EXPANDED tenant scope covers the
  // child tenants must still read every partner and contact it read before the fix.
  // ──────────────────────────────────────────────────────────────────────────────────────────
  it('an administrator whose expanded scope covers both tenants still reads every partner and every contact it read before', async () => {
    // The relation loads only when the query statement requests it; the GraphQL selection alone
    // does not trigger it.
    const res = await graphql(adminToken, {
      query: GET_WITH_CONTACTS,
      variables: { query: { relations: { contacts: true } } },
    });

    expect(res.body.errors).toBeUndefined();
    const partners = res.body.data.businessPartnerPortalGetBusinessPartners as {
      id: string;
      contacts: { id: string }[];
    }[];

    const byId = new Map(partners.map((p) => [p.id, p]));
    expect([...byId.keys()].sort()).toEqual([BP_A_ID, BP_B_ID].sort());

    // BP_A: BOTH contacts are visible to the admin — CONTACT_B is only a "leak" relative to the
    // ordinary caller's narrower scope; relative to an account whose scope genuinely spans both
    // tenants, it is legitimate data the same relation predicate must still surface.
    const bpAContactIds = (byId.get(BP_A_ID)?.contacts ?? []).map((c) => c.id).sort();
    expect(bpAContactIds).toEqual([CONTACT_A_ID, CONTACT_B_ID].sort());

    // BP_B: its own contact is visible too.
    const bpBContactIds = (byId.get(BP_B_ID)?.contacts ?? []).map((c) => c.id);
    expect(bpBContactIds).toEqual([CONTACT_C_ID]);
  });
});
