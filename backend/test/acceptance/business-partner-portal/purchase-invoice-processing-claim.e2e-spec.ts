/**
 * E2E acceptance test — the atomic claim of PROCESSING (T-314).
 *
 * Boots the full `AppModule` (real DB, real Drizzle) and claims the SAME `EXTRACTED` invoice with
 * two simultaneous calls of the state mover, the way two processing jobs would. What the unit specs
 * cannot prove: the `SELECT ... FOR UPDATE` of the move's transaction serializes both claims on
 * Postgres, so exactly one moves the invoice to `PROCESSING` (one history row) and the other finds
 * another state and writes nothing.
 *
 * The invoice reaches `EXTRACTED` by a write on its row: entering that state through the machine
 * would enqueue a processing job whose worker would claim it too. Everything the suite creates
 * (invoices, history rows, account, role) is removed in `afterAll`, keyed to this run's own ids — the
 * dev database is shared with other worktrees.
 */
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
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
import { inSystemContext } from '../request-context/system-context.fixture.js';

const ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoiceHeader';
const RUN_KEY = randomUUID().slice(0, 8);
const ROLE_ID = randomUUID();
const ACCOUNT_ID = randomUUID();
const BUSINESS_PARTNER_ID = randomUUID(); // no FK on business_partner_id: a bare id is enough
const INVOICE_IDS = { contended: randomUUID(), moved: randomUUID() };

const PERMISSIONS = ['businessPartnerPortal.purchaseInvoiceHeader.create'];

type Row = Record<string, unknown>;

describe('business-partner-portal — atomic claim of PROCESSING (e2e)', () => {
  let app: INestApplication<App>;
  let moduleRef: TestingModule;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let token: string;
  let mover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService;

  const rows = async (query: ReturnType<typeof sql>): Promise<Row[]> =>
    (await db.execute<Row>(query)).rows;

  const stateIds: Record<string, string> = {};

  const createInvoice = (id: string) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({
        query: `
          mutation ($payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput!) {
            businessPartnerPortalCreatePurchaseInvoiceHeader(payload: $payload) { id }
          }
        `,
        variables: {
          payload: {
            id,
            businessPartnerId: BUSINESS_PARTNER_ID,
            invoiceDate: '2026-09-01',
            subtotal: 100,
            taxAmount: 21,
            hasManualTaxAmounts: false,
            totalAmount: 121,
            paidAmount: 0,
            currencyCode: 'EUR',
          },
        },
      });

  const setState = (id: string, code: string) =>
    db.execute(
      sql`UPDATE business_partner_portal_purchase_invoice_header
          SET state_id = ${stateIds[code]} WHERE id = ${id}`,
    );

  const stateOf = async (id: string) =>
    (
      await rows(
        sql`SELECT state_id FROM business_partner_portal_purchase_invoice_header WHERE id = ${id}`,
      )
    )[0]?.state_id;

  const claimsOf = (id: string) =>
    rows(
      sql`SELECT 1 FROM automation_state_machine_history
          WHERE item_id = ${id} AND from_state_id = ${stateIds.EXTRACTED}
            AND to_state_id = ${stateIds.PROCESSING}`,
    );

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-invoice-claim-keys-'));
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

    moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });
    mover = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService, {
      strict: false,
    });

    await db.execute(sql`INSERT INTO iam_role (id, name, is_master, created_at)
      VALUES (${ROLE_ID}, ${`e2e-bpp-claim-role-${RUN_KEY}`}, false, NOW())`);
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-bpp-claim-${ACCOUNT_ID}@test.local`}, ${`e2e-bpp-claim-${ACCOUNT_ID}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${JSON.stringify({ all: PERMISSIONS })}::jsonb,
        ARRAY[]::uuid[], NOW()
      )`);
    await db.execute(
      sql`INSERT INTO iam_role_account (role_id, account_id) VALUES (${ROLE_ID}, ${ACCOUNT_ID})`,
    );
    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_ID })).token;

    const machineId = (
      await rows(
        sql`SELECT id FROM automation_state_machine_machine WHERE entity_type = ${ENTITY_TYPE} AND field = 'stateId'`,
      )
    )[0].id as string;
    for (const state of await rows(
      sql`SELECT id, code FROM automation_state_machine_state WHERE machine_id = ${machineId}`,
    )) {
      stateIds[state.code as string] = state.id as string;
    }
  }, 120_000);

  afterAll(async () => {
    const list = sql.join(
      Object.values(INVOICE_IDS).map((id) => sql`${id}`),
      sql`, `,
    );
    await db.execute(sql`DELETE FROM automation_state_machine_history WHERE item_id IN (${list})`);
    await db.execute(
      sql`DELETE FROM business_partner_portal_purchase_invoice_header WHERE id IN (${list})`,
    );
    await deleteAccessTokenFixtures(db);
    await db.execute(sql`DELETE FROM iam_role_account WHERE account_id = ${ACCOUNT_ID}`);
    await db.execute(sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`);
    await db.execute(sql`DELETE FROM iam_role WHERE id = ${ROLE_ID}`);
    await app.close();
    rmSync(tmpKeysDir, { recursive: true, force: true });
  });

  it('moves a contended EXTRACTED invoice to PROCESSING exactly once when two claims run at the same time', async () => {
    expect((await createInvoice(INVOICE_IDS.contended)).body.errors).toBeUndefined();
    await setState(INVOICE_IDS.contended, 'EXTRACTED');

    const outcomes = await Promise.all([
      inSystemContext(() => mover.moveToIfIn(INVOICE_IDS.contended, 'EXTRACTED', 'PROCESSING')),
      inSystemContext(() => mover.moveToIfIn(INVOICE_IDS.contended, 'EXTRACTED', 'PROCESSING')),
    ]);

    expect(outcomes.filter((outcome) => outcome !== null)).toHaveLength(1);
    expect(outcomes.filter((outcome) => outcome === null)).toHaveLength(1);
    expect(await stateOf(INVOICE_IDS.contended)).toBe(stateIds.PROCESSING);
    expect(await claimsOf(INVOICE_IDS.contended)).toHaveLength(1);
  });

  it('writes nothing when the invoice is no longer in EXTRACTED when the claim reads the locked row', async () => {
    expect((await createInvoice(INVOICE_IDS.moved)).body.errors).toBeUndefined();
    await setState(INVOICE_IDS.moved, 'IN_REVIEW');

    const outcome = await inSystemContext(() =>
      mover.moveToIfIn(INVOICE_IDS.moved, 'EXTRACTED', 'PROCESSING'),
    );

    expect(outcome).toBeNull();
    expect(await stateOf(INVOICE_IDS.moved)).toBe(stateIds.IN_REVIEW);
    expect(await claimsOf(INVOICE_IDS.moved)).toHaveLength(0);
  });
});
