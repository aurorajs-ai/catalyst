/**
 * E2E acceptance test — `POST business-partner-portal/purchase-invoice-header/report-erp-status`
 * (T-369): the REST-only endpoint the SAP service account calls to report the accounting state of
 * an invoice the portal already sent (posted, paid or cancelled).
 *
 * Strategy: boot the full `AppModule` (real DB, real state machines seeded by the registrar) and
 * drive the REST route with `supertest`. What it proves that the unit specs cannot: the second
 * machine (`erpStatusId`) is seeded next to the one of `stateId`; the first report enters the
 * machine and moves to the reported code in one transaction, leaving two history rows with the
 * account of the caller; `stateId` never moves; the `@Auth` guard answers 401/403; the machine
 * rejects a transition nobody holds the role of, a repeated code and an edge that does not exist,
 * and a rejection rolls the whole report back, the entry row included.
 *
 * Fixtures: three invoices through the real create mutation, put in ARCHIVED, SENT and APPROVED
 * by a direct write (the way there goes through states whose entry enqueues jobs). The pivot rows
 * that give the SAP role the PENDING->POSTED, PENDING->PAID and POSTED->PAID transitions are
 * inserted here and removed in `afterAll`; PENDING->CANCELLED is left without roles on purpose.
 * Everything is keyed to this run's own ids — the dev database is shared with other worktrees.
 */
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

const ROUTE = '/business-partner-portal/purchase-invoice-header/report-erp-status';
const ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoiceHeader';
const RUN_KEY = randomUUID().slice(0, 8);

const SAP_ROLE_ID = randomUUID();
const SAP_ACCOUNT_ID = randomUUID();
const NO_ROLE_ACCOUNT_ID = randomUUID();
const DENIED_ACCOUNT_ID = randomUUID();
const INVOICE_IDS = {
  archived: randomUUID(),
  sent: randomUUID(),
  approved: randomUUID(),
};

const REPORT_PERMISSION = 'businessPartnerPortal.purchaseInvoiceHeader.reportErpStatus';

type Row = Record<string, unknown>;

