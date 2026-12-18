/**
 * E2E acceptance test — tenant scoping of the supplier-document TENANT reads
 * (`tenant/paginate`, `tenant/find-by-id`), over GraphQL and REST.
 *
 * `supplier-document` declares `hasTenant: false` with a nullable `tenantId`, so the ONLY thing that
 * keeps a portal caller away from other tenants' documents (and from untenanted EMAIL/MANUAL ones)
 * is the `@TenantConstraint({ nullable: false })` on the two reads. This suite proves it runs end to
 * end, and it MUST FAIL when that decorator is removed from the resolver/controller (T-175 AC5).
 *
 * Strategy: boot the full `AppModule` (real DB, real Drizzle) and drive it with `supertest`, never by
 * calling a handler — the constraint is a METHOD decorator of the resolver/controller, so it only
 * runs when a request goes through NestJS's own pipeline. Same harness and fixtures as
 * `partner-contact-tenant-scoping.e2e-spec.ts`.
 *
 * Fixtures are raw SQL (the BC declares no FK on `tenant_id`), `file` stays NULL so no signing secret
 * is needed, and every row is deleted in `afterAll`, keyed to this run's own `randomUUID()`s — the
 * dev database is shared with other sessions. `row_id` of `iam_account` is omitted (out-of-band
 * default, see the partner-contact suite).
 *
 * The user runs it: `pnpm --filter aurora-back test:e2e -- supplier-document-tenant-scoping`.
 */

// Sub-barrel import, not the '@aurora/modules' root barrel (HR-MODGRAPH-001 keeps AuthenticationModule a leaf).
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

const TENANT_GET_PERMISSION = 'businessPartnerPortal.tenantSupplierDocument.get';

const RUN_KEY = randomUUID().slice(0, 8);

const TENANT_A_ID = randomUUID(); // the caller's tenant scope: dTenants = [TENANT_A_ID]
const TENANT_B_ID = randomUUID(); // a FOREIGN tenant — must stay invisible

const DOC_A_ID = randomUUID();
const DOC_B_ID = randomUUID();
const DOC_NULL_TENANT_ID = randomUUID(); // tenantId NULL (EMAIL / MANUAL channel) — must stay invisible

// Holds ONLY the tenant permission, scoped to tenant A. Also the account used to prove the tenant
// permission does not open the admin reads.
const ACCOUNT_A_ID = randomUUID();
// Holds the tenant permission but no tenant at all.
const ACCOUNT_NO_TENANTS_ID = randomUUID();

const DOCUMENT_FIELDS = 'id tenantId';

// Seeded on the tenant A document: `notes` is internal per the YAML and must never reach a tenant read.
const INTERNAL_NOTES = `internal-notes-${RUN_KEY}`;

async function insertAccount(
  db: NodePgDatabase,
  id: string,
  label: string,
  dTenants: string[],
): Promise<void> {
  const dPermissions = JSON.stringify({ all: [TENANT_GET_PERMISSION] });
  await db.execute(sql`
    INSERT INTO iam_account
      (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
    VALUES (
      ${id}, 'USER', ${`e2e-sd-${label}-${RUN_KEY}@test.local`}, ${`e2e-sd-${label}-${RUN_KEY}`},
      true, ${randomUUID()}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
      ${sql.raw(`ARRAY[${dTenants.map((tenant) => `'${tenant}'`).join(',')}]::uuid[]`)}, NOW()
    )
  `);
}

async function insertDocument(
  db: NodePgDatabase,
  id: string,
  tenantId: string | null,
): Promise<void> {
  await db.execute(sql`
    INSERT INTO business_partner_portal_supplier_document (id, tenant_id, reception_channel, created_at)
    VALUES (${id}, ${tenantId}, 'MANUAL', NOW())
  `);
}

