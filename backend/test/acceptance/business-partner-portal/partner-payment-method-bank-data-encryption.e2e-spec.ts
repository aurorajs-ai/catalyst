/**
 * E2E acceptance test — bank data of `partner-payment-method` is `encrypted`
 * (BR-BPP-PARTNER-PAYMENT-METHOD-001).
 *
 * `accountNumber`, `routingNumber`, `iban` and `swiftCode` are declared `type: encrypted`: they are
 * persisted as ciphertext (`Crypt.encryptWithAuroraPublicKey`), never returned by any read
 * (GraphQL answers null, REST drops the key), never queryable (masked-property guard), and an update
 * that omits the key leaves the stored ciphertext untouched.
 *
 * Strategy: boot the full `AppModule` (real DB, real Drizzle) and drive the REAL generated
 * resolvers/controllers with `supertest`, with a real signed bearer token — same harness as
 * `partner-contact-tenant-scoping.e2e-spec.ts`. Persistence is asserted on the RAW columns through
 * SQL, because reading through the API can never show what is stored.
 *
 * Fixtures: `business_partner_id` / `payment_method_id` declare `avoidConstraint` (no FOREIGN KEY),
 * so fabricated ids are safe. Every row is keyed to this run's own `randomUUID()`s and deleted in
 * `afterAll` — the dev database is shared with other sessions.
 */