describe('business-partner-portal — SAP reports the ERP status of an invoice (e2e)', () => {
  let app: INestApplication<App>;
  let moduleRef: TestingModule;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let sapToken: string;
  let noRoleToken: string;
  let deniedToken: string;
  let erpMachineId: string;
  const workflowStateIds: Record<string, string> = {};
  const erpStateIds: Record<string, string> = {};
  const grantedTransitionIds: string[] = [];

  const rows = async (query: ReturnType<typeof sql>): Promise<Row[]> =>
    (await db.execute<Row>(query)).rows;

  const insertAccount = (id: string, type: string, permissions: string[]) =>
    db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${id}, ${type}, ${`e2e-bpp-erp-${id}@test.local`}, ${`e2e-bpp-erp-${id}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${JSON.stringify({ all: permissions })}::jsonb,
        ARRAY[]::uuid[], NOW()
      )`);

  const report = (body: Record<string, unknown>, token?: string) =>
    request(app.getHttpServer())
      .post(ROUTE)
      .set(token ? { Authorization: `Bearer ${token}` } : {})
      .send(body);

  const erpHistoryOf = (id: string) =>
    rows(
      sql`SELECT from_state_id, to_state_id, account_id, is_automatic
          FROM automation_state_machine_history
          WHERE item_id = ${id} AND machine_id = ${erpMachineId} ORDER BY row_id`,
    );

  const invoiceRow = async (id: string) =>
    (
      await rows(
        sql`SELECT state_id, erp_status_id FROM business_partner_portal_purchase_invoice_header WHERE id = ${id}`,
      )
    )[0];

  const setWorkflowState = (id: string, code: string) =>
    db.execute(
      sql`UPDATE business_partner_portal_purchase_invoice_header
          SET state_id = ${workflowStateIds[code]} WHERE id = ${id}`,
    );

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-invoice-erp-status-keys-'));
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
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    await db.execute(sql`INSERT INTO iam_role (id, name, is_master, created_at)
      VALUES (${SAP_ROLE_ID}, ${`e2e-bpp-erp-role-${RUN_KEY}`}, false, NOW())`);
    // The SAP service account also holds `create` to build the fixtures through the real mutation.
    await insertAccount(SAP_ACCOUNT_ID, 'SERVICE', [
      REPORT_PERMISSION,
      'businessPartnerPortal.purchaseInvoiceHeader.create',
    ]);
    await db.execute(
      sql`INSERT INTO iam_role_account (role_id, account_id) VALUES (${SAP_ROLE_ID}, ${SAP_ACCOUNT_ID})`,
    );
    // Has the endpoint permission but no role: the machine must still reject it.
    await insertAccount(NO_ROLE_ACCOUNT_ID, 'SERVICE', [REPORT_PERMISSION]);
    // Has the generic update permission, which must NOT open the endpoint.
    await insertAccount(DENIED_ACCOUNT_ID, 'USER', [
      'businessPartnerPortal.purchaseInvoiceHeader.update',
    ]);
    sapToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: SAP_ACCOUNT_ID })).token;
    noRoleToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: NO_ROLE_ACCOUNT_ID }))
      .token;
    deniedToken = (await createAccessTokenFixture(db, jwtSigner, { accountId: DENIED_ACCOUNT_ID }))
      .token;

    const machines = await rows(
      sql`SELECT id, field FROM automation_state_machine_machine WHERE entity_type = ${ENTITY_TYPE}`,
    );
    const workflowMachineId = machines.find((m) => m.field === 'stateId')!.id as string;
    erpMachineId = machines.find((m) => m.field === 'erpStatusId')!.id as string;
    for (const state of await rows(
      sql`SELECT id, code FROM automation_state_machine_state WHERE machine_id = ${workflowMachineId}`,
    )) {
      workflowStateIds[state.code as string] = state.id as string;
    }
    for (const state of await rows(
      sql`SELECT id, code FROM automation_state_machine_state WHERE machine_id = ${erpMachineId}`,
    )) {
      erpStateIds[state.code as string] = state.id as string;
    }

    // An administrator assigns the SAP role to three of the four seeded edges.
    for (const [from, to] of [
      ['PENDING', 'POSTED'],
      ['PENDING', 'PAID'],
      ['POSTED', 'PAID'],
    ]) {
      const transition = (
        await rows(
          sql`SELECT id FROM automation_state_machine_transition
              WHERE machine_id = ${erpMachineId} AND from_state_id = ${erpStateIds[from]}
                AND to_state_id = ${erpStateIds[to]} AND is_automatic = false`,
        )
      )[0];
      grantedTransitionIds.push(transition.id as string);
      await db.execute(
        sql`INSERT INTO automation_state_machine_transition_role (state_machine_transition_id, role_id)
            VALUES (${transition.id}, ${SAP_ROLE_ID})`,
      );
    }

    for (const id of Object.values(INVOICE_IDS)) {
      const res = await request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${sapToken}`)
        .set('Content-Type', 'application/json')
        .send({
          query: `
            mutation ($payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput!) {
              businessPartnerPortalCreatePurchaseInvoiceHeader(payload: $payload) { id }
            }`,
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
    await setWorkflowState(INVOICE_IDS.archived, 'ARCHIVED');
    await setWorkflowState(INVOICE_IDS.sent, 'SENT');
    await setWorkflowState(INVOICE_IDS.approved, 'APPROVED');
  }, 120_000);

  afterAll(async () => {
    const failures: string[] = [];
    if (db) {
      await deleteAccessTokenFixtures(db).catch((error: unknown) =>
        failures.push(error instanceof Error ? error.message : String(error)),
      );
      const list = sql.join(
        Object.values(INVOICE_IDS).map((id) => sql`${id}`),
        sql`, `,
      );
      for (const statement of [
        sql`DELETE FROM automation_state_machine_history WHERE item_id IN (${list})`,
        sql`DELETE FROM business_partner_portal_purchase_invoice_trace WHERE purchase_invoice_header_id IN (${list})`,
        sql`DELETE FROM business_partner_portal_purchase_invoice_header WHERE id IN (${list})`,
        ...grantedTransitionIds.map(
          (id) =>
            sql`DELETE FROM automation_state_machine_transition_role
                WHERE state_machine_transition_id = ${id} AND role_id = ${SAP_ROLE_ID}`,
        ),
        sql`DELETE FROM iam_role_account WHERE account_id = ${SAP_ACCOUNT_ID}`,
        sql`DELETE FROM iam_account WHERE id IN (${SAP_ACCOUNT_ID}, ${NO_ROLE_ACCOUNT_ID}, ${DENIED_ACCOUNT_ID})`,
        sql`DELETE FROM iam_role WHERE id = ${SAP_ROLE_ID}`,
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
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();

    if (failures.length > 0) {
      throw new Error(`e2e cleanup left rows behind:\n- ${failures.join('\n- ')}`);
    }
  }, 60_000);

  describe('registration', () => {
    it('seeds the ERP machine next to the workflow one, with PENDING initial and the three reported states', () => {
      expect(Object.keys(erpStateIds).sort((a, b) => a.localeCompare(b))).toEqual([
        'CANCELLED',
        'PAID',
        'PENDING',
        'POSTED',
      ]);
    });
  });

  describe('a report on an archived invoice', () => {
    it('the first report enters PENDING and moves to POSTED: two history rows with the SAP account, stateId untouched', async () => {
      const before = await invoiceRow(INVOICE_IDS.archived);
      expect(before.erp_status_id).toBeNull();

      const res = await report({ id: INVOICE_IDS.archived, code: 'POSTED' }, sapToken).expect(200);

      expect(res.body).toEqual({
        id: INVOICE_IDS.archived,
        erpStatusId: erpStateIds.POSTED,
        code: 'POSTED',
      });
      const after = await invoiceRow(INVOICE_IDS.archived);
      expect(after.erp_status_id).toBe(erpStateIds.POSTED);
      expect(after.state_id).toBe(workflowStateIds.ARCHIVED);
      expect(await erpHistoryOf(INVOICE_IDS.archived)).toEqual([
        {
          from_state_id: null,
          to_state_id: erpStateIds.PENDING,
          account_id: SAP_ACCOUNT_ID,
          is_automatic: false,
        },
        {
          from_state_id: erpStateIds.PENDING,
          to_state_id: erpStateIds.POSTED,
          account_id: SAP_ACCOUNT_ID,
          is_automatic: false,
        },
      ]);
    });

    it('moves POSTED to PAID without entering again, adding one history row', async () => {
      const res = await report({ id: INVOICE_IDS.archived, code: 'PAID' }, sapToken).expect(200);

      expect(res.body).toMatchObject({ erpStatusId: erpStateIds.PAID, code: 'PAID' });
      expect((await invoiceRow(INVOICE_IDS.archived)).erp_status_id).toBe(erpStateIds.PAID);
      const history = await erpHistoryOf(INVOICE_IDS.archived);
      expect(history).toHaveLength(3);
      expect(history[2]).toMatchObject({
        from_state_id: erpStateIds.POSTED,
        to_state_id: erpStateIds.PAID,
        account_id: SAP_ACCOUNT_ID,
      });
      expect((await invoiceRow(INVOICE_IDS.archived)).state_id).toBe(workflowStateIds.ARCHIVED);
    });

    it('rejects a transition the machine does not declare (PAID to POSTED) and changes nothing', async () => {
      const res = await report({ id: INVOICE_IDS.archived, code: 'POSTED' }, sapToken).expect(400);

      expect(res.body.translation).toBe('automation.error.stateMachineManualTransitionNotFound');
      expect((await invoiceRow(INVOICE_IDS.archived)).erp_status_id).toBe(erpStateIds.PAID);
      expect(await erpHistoryOf(INVOICE_IDS.archived)).toHaveLength(3);
    });

    it('rejects the same code again: the machine has no edge from a state to itself', async () => {
      const res = await report({ id: INVOICE_IDS.archived, code: 'PAID' }, sapToken).expect(400);

      expect(res.body.translation).toBe('automation.error.stateMachineManualTransitionNotFound');
      expect(await erpHistoryOf(INVOICE_IDS.archived)).toHaveLength(3);
    });
  });

  describe('a report on a sent invoice', () => {
    it('rejects an unknown code with a translated 409 and writes nothing', async () => {
      const res = await report({ id: INVOICE_IDS.sent, code: 'REFUNDED' }, sapToken).expect(409);

      expect(res.body).toMatchObject({
        translation: 'business-partner-portal.error.purchaseInvoiceErpStatusUnknown',
        params: { code: 'REFUNDED' },
      });
      expect((await invoiceRow(INVOICE_IDS.sent)).erp_status_id).toBeNull();
      expect(await erpHistoryOf(INVOICE_IDS.sent)).toHaveLength(0);
    });

    it('is fail-closed on a transition whose roles nobody assigned, and rolls the entry row back', async () => {
      // PENDING -> CANCELLED ships with no roles and this test leaves it so.
      const res = await report({ id: INVOICE_IDS.sent, code: 'CANCELLED' }, sapToken).expect(400);

      expect(res.body.translation).toBe('automation.error.stateMachineTransitionForbidden');
      expect((await invoiceRow(INVOICE_IDS.sent)).erp_status_id).toBeNull();
      expect(await erpHistoryOf(INVOICE_IDS.sent)).toHaveLength(0);
    });

    it('rejects an account that holds the endpoint permission but none of the transition roles', async () => {
      const res = await report({ id: INVOICE_IDS.sent, code: 'POSTED' }, noRoleToken).expect(400);

      expect(res.body.translation).toBe('automation.error.stateMachineTransitionForbidden');
      expect((await invoiceRow(INVOICE_IDS.sent)).erp_status_id).toBeNull();
      expect(await erpHistoryOf(INVOICE_IDS.sent)).toHaveLength(0);
    });

    it('accepts an invoice in SENT as well, not only in ARCHIVED', async () => {
      const res = await report({ id: INVOICE_IDS.sent, code: 'POSTED' }, sapToken).expect(200);

      expect(res.body).toMatchObject({ code: 'POSTED' });
      expect((await invoiceRow(INVOICE_IDS.sent)).state_id).toBe(workflowStateIds.SENT);
    });
  });

  describe('guards of the endpoint', () => {
    it('rejects an invoice that is neither SENT nor ARCHIVED with a translated 409', async () => {
      const res = await report({ id: INVOICE_IDS.approved, code: 'POSTED' }, sapToken).expect(409);

      expect(res.body.translation).toBe(
        'business-partner-portal.error.purchaseInvoiceErpStatusNeedsSent',
      );
      expect((await invoiceRow(INVOICE_IDS.approved)).erp_status_id).toBeNull();
      expect(await erpHistoryOf(INVOICE_IDS.approved)).toHaveLength(0);
    });

    it('answers 404 for an invoice that does not exist', async () => {
      await report({ id: randomUUID(), code: 'POSTED' }, sapToken).expect(404);
    });

    it('answers NeedsSent, not Unknown, for an unknown code on an invoice in another state', async () => {
      const res = await report({ id: INVOICE_IDS.approved, code: 'REFUNDED' }, sapToken).expect(
        409,
      );

      expect(res.body.translation).toBe(
        'business-partner-portal.error.purchaseInvoiceErpStatusNeedsSent',
      );
      expect((await invoiceRow(INVOICE_IDS.approved)).erp_status_id).toBeNull();
      expect(await erpHistoryOf(INVOICE_IDS.approved)).toHaveLength(0);
    });

    it('answers 404, not Unknown, for an unknown code on an invoice that does not exist', async () => {
      await report({ id: randomUUID(), code: 'REFUNDED' }, sapToken).expect(404);
    });

    it('answers 403 to an account without the own permission', async () => {
      await report({ id: INVOICE_IDS.archived, code: 'PAID' }, deniedToken).expect(403);
    });

    it('answers 401 without a token', async () => {
      await report({ id: INVOICE_IDS.archived, code: 'PAID' }).expect(401);
    });
  });
});