describe('business-partner-portal/supplier-document — tenant reads scoping end to end (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let tokenA: string;
  let tokenNoTenants: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-supplier-document-keys-'));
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

    await insertDocument(db, DOC_A_ID, TENANT_A_ID);
    await insertDocument(db, DOC_B_ID, TENANT_B_ID);
    await insertDocument(db, DOC_NULL_TENANT_ID, null);
    await db.execute(
      sql`UPDATE business_partner_portal_supplier_document SET notes = ${INTERNAL_NOTES} WHERE id = ${DOC_A_ID}`,
    );

    await insertAccount(db, ACCOUNT_A_ID, 'a', [TENANT_A_ID]);
    await insertAccount(db, ACCOUNT_NO_TENANTS_ID, 'none', []);

    tokenA = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_A_ID })).token;
    tokenNoTenants = (
      await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_NO_TENANTS_ID })
    ).token;
  }, 60_000);

  // Complete-on-failure cleanup: every statement is attempted, failures are reported together, and
  // the app is closed in any case.
  afterAll(async () => {
    if (db) await deleteAccessTokenFixtures(db);
    const failures: string[] = [];
    if (db) {
      const statements: SQL[] = [
        sql`DELETE FROM business_partner_portal_supplier_document WHERE id IN (${DOC_A_ID}, ${DOC_B_ID}, ${DOC_NULL_TENANT_ID})`,
        sql`DELETE FROM iam_account WHERE id IN (${ACCOUNT_A_ID}, ${ACCOUNT_NO_TENANTS_ID})`,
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

  const rest = (token: string, path: string, body: Record<string, unknown> = {}) =>
    request(app.getHttpServer())
      .post(path)
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send(body);

  const PAGINATE_QUERY = `query ($constraint: QueryStatementInput) {
    businessPartnerPortalPaginateSupplierDocumentTenant(constraint: $constraint) { total count rows }
  }`;
  const FIND_BY_ID_QUERY = `query ($id: ID) {
    businessPartnerPortalFindByIdSupplierDocumentTenant(id: $id) { ${DOCUMENT_FIELDS} }
  }`;

  describe('tenant/paginate returns only the documents of the caller tenant', () => {
    it('GraphQL: total/count/rows contain only the tenant A document', async () => {
      const res = await graphql(tokenA, { query: PAGINATE_QUERY });

      expect(res.body.errors).toBeUndefined();
      const pagination = res.body.data.businessPartnerPortalPaginateSupplierDocumentTenant;
      expect(pagination.total).toBe(1);
      expect(pagination.count).toBe(1);
      expect((pagination.rows as { id: string }[]).map((row) => row.id)).toEqual([DOC_A_ID]);
    });

    it('REST: total/count/rows contain only the tenant A document', async () => {
      const res = await rest(tokenA, '/business-partner-portal/supplier-document/tenant/paginate');

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(1);
      expect((res.body.rows as { id: string }[]).map((row) => row.id)).toEqual([DOC_A_ID]);
    });

    it('GraphQL: a caller constraint naming tenant B narrows to nothing, never widens', async () => {
      const res = await graphql(tokenA, {
        query: PAGINATE_QUERY,
        variables: { constraint: { where: { tenantId: { eq: TENANT_B_ID } } } },
      });

      expect(res.body.errors).toBeUndefined();
      const pagination = res.body.data.businessPartnerPortalPaginateSupplierDocumentTenant;
      expect(pagination.total).toBe(0);
      expect(pagination.rows).toEqual([]);
    });

    it('GraphQL: an account with dTenants = [] gets an empty page', async () => {
      const res = await graphql(tokenNoTenants, { query: PAGINATE_QUERY });

      expect(res.body.errors).toBeUndefined();
      const pagination = res.body.data.businessPartnerPortalPaginateSupplierDocumentTenant;
      expect(pagination.total).toBe(0);
      expect(pagination.rows).toEqual([]);
    });

    it('REST: an account with dTenants = [] gets an empty page', async () => {
      const res = await rest(
        tokenNoTenants,
        '/business-partner-portal/supplier-document/tenant/paginate',
      );

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(0);
      expect(res.body.rows).toEqual([]);
    });
  });

  describe('tenant/find-by-id resolves only a document of the caller tenant', () => {
    it('GraphQL: the tenant A document resolves', async () => {
      const res = await graphql(tokenA, { query: FIND_BY_ID_QUERY, variables: { id: DOC_A_ID } });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalFindByIdSupplierDocumentTenant).toEqual({
        id: DOC_A_ID,
        tenantId: TENANT_A_ID,
      });
    });

    it('GraphQL: the tenant B document answers not-found and discloses nothing', async () => {
      const res = await graphql(tokenA, { query: FIND_BY_ID_QUERY, variables: { id: DOC_B_ID } });

      expect(res.body.data?.businessPartnerPortalFindByIdSupplierDocumentTenant ?? null).toBeNull();
      expect(res.body.errors?.[0]?.message).toContain('not found');
      expect(JSON.stringify(res.body)).not.toContain(TENANT_B_ID);
    });

    it('GraphQL: the NULL-tenant document answers not-found', async () => {
      const res = await graphql(tokenA, {
        query: FIND_BY_ID_QUERY,
        variables: { id: DOC_NULL_TENANT_ID },
      });

      expect(res.body.data?.businessPartnerPortalFindByIdSupplierDocumentTenant ?? null).toBeNull();
      expect(res.body.errors?.[0]?.message).toContain('not found');
    });

    it('REST: tenant reads never carry the internal notes', async () => {
      const paginate = await rest(
        tokenA,
        '/business-partner-portal/supplier-document/tenant/paginate',
      );
      const findById = await rest(
        tokenA,
        `/business-partner-portal/supplier-document/tenant/find-by-id/${DOC_A_ID}`,
      );

      expect(paginate.status).toBe(200);
      expect(findById.status).toBe(200);
      expect(JSON.stringify(paginate.body)).not.toContain(INTERNAL_NOTES);
      expect(JSON.stringify(findById.body)).not.toContain(INTERNAL_NOTES);
    });

    it('GraphQL: asking for the notes of the tenant A document returns no value', async () => {
      const res = await graphql(tokenA, {
        query: `query ($id: ID) {
          businessPartnerPortalFindByIdSupplierDocumentTenant(id: $id) { id notes }
        }`,
        variables: { id: DOC_A_ID },
      });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalFindByIdSupplierDocumentTenant).toEqual({
        id: DOC_A_ID,
        notes: null,
      });
      expect(JSON.stringify(res.body)).not.toContain(INTERNAL_NOTES);
    });

    it('REST: the tenant A document resolves', async () => {
      const res = await rest(
        tokenA,
        `/business-partner-portal/supplier-document/tenant/find-by-id/${DOC_A_ID}`,
      );

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(DOC_A_ID);
    });

    it.each([
      ['tenant B', DOC_B_ID],
      ['NULL-tenant', DOC_NULL_TENANT_ID],
    ])('REST: the %s document answers 404', async (_label, id) => {
      const res = await rest(
        tokenA,
        `/business-partner-portal/supplier-document/tenant/find-by-id/${id}`,
      );

      expect(res.status).toBe(404);
      expect(JSON.stringify(res.body)).not.toContain(TENANT_B_ID);
    });
  });

  describe('the tenant permission does not open the admin reads', () => {
    it('REST: standard paginate is rejected for an account holding only tenantSupplierDocument.get', async () => {
      // AuthorizationPermissionsGuard answers HTTP 403 (Forbidden).
      const res = await rest(tokenA, '/business-partner-portal/supplier-documents/paginate');

      expect(res.status).toBe(403);
      expect(res.body.statusCode).toBe(403);
      expect(res.body).not.toHaveProperty('rows');
    });

    it('GraphQL: standard paginate is rejected for an account holding only tenantSupplierDocument.get', async () => {
      const res = await graphql(tokenA, {
        query: `query { businessPartnerPortalPaginateSupplierDocuments { total rows } }`,
      });

      // AuthorizationPermissionsGuard answers statusCode 403 (see the REST case above).
      expect(res.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(403);
      expect(res.body.data?.businessPartnerPortalPaginateSupplierDocuments ?? null).toBeNull();
    });
  });

  // A relation is not tenant-scoped by the root predicate, so a supplier could walk legalEntity ->
  // businessPartners -> payment methods / contacts of OTHER tenants, or use a relation key inside
  // `where` (an untenanted EXISTS) as a boolean oracle. `@TenantConstraint` rejects every undeclared
  // relation with 400 `Errors.TenantScopeQueryRejected`, never stripping it; this module declares
  // none traversable.
  describe('tenant reads reject relations instead of walking into other tenants', () => {
    const IBAN_ORACLE = {
      where: {
        legalEntity: {
          businessPartners: { partnerPaymentMethods: { iban: { iLike: 'ES12%' } } },
        },
      },
    };
    const NESTED_RELATIONS = {
      relations: {
        legalEntity: {
          relations: {
            businessPartners: {
              relations: { partnerPaymentMethods: true, contacts: true },
            },
          },
        },
      },
    };
    // Relations and malformed shapes are rejected by `@TenantConstraint` (core-back), before the
    // BC function runs; the module declares no relation traversable.
    const RELATIONS_ERROR = 'Errors.TenantScopeQueryRejected';

    const expectNoLeak = (body: unknown) => {
      const serialized = JSON.stringify(body).toLowerCase();
      expect(serialized).not.toContain(TENANT_B_ID.toLowerCase());
      expect(serialized).not.toContain('iban');
      expect(serialized).not.toContain('swift');
    };

    it('GraphQL tenant/paginate: nested relations in `query` are rejected', async () => {
      const res = await graphql(tokenA, {
        query: `query ($query: QueryStatementInput) {
          businessPartnerPortalPaginateSupplierDocumentTenant(query: $query) { total rows }
        }`,
        variables: { query: NESTED_RELATIONS },
      });

      expect(res.body.errors?.[0]?.extensions?.originalError?.translation).toBe(RELATIONS_ERROR);
      expectNoLeak(res.body);
    });

    it('GraphQL tenant/paginate: nested relations in `constraint` are rejected', async () => {
      const res = await graphql(tokenA, {
        query: PAGINATE_QUERY,
        variables: { constraint: NESTED_RELATIONS },
      });

      expect(res.body.errors?.[0]?.extensions?.originalError?.translation).toBe(RELATIONS_ERROR);
      expectNoLeak(res.body);
    });

    it('GraphQL tenant/find-by-id: nested relations in `constraint` are rejected', async () => {
      const res = await graphql(tokenA, {
        query: `query ($id: ID, $constraint: QueryStatementInput) {
          businessPartnerPortalFindByIdSupplierDocumentTenant(id: $id, constraint: $constraint) { id }
        }`,
        variables: { id: DOC_A_ID, constraint: NESTED_RELATIONS },
      });

      expect(res.body.errors?.[0]?.extensions?.originalError?.translation).toBe(RELATIONS_ERROR);
      expectNoLeak(res.body);
    });

    it('REST tenant/paginate: nested relations in `query` and in `constraint` answer 400', async () => {
      for (const body of [{ query: NESTED_RELATIONS }, { constraint: NESTED_RELATIONS }]) {
        const res = await rest(
          tokenA,
          '/business-partner-portal/supplier-document/tenant/paginate',
          body,
        );

        expect(res.status).toBe(400);
        expect(res.body.translation).toBe(RELATIONS_ERROR);
        expectNoLeak(res.body);
      }
    });

    it('REST tenant/find-by-id: nested relations in `constraint` answer 400', async () => {
      const res = await rest(
        tokenA,
        `/business-partner-portal/supplier-document/tenant/find-by-id/${DOC_A_ID}`,
        { constraint: NESTED_RELATIONS },
      );

      expect(res.status).toBe(400);
      expect(res.body.translation).toBe(RELATIONS_ERROR);
      expectNoLeak(res.body);
    });

    it('GraphQL tenant/paginate: a relation filter inside `where` is rejected', async () => {
      const res = await graphql(tokenA, {
        query: `query ($query: QueryStatementInput) {
          businessPartnerPortalPaginateSupplierDocumentTenant(query: $query) { total rows }
        }`,
        variables: { query: IBAN_ORACLE },
      });

      expect(res.body.errors?.[0]?.extensions?.originalError?.translation).toBe(RELATIONS_ERROR);
      expectNoLeak(res.body);
    });

    it('REST tenant/paginate: a relation filter inside `where` in `query` and in `constraint` answers 400', async () => {
      for (const body of [{ query: IBAN_ORACLE }, { constraint: IBAN_ORACLE }]) {
        const res = await rest(
          tokenA,
          '/business-partner-portal/supplier-document/tenant/paginate',
          body,
        );

        expect(res.status).toBe(400);
        expect(res.body.translation).toBe(RELATIONS_ERROR);
        expectNoLeak(res.body);
      }
    });
  });

  describe('a dotted order path is rejected by the framework', () => {
    it('REST tenant/paginate: order by legalEntity.name in `query` and in `constraint` answers 400', async () => {
      const statement = { order: [{ field: 'legalEntity.name', dir: 'asc' }] };

      for (const body of [{ query: statement }, { constraint: statement }]) {
        const res = await rest(
          tokenA,
          '/business-partner-portal/supplier-document/tenant/paginate',
          body,
        );

        expect(res.status).toBe(400);
        expect(res.body.translation).toBe('Errors.TenantScopeQueryRejected');
      }
    });
  });

  // `notes` is the one column the BC itself keeps closed (BR-BPP-SUPPLIER-DOCUMENT-021): it is
  // internal, so it can be neither filtered, sorted nor aggregated. Every other own column may be.
  describe('the internal notes column cannot be aggregated, own columns can', () => {
    const NOTES_ERROR = 'businessPartnerPortal.error.tenantReadStatementNotAllowed';
    const PAGINATE_PATH = '/business-partner-portal/supplier-document/tenant/paginate';
    const aggregationOn = (field: string) => ({
      aggregation: { fields: [{ field, fn: 'max' }] },
    });

    it.each([
      ['query', (statement: object) => ({ query: statement })],
      ['constraint', (statement: object) => ({ constraint: statement })],
    ])(
      'REST tenant/paginate: aggregation on notes in `%s` answers 400 with the BC key',
      async (_label, wrap) => {
        const res = await rest(tokenA, PAGINATE_PATH, wrap(aggregationOn('notes')));

        expect(res.status).toBe(400);
        expect(res.body.translation).toBe(NOTES_ERROR);
        expect(JSON.stringify(res.body)).not.toContain(INTERNAL_NOTES);
      },
    );

    it('GraphQL tenant/paginate: aggregation on notes in `query` answers the BC key', async () => {
      const res = await graphql(tokenA, {
        query: `query ($query: QueryStatementInput) {
          businessPartnerPortalPaginateSupplierDocumentTenant(query: $query) { total rows }
        }`,
        variables: { query: aggregationOn('notes') },
      });

      expect(res.body.errors?.[0]?.extensions?.originalError?.translation).toBe(NOTES_ERROR);
      expect(JSON.stringify(res.body)).not.toContain(INTERNAL_NOTES);
    });

    it('REST tenant/paginate: where and order on notes still answer the BC key', async () => {
      for (const statement of [
        { where: { notes: { iLike: '%x%' } } },
        { order: [{ field: 'notes', dir: 'asc' }] },
      ]) {
        const res = await rest(tokenA, PAGINATE_PATH, { query: statement });

        expect(res.status).toBe(400);
        expect(res.body.translation).toBe(NOTES_ERROR);
      }
    });

    it('REST tenant/paginate: aggregation on an own column is accepted', async () => {
      const res = await rest(tokenA, PAGINATE_PATH, { query: aggregationOn('createdAt') });

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(1);
    });
  });
});
