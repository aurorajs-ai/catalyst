/**
 * E2E acceptance test — `GET business-partner-portal/purchase-invoice-header/download-supplier-document/:id`
 * (T-280): the REST-only endpoint a client-credentials service account (the IAG7 app) calls to
 * download the PDF of an invoice it was sent.
 *
 * Strategy: boot the full `AppModule` (real DB, real local file manager) and drive the REST route
 * with `supertest`. The private root is a temporary directory (`STORAGE_ACCOUNT_PRIVATE_PATH`),
 * read at call time by the local file manager. What it proves that the unit specs cannot: the bytes
 * come out of the real file manager with the file's own mimetype and the two security headers; the
 * `@Auth` guard answers 403 to an account without the own permission; an unknown invoice, an invoice
 * without a document and a document without a file answer 404; a non-UUID id answers 400 before
 * any lookup.
 *
 * Fixtures: two invoices through the real create mutation (one with a supplier document row that
 * points at a file in the temporary private root, one without). Everything is removed in
 * `afterAll`, keyed to this run's own ids — the dev database is shared with other worktrees.
 */
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

const ROUTE = '/business-partner-portal/purchase-invoice-header/download-supplier-document';
const HEADER_TABLE = 'business_partner_portal_purchase_invoice_header';

const ALLOWED_ACCOUNT_ID = randomUUID();
const DENIED_ACCOUNT_ID = randomUUID();
const WITH_DOCUMENT_ID = randomUUID();
const WITHOUT_DOCUMENT_ID = randomUUID();
const DOCUMENT_ID = randomUUID();
const FILE_NAME = `${randomUUID()}.pdf`;
const FILE_SEGMENTS = ['business-partner-portal', 'supplier-document', 'e2e'];
const PDF_BYTES = Buffer.from('%PDF-1.7\n% e2e download-supplier-document\n');

const CREATE = `
  mutation ($payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput!) {
    businessPartnerPortalCreatePurchaseInvoiceHeader(payload: $payload) { id }
  }
`;