import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { Crypt, DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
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

const RUN_KEY = randomUUID().slice(0, 8);

const TENANT_ID = randomUUID();
const BUSINESS_PARTNER_ID = randomUUID();
const PAYMENT_METHOD_ID = randomUUID();
const ACCOUNT_ID = randomUUID();

const GRAPHQL_ROW_ID = randomUUID();
const REST_ROW_ID = randomUUID();

/** Column name -> API property, for the four encrypted fields. */
const ENCRYPTED_FIELDS = {
  account_number: 'accountNumber',
  routing_number: 'routingNumber',
  iban: 'iban',
  swift_code: 'swiftCode',
} as const;
type EncryptedColumn = keyof typeof ENCRYPTED_FIELDS;
const ENCRYPTED_COLUMNS = Object.keys(ENCRYPTED_FIELDS) as EncryptedColumn[];
const ENCRYPTED_PROPERTIES = Object.values(ENCRYPTED_FIELDS);

const PLAINTEXT = {
  accountNumber: `SENTINEL-ACCOUNT-${RUN_KEY}`,
  routingNumber: `SENTINEL-ROUTING-${RUN_KEY}`,
  iban: `ES12SENTINEL${RUN_KEY}`,
  swiftCode: `SENTINEL${RUN_KEY}`.slice(0, 11),
};
const REST_PLAINTEXT = {
  accountNumber: `REST-ACCOUNT-${RUN_KEY}`,
  routingNumber: `REST-ROUTING-${RUN_KEY}`,
  iban: `ES34REST${RUN_KEY}`,
  swiftCode: `RESTSW${RUN_KEY}`.slice(0, 11),
};

type Row = Record<string, unknown>;

async function selectRows(db: NodePgDatabase, query: SQL): Promise<Row[]> {
  const { rows } = await db.execute<Row>(query);
  return rows;
}

describe('business-partner-portal/partner-payment-method — bank data encryption (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let token: string;

  const readRow = async (id: string): Promise<Row> => {
    const rows = await selectRows(
      db,
      sql`SELECT account_number, routing_number, iban, swift_code, bank_name
          FROM business_partner_portal_partner_payment_method WHERE id = ${id}`,
    );
    expect(rows).toHaveLength(1);
    return rows[0];
  };

  const graphql = (body: { query: string; variables?: Record<string, unknown> }) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send(body);

  const rest = (method: 'post' | 'put', path: string, body: Record<string, unknown> = {}) =>
    request(app.getHttpServer())
      [method](path)
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send(body);

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-bank-data-keys-'));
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

    const dPermissions = JSON.stringify({
      all: [
        'businessPartnerPortal.partnerPaymentMethod.get',
        'businessPartnerPortal.partnerPaymentMethod.create',
        'businessPartnerPortal.partnerPaymentMethod.update',
        'businessPartnerPortal.businessPartner.get',
      ],
    });
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-bank-data-${RUN_KEY}@test.local`}, ${`e2e-bank-data-${RUN_KEY}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
        ARRAY[${TENANT_ID}]::uuid[], NOW()
      )
    `);

    // Parent business partner, so the `partnerPaymentMethods` relation can be traversed.
    await db.execute(sql`
      INSERT INTO business_partner_portal_business_partner (id, tenant_id, email, created_at)
      VALUES (${BUSINESS_PARTNER_ID}, ${TENANT_ID}, ${`bp-${RUN_KEY}@e2e-bank-data.test`}, NOW())
    `);

    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_ID })).token;

    // Row created through the REAL GraphQL create mutation: the persistence cases read it back.
    const res = await graphql({
      query: `mutation ($payload: BusinessPartnerPortalCreatePartnerPaymentMethodInput!) {
        businessPartnerPortalCreatePartnerPaymentMethod(payload: $payload) { id }
      }`,
      variables: {
        payload: {
          id: GRAPHQL_ROW_ID,
          businessPartnerId: BUSINESS_PARTNER_ID,
          paymentMethodId: PAYMENT_METHOD_ID,
          bankName: `Bank ${RUN_KEY}`,
          isPrimary: false,
          isActive: true,
          ...PLAINTEXT,
        },
      },
    });
    if (res.body.errors)
      throw new Error(`fixture create failed: ${JSON.stringify(res.body.errors)}`);
  }, 60_000);

  /** Complete-on-failure cleanup: every statement runs, failures are reported together. */
  afterAll(async () => {
    if (db) await deleteAccessTokenFixtures(db);
    const failures: string[] = [];
    if (db) {
      const statements: SQL[] = [
        sql`DELETE FROM business_partner_portal_partner_payment_method WHERE business_partner_id = ${BUSINESS_PARTNER_ID}`,
        sql`DELETE FROM business_partner_portal_business_partner WHERE id = ${BUSINESS_PARTNER_ID}`,
        sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`,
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

  describe('persistence: the four columns hold ciphertext that only the private key opens', () => {
    it('create (GraphQL): no raw column equals its plaintext, and each one decrypts back to it', async () => {
      const row = await readRow(GRAPHQL_ROW_ID);

      for (const column of ENCRYPTED_COLUMNS) {
        const property = ENCRYPTED_FIELDS[column];
        const stored = row[column] as string;
        expect(stored, column).toBeTypeOf('string');
        expect(stored, column).not.toBe(PLAINTEXT[property]);
        expect(stored, column).not.toContain(PLAINTEXT[property]);
        expect(Crypt.decryptWithAuroraPrivateKey(stored), column).toBe(PLAINTEXT[property]);
      }
    });

    it('create (GraphQL): the non-encrypted bankName stays plain', async () => {
      const row = await readRow(GRAPHQL_ROW_ID);
      expect(row['bank_name']).toBe(`Bank ${RUN_KEY}`);
    });

    it('create (REST): the response carries none of the four keys and the columns hold ciphertext', async () => {
      const res = await rest('post', '/business-partner-portal/partner-payment-method/create', {
        id: REST_ROW_ID,
        businessPartnerId: BUSINESS_PARTNER_ID,
        paymentMethodId: PAYMENT_METHOD_ID,
        isPrimary: false,
        isActive: true,
        ...REST_PLAINTEXT,
      });

      expect(res.status).toBe(201);
      for (const property of ENCRYPTED_PROPERTIES) {
        expect(res.body, property).not.toHaveProperty(property);
      }
      expect(JSON.stringify(res.body)).not.toContain(REST_PLAINTEXT.iban);

      const row = await readRow(REST_ROW_ID);
      for (const column of ENCRYPTED_COLUMNS) {
        const property = ENCRYPTED_FIELDS[column];
        const stored = row[column] as string;
        expect(stored, column).not.toBe(REST_PLAINTEXT[property]);
        expect(Crypt.decryptWithAuroraPrivateKey(stored), column).toBe(REST_PLAINTEXT[property]);
      }
    });
  });

  describe('reads never return the four fields', () => {
    const FIELDS = `id bankName ${ENCRYPTED_PROPERTIES.join(' ')}`;

    const expectMasked = (record: Record<string, unknown>) => {
      expect(record['bankName']).toBe(`Bank ${RUN_KEY}`);
      for (const property of ENCRYPTED_PROPERTIES) {
        expect(record[property], property).toBeNull();
      }
      expect(JSON.stringify(record)).not.toContain(PLAINTEXT.iban);
    };

    it('findById (GraphQL): null for the four fields, other fields intact', async () => {
      const res = await graphql({
        query: `query ($id: ID) { businessPartnerPortalFindPartnerPaymentMethodById(id: $id) { ${FIELDS} } }`,
        variables: { id: GRAPHQL_ROW_ID },
      });
      expect(res.body.errors).toBeUndefined();
      expectMasked(res.body.data.businessPartnerPortalFindPartnerPaymentMethodById);
    });

    it('find (GraphQL): null for the four fields, selecting the row through a query', async () => {
      const res = await graphql({
        query: `query ($query: QueryStatementInput) { businessPartnerPortalFindPartnerPaymentMethod(query: $query) { ${FIELDS} } }`,
        variables: { query: { where: { id: { eq: GRAPHQL_ROW_ID } } } },
      });
      expect(res.body.errors).toBeUndefined();
      const record = res.body.data.businessPartnerPortalFindPartnerPaymentMethod as Row;
      expect(record['id']).toBe(GRAPHQL_ROW_ID);
      expectMasked(record);
    });

    it('get (GraphQL): null for the four fields', async () => {
      const res = await graphql({
        query: `query ($query: QueryStatementInput) { businessPartnerPortalGetPartnerPaymentMethods(query: $query) { ${FIELDS} } }`,
        variables: { query: { where: { id: { eq: GRAPHQL_ROW_ID } } } },
      });
      expect(res.body.errors).toBeUndefined();
      const rows = res.body.data.businessPartnerPortalGetPartnerPaymentMethods as Row[];
      expect(rows).toHaveLength(1);
      expectMasked(rows[0]);
    });

    it('paginate (GraphQL): null for the four fields', async () => {
      const res = await graphql({
        query: `query ($query: QueryStatementInput) {
          businessPartnerPortalPaginatePartnerPaymentMethods(query: $query) { total rows }
        }`,
        variables: { query: { where: { id: { eq: GRAPHQL_ROW_ID } } } },
      });
      expect(res.body.errors).toBeUndefined();
      const rows = res.body.data.businessPartnerPortalPaginatePartnerPaymentMethods.rows as Row[];
      expect(rows).toHaveLength(1);
      // `rows` is a JSON scalar: the keys are either absent or null, never the plaintext.
      for (const property of ENCRYPTED_PROPERTIES) {
        expect(rows[0][property] ?? null, property).toBeNull();
      }
      expect(JSON.stringify(rows[0])).not.toContain(PLAINTEXT.iban);
      expect(rows[0]['id']).toBe(GRAPHQL_ROW_ID);
    });

    it('the partnerPaymentMethods relation of business-partner (GraphQL) returns null for the four fields', async () => {
      const res = await graphql({
        query: `query ($query: QueryStatementInput) {
          businessPartnerPortalGetBusinessPartners(query: $query) {
            id
            partnerPaymentMethods { id bankName ${ENCRYPTED_PROPERTIES.join(' ')} }
          }
        }`,
        variables: {
          query: {
            where: { id: { eq: BUSINESS_PARTNER_ID } },
            relations: { partnerPaymentMethods: true },
          },
        },
      });
      expect(res.body.errors).toBeUndefined();
      const partners = res.body.data.businessPartnerPortalGetBusinessPartners as {
        partnerPaymentMethods: Row[] | null;
      }[];
      expect(partners).toHaveLength(1);
      const methods = partners[0].partnerPaymentMethods ?? [];
      expect(methods.map((m) => m['id']).sort()).toEqual([GRAPHQL_ROW_ID, REST_ROW_ID].sort());
      for (const method of methods) {
        for (const property of ENCRYPTED_PROPERTIES) {
          expect(method[property], property).toBeNull();
        }
      }
      expect(JSON.stringify(methods)).not.toContain(PLAINTEXT.iban);
    });

    it('findById (REST): the four keys are absent', async () => {
      const res = await rest(
        'post',
        `/business-partner-portal/partner-payment-method/find/${GRAPHQL_ROW_ID}`,
      );
      expect(res.status).toBeLessThan(300);
      expect(res.body.id).toBe(GRAPHQL_ROW_ID);
      expect(res.body.bankName).toBe(`Bank ${RUN_KEY}`);
      for (const property of ENCRYPTED_PROPERTIES) {
        expect(res.body, property).not.toHaveProperty(property);
      }
      expect(JSON.stringify(res.body)).not.toContain(PLAINTEXT.iban);
    });

    it('paginate (REST): the four keys are absent on every row', async () => {
      const res = await rest('post', '/business-partner-portal/partner-payment-methods/paginate', {
        query: { where: { id: { eq: GRAPHQL_ROW_ID } } },
      });
      expect(res.status).toBeLessThan(300);
      const rows = res.body.rows as Row[];
      expect(rows).toHaveLength(1);
      for (const property of ENCRYPTED_PROPERTIES) {
        expect(rows[0], property).not.toHaveProperty(property);
      }
    });
  });

  describe('update', () => {
    const UPDATE = `mutation ($payload: BusinessPartnerPortalUpdatePartnerPaymentMethodByIdInput!) {
      businessPartnerPortalUpdatePartnerPaymentMethodById(payload: $payload) { id bankName }
    }`;

    it('without the four keys: another field changes and every stored ciphertext is byte-identical', async () => {
      const before = await readRow(GRAPHQL_ROW_ID);

      const res = await graphql({
        query: UPDATE,
        variables: { payload: { id: GRAPHQL_ROW_ID, bankName: `Renamed ${RUN_KEY}` } },
      });
      expect(res.body.errors).toBeUndefined();

      const after = await readRow(GRAPHQL_ROW_ID);
      expect(after['bank_name']).toBe(`Renamed ${RUN_KEY}`);
      for (const column of ENCRYPTED_COLUMNS) {
        expect(after[column], column).toBe(before[column]);
        expect(Crypt.decryptWithAuroraPrivateKey(after[column] as string), column).toBe(
          PLAINTEXT[ENCRYPTED_FIELDS[column]],
        );
      }
    });

    it('with a new value: the stored ciphertext changes and decrypts to the new value; the other three stay', async () => {
      const before = await readRow(GRAPHQL_ROW_ID);
      const newIban = `ES99UPDATED${RUN_KEY}`;

      const res = await graphql({
        query: UPDATE,
        variables: { payload: { id: GRAPHQL_ROW_ID, iban: newIban } },
      });
      expect(res.body.errors).toBeUndefined();

      const after = await readRow(GRAPHQL_ROW_ID);
      expect(after['iban']).not.toBe(before['iban']);
      expect(after['iban']).not.toBe(newIban);
      expect(Crypt.decryptWithAuroraPrivateKey(after['iban'] as string)).toBe(newIban);
      for (const column of ENCRYPTED_COLUMNS.filter((c) => c !== 'iban')) {
        expect(after[column], column).toBe(before[column]);
      }
    });

    it('over REST without the four keys: stored ciphertext is byte-identical', async () => {
      const before = await readRow(REST_ROW_ID);

      const res = await rest('put', '/business-partner-portal/partner-payment-method/update', {
        id: REST_ROW_ID,
        label: `rest-label-${RUN_KEY}`,
      });
      expect(res.status).toBeLessThan(300);
      for (const property of ENCRYPTED_PROPERTIES) {
        expect(res.body, property).not.toHaveProperty(property);
      }
      expect(JSON.stringify(res.body)).not.toContain(REST_PLAINTEXT.iban);

      const after = await readRow(REST_ROW_ID);
      for (const column of ENCRYPTED_COLUMNS) {
        expect(after[column], column).toBe(before[column]);
      }
    });
  });

  describe('masked-property guard: the encrypted fields are not queryable', () => {
    const expectMaskedRejection = (body: {
      errors?: { extensions?: { originalError?: Record<string, unknown> } }[];
    }) => {
      const originalError = body.errors?.[0]?.extensions?.originalError;
      expect(originalError).toBeDefined();
      expect(originalError?.statusCode).toBe(403);
      expect(originalError?.translation).toBe('Errors.MaskedPropertyNotQueryable');
    };

    it('where on iban is rejected, so it cannot answer yes/no about the stored value', async () => {
      const res = await graphql({
        query: `query ($query: QueryStatementInput) { businessPartnerPortalGetPartnerPaymentMethods(query: $query) { id } }`,
        variables: { query: { where: { iban: { eq: PLAINTEXT.iban } } } },
      });
      expectMaskedRejection(res.body);
    });

    it('order by accountNumber is rejected', async () => {
      const res = await graphql({
        query: `query ($query: QueryStatementInput) { businessPartnerPortalGetPartnerPaymentMethods(query: $query) { id } }`,
        variables: { query: { order: [{ field: 'accountNumber', order: 'ASC' }] } },
      });
      expectMaskedRejection(res.body);
    });

    it('aggregation on iban is rejected', async () => {
      const res = await graphql({
        query: `query ($query: QueryStatementInput) { businessPartnerPortalGetPartnerPaymentMethods(query: $query) { id } }`,
        variables: {
          query: { aggregation: { fields: [{ fn: 'count', field: 'iban' }], groupBy: ['iban'] } },
        },
      });
      expectMaskedRejection(res.body);
    });
  });
});
