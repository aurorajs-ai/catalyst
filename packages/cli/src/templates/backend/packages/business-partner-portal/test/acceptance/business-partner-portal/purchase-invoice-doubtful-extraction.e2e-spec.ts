/**
 * E2E acceptance test — a doubtful invoice through step 1, the step 2 reconciliation, review and
 * accept review (T-392).
 *
 * Strategy: boot the full `AppModule` (real DB, real Drizzle, real BullMQ queues) with the two
 * provider ports of the extraction replaced by stubs: the OCR port (step 1) answers a reading whose
 * totals do not add up, and the step 2 port answers a reconciliation with one correcting action.
 * Everything else is real: the extraction worker, the doubt check, the routing, the step 2 worker,
 * the arithmetic check, the traces, the state machine, accept review and the reprocess routine.
 *
 * What it proves that the unit specs cannot: a doubtful extraction reaches `EXTENDING` even with no
 * supplier, step 2 applies the valid action to the stored header, writes the
 * `EXTRACTION_STEP_TWO_RECONCILED` trace and ends in `IN_REVIEW` holding `DOUBTFUL_DOCUMENT`;
 * accept review stamps `doubtAcceptedAt` in the same move that leaves `IN_REVIEW`, after which the
 * invoice does not come back for doubt; and a reprocess of a reconciled, not accepted invoice goes
 * back to `IN_REVIEW` without calling the step 2 model again (stub call count stays at 1).
 *
 * Run it ONLY against a database copy whose schema carries the `_sdd` suffix and with its own Redis
 * database (`DATABASE_SCHEMA=<schema>_sdd REDIS_DB=3`), never against the shared database: the
 * extraction and step 2 jobs are consumed by the real workers of this process.
 *
 * Fixtures: the supplier documents are inserted directly (the file manager port is stubbed, so no
 * stored file is needed), the account holds a role that this suite grants on the two manual edges it
 * uses (`IN_REVIEW` -> `EXTRACTED` and `IN_REVIEW` -> `EXTENDING`). Everything it creates is removed
 * in `afterAll`, keyed to this run's own ids; the state machine itself is permanent framework state.
 */
import { BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/application/accept-review/business-partner-portal-accept-review-purchase-invoice-header.handler.js';
import { BusinessPartnerPortalReprocessPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/application/reprocess/business-partner-portal-reprocess-purchase-invoice-header.handler.js';
import { BusinessPartnerPortalExtractionStepTwoWorker } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.js';
import {
  BusinessPartnerPortalExtractionStepTwoService,
  BusinessPartnerPortalInvoiceOcrService,
} from '@app/business-partner-portal/shared/index.js';
import { BusinessPartnerPortalSupplierDocumentExtractionWorker } from '@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { STORAGE_ACCOUNT_FILE_MANAGER } from '@bridges/storage-account/file-manager/index.js';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';

const ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoiceHeader';
const RUN_KEY = randomUUID().slice(0, 8);

const ROLE_ID = randomUUID();
const ACCOUNT_ID = randomUUID();
const SUPPLIER_ID = randomUUID(); // no FK on business_partner_id: a bare id is enough
const DOCUMENT_IDS = { accept: randomUUID(), reprocess: randomUUID() };

const HEADER_TABLE = 'business_partner_portal_purchase_invoice_header';

type Row = Record<string, unknown>;

// Printed: subtotal 221.21 + tax 40.15 = 261.36, but the total is 235.54, so the totals are 25.82 apart.
const DOUBTFUL_READING = {
  classification: { isInvoice: true, needsReview: false, reviewReason: null },
  header: {
    supplierTaxId: `ESB${RUN_KEY.replace(/\D/g, '0').padEnd(8, '0').slice(0, 8)}`,
    supplierName: `E2E Doubtful Supplier ${RUN_KEY}`,
    supplierAddress: null,
    customerTaxId: null,
    invoiceNumber: `E2E-DBT-${RUN_KEY}`,
    invoiceDate: '2026-10-01',
    dueDate: null,
    paymentTerms: null,
    currencyCode: 'EUR',
    subtotal: 221.21,
    totalTax: 40.15,
    total: 235.54,
  },
  lines: [{ description: 'Rental', quantity: 1, unitPrice: 221.21, amount: 221.21, taxRate: 21 }],
  taxes: [{ rate: 21, taxableAmount: 221.21, taxAmount: 40.15 }],
  extraFields: [],
  reader: { model: 'e2e-stub-model', promptVersion: 'e2e' },
  reading: { stub: true },
};

// 221.21 - 25.82 = 195.39: the declared operation holds, so the code applies it.
const RECONCILIATION = {
  actions: [
    {
      field: 'subtotal',
      kind: 'correct',
      from: 221.21,
      to: 195.39,
      operation: { operands: [221.21, 25.82], operator: 'subtract', result: 195.39 },
      evidence: ['Base imponible 221.21', 'Descuento comercial 25.82'],
      explanation: 'A commercial discount of 25.82 was not deducted from the base',
    },
    {
      field: 'totalAmount',
      kind: 'confirm',
      from: 235.54,
      to: 235.54,
      operation: null,
      evidence: ['Total factura 235.54'],
      explanation: 'The printed total is what the invoice charges',
    },
  ],
  reconciled: true,
  humanReviewReason: null,
  values: { subtotal: 195.39, taxAmount: 40.15, totalAmount: 235.54 },
};

describe('business-partner-portal — doubtful extraction, reconciliation and accept review (e2e)', () => {
  let app: INestApplication<App>;
  let moduleRef: TestingModule;
  let db: NodePgDatabase;
  let machineId: string;
  const stateIds: Record<string, string> = {};
  const grantedTransitionIds: string[] = [];

  const ocr = { analyze: vi.fn() };
  const stepTwo = { submit: vi.fn(), collect: vi.fn() };
  const fileManager = { readFile: vi.fn() };

  const rows = async (query: ReturnType<typeof sql>): Promise<Row[]> =>
    (await db.execute<Row>(query)).rows;

  const currentAccount = { id: ACCOUNT_ID, roles: [{ id: ROLE_ID }] };

  const insertDocument = (id: string, number: string) =>
    db.execute(sql`
      INSERT INTO business_partner_portal_supplier_document
        (id, reception_channel, document_number, document_type, status, file, created_at, updated_at)
      VALUES (
        ${id}, 'PORTAL', ${number}, 'INVOICE', 'UPLOADED',
        ${JSON.stringify({
          filename: 'doubtful.pdf',
          mimetype: 'application/pdf',
          relativePathSegments: ['e2e'],
          visibility: 'private',
        })}::jsonb,
        NOW(), NOW()
      )`);

  const invoiceOfDocument = async (documentId: string): Promise<string> =>
    (
      await rows(
        sql`SELECT purchase_invoice_header_id AS id FROM business_partner_portal_supplier_document WHERE id = ${documentId}`,
      )
    )[0]!.id as string;

  const snapshotOf = async (invoiceId: string) =>
    (
      await rows(sql`
        SELECT s.code AS state, h.issues AS issues, h.subtotal::text AS subtotal,
               h.tax_amount::text AS tax_amount, h.total_amount::text AS total_amount,
               h.doubt_accepted_at AS doubt_accepted_at, h.extracted_data AS extracted_data
        FROM ${sql.raw(HEADER_TABLE)} h
        JOIN automation_state_machine_state s ON s.id = h.state_id
        WHERE h.id = ${invoiceId}`)
    )[0]!;

  /**
   * Waits until the invoice reaches `wanted`. The step 2 job is consumed by the real worker; when it
   * has not run after two seconds the worker is called directly, as the queue would (it acts only
   * while the invoice is still in EXTENDING, so a late real run is a harmless no-op).
   */
  const settleIn = async (invoiceId: string, wanted: string): Promise<Row> => {
    const stepTwoWorker = moduleRef.get(BusinessPartnerPortalExtractionStepTwoWorker, {
      strict: false,
    });
    const startedAt = Date.now();
    let kicked = false;

    for (;;) {
      const snapshot = await snapshotOf(invoiceId);
      if (snapshot.state === wanted) return snapshot;
      if (Date.now() - startedAt > 20_000) {
        throw new Error(
          `Invoice ${invoiceId} stayed in ${String(snapshot.state)}, wanted ${wanted}`,
        );
      }
      if (snapshot.state === 'EXTENDING' && !kicked && Date.now() - startedAt > 2_000) {
        kicked = true;
        await stepTwoWorker.process({ data: { invoiceId } } as never, 'e2e-token');
      }
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  };

  const extract = async (documentId: string): Promise<string> => {
    await moduleRef
      .get(BusinessPartnerPortalSupplierDocumentExtractionWorker, { strict: false })
      .extract(documentId);

    return invoiceOfDocument(documentId);
  };

  const grantManualEdge = async (from: string, to: string) => {
    const transition = (
      await rows(
        sql`SELECT id FROM automation_state_machine_transition
            WHERE machine_id = ${machineId} AND from_state_id = ${stateIds[from]}
              AND to_state_id = ${stateIds[to]} AND is_automatic = false`,
      )
    )[0]!;
    grantedTransitionIds.push(transition.id as string);
    await db.execute(
      sql`INSERT INTO automation_state_machine_transition_role (state_machine_transition_id, role_id)
          VALUES (${transition.id}, ${ROLE_ID})`,
    );
  };

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(BusinessPartnerPortalInvoiceOcrService)
      .useValue(ocr)
      .overrideProvider(BusinessPartnerPortalExtractionStepTwoService)
      .useValue(stepTwo)
      .overrideProvider(STORAGE_ACCOUNT_FILE_MANAGER)
      .useValue(fileManager)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });

    await db.execute(sql`INSERT INTO iam_role (id, name, is_master, created_at)
      VALUES (${ROLE_ID}, ${`e2e-bpp-doubt-role-${RUN_KEY}`}, false, NOW())`);
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-bpp-doubt-${ACCOUNT_ID}@test.local`}, ${`e2e-bpp-doubt-${ACCOUNT_ID}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], '{"all":[]}'::jsonb, ARRAY[]::uuid[], NOW()
      )`);
    await db.execute(
      sql`INSERT INTO iam_role_account (role_id, account_id) VALUES (${ROLE_ID}, ${ACCOUNT_ID})`,
    );

    machineId = (
      await rows(
        sql`SELECT id FROM automation_state_machine_machine WHERE entity_type = ${ENTITY_TYPE} AND field = 'stateId'`,
      )
    )[0]!.id as string;
    for (const state of await rows(
      sql`SELECT id, code FROM automation_state_machine_state WHERE machine_id = ${machineId}`,
    )) {
      stateIds[state.code as string] = state.id as string;
    }

    await grantManualEdge('IN_REVIEW', 'EXTRACTED');
    await grantManualEdge('IN_REVIEW', 'EXTENDING');

    await insertDocument(DOCUMENT_IDS.accept, `E2E-DBT-A-${RUN_KEY}`);
    await insertDocument(DOCUMENT_IDS.reprocess, `E2E-DBT-B-${RUN_KEY}`);
  }, 120_000);

  beforeEach(() => {
    vi.clearAllMocks();
    fileManager.readFile.mockResolvedValue(Buffer.from('%PDF-1.7 e2e'));
    ocr.analyze.mockResolvedValue(DOUBTFUL_READING);
    stepTwo.submit.mockResolvedValue({
      status: 'completed',
      answer: { header: [], lines: [], reconciliation: RECONCILIATION },
      reader: { model: 'e2e-stub-step-two', promptVersion: 'e2e' },
    });
  });

  afterAll(async () => {
    const invoiceIds = (
      await rows(
        sql`SELECT purchase_invoice_header_id AS id FROM business_partner_portal_supplier_document
            WHERE id IN (${DOCUMENT_IDS.accept}, ${DOCUMENT_IDS.reprocess})
              AND purchase_invoice_header_id IS NOT NULL`,
      )
    ).map((row) => row.id as string);

    for (const id of invoiceIds) {
      for (const statement of [
        sql`DELETE FROM business_partner_portal_purchase_invoice_trace WHERE purchase_invoice_header_id = ${id}`,
        sql`DELETE FROM automation_state_machine_history WHERE item_id = ${id}`,
        sql`DELETE FROM business_partner_portal_purchase_invoice_position_tax
            WHERE purchase_invoice_position_id IN (
              SELECT id FROM business_partner_portal_purchase_invoice_position
              WHERE purchase_invoice_header_id = ${id})`,
        sql`DELETE FROM business_partner_portal_purchase_invoice_position WHERE purchase_invoice_header_id = ${id}`,
        sql`DELETE FROM business_partner_portal_purchase_invoice_tax_breakdown WHERE purchase_invoice_header_id = ${id}`,
      ]) {
        await db.execute(statement).catch(() => undefined);
      }
    }
    await db.execute(
      sql`DELETE FROM business_partner_portal_supplier_document WHERE id IN (${DOCUMENT_IDS.accept}, ${DOCUMENT_IDS.reprocess})`,
    );
    for (const id of invoiceIds) {
      await db.execute(sql`DELETE FROM ${sql.raw(HEADER_TABLE)} WHERE id = ${id}`);
    }
    for (const id of grantedTransitionIds) {
      await db.execute(
        sql`DELETE FROM automation_state_machine_transition_role
            WHERE state_machine_transition_id = ${id} AND role_id = ${ROLE_ID}`,
      );
    }
    await db.execute(sql`DELETE FROM iam_role_account WHERE account_id = ${ACCOUNT_ID}`);
    await db.execute(sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`);
    await db.execute(sql`DELETE FROM iam_role WHERE id = ${ROLE_ID}`);
    await app.close();
  });

  it('classifies the totals that do not add up as DOUBTFUL and sends the invoice to step 2 even without a supplier', async () => {
    const invoiceId = await extract(DOCUMENT_IDS.accept);

    const document = (
      await rows(
        sql`SELECT classification, status, ocr_data FROM business_partner_portal_supplier_document WHERE id = ${DOCUMENT_IDS.accept}`,
      )
    )[0]!;
    expect(document.classification).toBe('DOUBTFUL');
    expect(document.ocr_data).toEqual({
      reader: DOUBTFUL_READING.reader,
      reading: DOUBTFUL_READING.reading,
    });
    expect(ocr.analyze).toHaveBeenCalledTimes(1);

    // The invoice has no supplier, and still goes through EXTENDING and step 2.
    const inReview = await settleIn(invoiceId, 'IN_REVIEW');
    expect(stepTwo.submit).toHaveBeenCalledTimes(1);
    expect(inReview.issues).toContain('DOUBTFUL_DOCUMENT');
    expect(inReview.issues).not.toContain('WITHOUT_SUPPLIER');
    expect(
      (inReview.extracted_data as { doubtReasons: { code: string }[] }).doubtReasons.map(
        (reason) => reason.code,
      ),
    ).toEqual(['TOTALS_DO_NOT_RECONCILE']);
  });

  it('applies the valid reconciliation action, traces it and records that step 2 reconciled', async () => {
    const invoiceId = await invoiceOfDocument(DOCUMENT_IDS.accept);

    const snapshot = await snapshotOf(invoiceId);
    expect(snapshot.state).toBe('IN_REVIEW');
    expect(snapshot.subtotal).toBe('195.39');
    expect(snapshot.total_amount).toBe('235.54');
    const extractedData = snapshot.extracted_data as {
      header: { subtotal: number };
      stepTwo: { isReconciled: boolean };
    };
    expect(extractedData.header.subtotal).toBe(195.39);
    expect(extractedData.stepTwo.isReconciled).toBe(true);

    const trace = (
      await rows(
        sql`SELECT detail FROM business_partner_portal_purchase_invoice_trace
            WHERE purchase_invoice_header_id = ${invoiceId}
              AND event_type = 'EXTRACTION_STEP_TWO_RECONCILED'`,
      )
    )[0]!.detail as {
      model: string;
      promptVersion: string;
      reconciled: boolean;
      actions: { field: string; outcome: string }[];
    };
    expect(trace.model).toBe('e2e-stub-step-two');
    expect(trace.promptVersion).toBe('e2e');
    expect(trace.reconciled).toBe(true);
    expect(trace.actions.map(({ field, outcome }) => [field, outcome])).toEqual([
      ['subtotal', 'APPLIED'],
      ['totalAmount', 'CONFIRMED'],
    ]);
  });

  it('accept review stamps doubtAcceptedAt in the move that leaves IN_REVIEW, and the doubt never comes back', async () => {
    const invoiceId = await invoiceOfDocument(DOCUMENT_IDS.accept);
    // Accept review needs a supplier; the identification is not part of this scenario.
    await db.execute(
      sql`UPDATE ${sql.raw(HEADER_TABLE)} SET business_partner_id = ${SUPPLIER_ID} WHERE id = ${invoiceId}`,
    );

    const moved = await moduleRef
      .get(BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderHandler, { strict: false })
      .main({ id: invoiceId }, { currentAccount } as never);

    expect(moved.stateId).toBe(stateIds.EXTRACTED);
    expect(moved.issues).not.toContain('DOUBTFUL_DOCUMENT');
    const accepted = await rows(
      sql`SELECT doubt_accepted_at FROM ${sql.raw(HEADER_TABLE)} WHERE id = ${invoiceId}`,
    );
    expect(accepted[0]!.doubt_accepted_at).not.toBeNull();

    // The processing job takes it from here: it never returns to review for the doubt, and step 2
    // is not asked again.
    await new Promise((resolve) => setTimeout(resolve, 3_000));
    const later = await snapshotOf(invoiceId);
    expect(later.issues).not.toContain('DOUBTFUL_DOCUMENT');
    expect(stepTwo.submit).not.toHaveBeenCalled();
  });

  it('a reprocess of a reconciled, not accepted invoice returns to IN_REVIEW without calling the step 2 model', async () => {
    const invoiceId = await extract(DOCUMENT_IDS.reprocess);
    await settleIn(invoiceId, 'IN_REVIEW');
    expect(stepTwo.submit).toHaveBeenCalledTimes(1);
    stepTwo.submit.mockClear();

    await moduleRef
      .get(BusinessPartnerPortalReprocessPurchaseInvoiceHeaderHandler, { strict: false })
      .main({ id: invoiceId }, { currentAccount } as never);

    // The reprocess went through EXTENDING (the doubt is open) and the job, with nothing to ask,
    // moved it back to review.
    const back = await settleIn(invoiceId, 'IN_REVIEW');
    expect(back.issues).toContain('DOUBTFUL_DOCUMENT');
    expect(back.doubt_accepted_at).toBeNull();
    expect(stepTwo.submit).toHaveBeenCalledTimes(0);
    // Step 1 is not run again either: the reprocess reads persisted data only.
    expect(ocr.analyze).toHaveBeenCalledTimes(1);
  });
});