describe('business-partner-portal — download the supplier document of an invoice (e2e)', () => {
  let app: INestApplication<App>;
  let moduleRef: TestingModule;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let privateRoot: string;
  let allowedToken: string;
  let deniedToken: string;

  const insertAccount = (id: string, permissions: string[]) =>
    db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, 'USER', ${`e2e-bpp-download-${id}@test.local`}, ${`e2e-bpp-download-${id}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${JSON.stringify({ all: permissions })}::jsonb,
        ARRAY[]::uuid[], NOW()
      )`);

  const download = (id: string, token?: string) =>
    request(app.getHttpServer())
      .get(`${ROUTE}/${id}`)
      .set(token ? { Authorization: `Bearer ${token}` } : {})
      .buffer(true)
      .parse((res, callback) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      });

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-invoice-download-keys-'));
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

    privateRoot = mkdtempSync(join(tmpdir(), 'aurora-e2e-invoice-download-private-'));
    process.env.STORAGE_ACCOUNT_PRIVATE_PATH = privateRoot;
    mkdirSync(join(privateRoot, ...FILE_SEGMENTS), { recursive: true });
    writeFileSync(join(privateRoot, ...FILE_SEGMENTS, FILE_NAME), PDF_BYTES);

    moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    await insertAccount(ALLOWED_ACCOUNT_ID, [
      'businessPartnerPortal.purchaseInvoiceHeader.create',
      'businessPartnerPortal.purchaseInvoiceHeader.downloadSupplierDocument',
    ]);
    // Has the generic read permission, which must NOT open the download.
    await insertAccount(DENIED_ACCOUNT_ID, ['businessPartnerPortal.purchaseInvoiceHeader.get']);
    allowedToken = (
      await createAccessTokenFixture(db, jwtSigner, { accountId: ALLOWED_ACCOUNT_ID })
    ).token;
    deniedToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: DENIED_ACCOUNT_ID }))
      .token;

    for (const id of [WITH_DOCUMENT_ID, WITHOUT_DOCUMENT_ID]) {
      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${allowedToken}`)
        .set('Content-Type', 'application/json')
        .send({
          query: CREATE,
          variables: {
            payload: {
              id,
              invoiceDate: '2026-09-01',
              subtotal: 100,
              taxAmount: 21,
              hasManualTaxAmounts: false,
              discountAmount: 0,
              totalAmount: 121,
              paidAmount: 0,
              currencyCode: 'EUR',
            },
          },
        });
      expect(res.body.errors).toBeUndefined();
    }

    await db.execute(sql`
      INSERT INTO business_partner_portal_supplier_document
        (id, reception_channel, purchase_invoice_header_id, file, created_at)
      VALUES (
        ${DOCUMENT_ID}, 'PORTAL', ${WITH_DOCUMENT_ID},
        ${JSON.stringify({
          filename: FILE_NAME,
          originFilename: 'Invoice "E2E".pdf',
          mimetype: 'application/pdf',
          relativePathSegments: FILE_SEGMENTS,
          containerName: 'e2e',
          visibility: 'PRIVATE',
          url: '/api/storage-account/file-manager/private/stale?exp=1&sig=stale',
        })}::jsonb,
        NOW()
      )`);
  }, 60_000);

  afterAll(async () => {
    const failures: string[] = [];
    if (db) {
      await deleteAccessTokenFixtures(db).catch((error: unknown) =>
        failures.push(error instanceof Error ? error.message : String(error)),
      );
      for (const statement of [
        sql`DELETE FROM business_partner_portal_supplier_document WHERE id = ${DOCUMENT_ID}`,
        sql`DELETE FROM business_partner_portal_purchase_invoice_trace WHERE purchase_invoice_header_id IN (${WITH_DOCUMENT_ID}, ${WITHOUT_DOCUMENT_ID})`,
        sql`DELETE FROM automation_state_machine_history WHERE item_id IN (${WITH_DOCUMENT_ID}, ${WITHOUT_DOCUMENT_ID})`,
        sql`DELETE FROM ${sql.raw(HEADER_TABLE)} WHERE id IN (${WITH_DOCUMENT_ID}, ${WITHOUT_DOCUMENT_ID})`,
        sql`DELETE FROM iam_account WHERE id IN (${ALLOWED_ACCOUNT_ID}, ${DENIED_ACCOUNT_ID})`,
      ]) {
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
    delete process.env.STORAGE_ACCOUNT_PRIVATE_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    rmSync(privateRoot, { recursive: true, force: true });
    await app?.close();

    if (failures.length > 0) {
      throw new Error(`e2e cleanup left rows behind:\n- ${failures.join('\n- ')}`);
    }
  }, 60_000);

  it('streams the stored bytes with the file mimetype, a safe disposition and the security headers', async () => {
    const res = await download(WITH_DOCUMENT_ID, allowedToken).expect(200);

    expect(Buffer.isBuffer(res.body)).toBe(true);
    expect(res.body.equals(PDF_BYTES)).toBe(true);
    expect(res.headers['content-type']).toContain('application/pdf');
    expect(res.headers['content-security-policy']).toBe("script-src 'none'");
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-disposition']).toMatch(
      /^attachment; filename="Invoice _E2E_\.pdf"/,
    );
  });

  it('answers 403 to an account without the own download permission', async () => {
    await download(WITH_DOCUMENT_ID, deniedToken).expect(403);
  });

  it('answers 401 without a token', async () => {
    await download(WITH_DOCUMENT_ID).expect(401);
  });

  it('answers 404 for an invoice that does not exist', async () => {
    await download(randomUUID(), allowedToken).expect(404);
  });

  it('answers 404 for an invoice without a supplier document', async () => {
    await download(WITHOUT_DOCUMENT_ID, allowedToken).expect(404);
  });

  it('answers 400 for an id that is not a UUID', async () => {
    await download('not-a-uuid', allowedToken).expect(400);
  });
});
