import {
  BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum,
  BusinessPartnerPortalSupplierDocumentClassificationEnum,
} from '@api/graphql.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import type { BusinessPartnerPortalInvoiceOcrResult } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import { BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService } from './business-partner-portal-purchase-invoice-create-from-extraction.service.js';

const DOCUMENT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const RECEIVED_STATE_ID = '11111111-1111-4111-8111-111111111111';

const ocrResult = (): BusinessPartnerPortalInvoiceOcrResult => ({
  classification: { isInvoice: true, confidence: 0.9 },
  header: {
    supplierTaxId: 'B12345678',
    supplierName: 'ACME SL',
    supplierAddress: null,
    customerTaxId: 'A87654321',
    invoiceNumber: 'F-77',
    invoiceDate: '2026-09-01',
    dueDate: null,
    paymentTerms: null,
    currencyCode: 'EUR',
    subtotal: 100,
    totalTax: 21,
    total: 121,
  },
  lines: [
    { description: 'Widget', quantity: 2, unitPrice: 10, amount: 20, taxRate: 21 },
    { description: 'Service', quantity: 1, unitPrice: 80, amount: 80, taxRate: null },
  ],
  taxes: [{ rate: 21, taxableAmount: 100, taxAmount: 21 }],
  extraFields: [],
  tables: [],
  rawResponse: {},
});

// The lines print the tax included (110 + 110 = the total) while the subtotal is 200.
const taxInclusiveOcrResult = (total = 220): BusinessPartnerPortalInvoiceOcrResult => ({
  ...ocrResult(),
  header: { ...ocrResult().header, subtotal: 200, totalTax: 20, total },
  lines: [
    { description: 'Room', quantity: 1, unitPrice: 110, amount: 110, taxRate: 10 },
    { description: 'Breakfast', quantity: null, unitPrice: null, amount: 110, taxRate: 10 },
  ],
  taxes: [{ rate: 10, taxableAmount: 200, taxAmount: 20 }],
});

const documentOutcome = {
  ocrData: { analyzeResult: {} },
  ocrConfidenceScore: 90,
  classification: BusinessPartnerPortalSupplierDocumentClassificationEnum.INVOICE,
  status: 'PROCESSED',
  processedAt: new Date('2026-09-01T10:00:00Z'),
  errorCode: null,
  errorMessage: null,
};

interface FakeTx {
  staged: string[];
}

describe('BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService', () => {
  // A fake transaction that stages writes and keeps them only when its callback resolves: a write
  // that does not carry the transaction in its repository options is a failure, and a rejected
  // callback leaves `committed` empty, like a rollback.
  let committed: string[];
  let calls: { name: string; payload: Record<string, unknown> }[];
  const db = {
    transaction: vi.fn(async (callback: (tx: FakeTx) => Promise<unknown>) => {
      const tx: FakeTx = { staged: [] };
      const result = await callback(tx);
      committed.push(...tx.staged);
      return result;
    }),
  };

  const write =
    (name: string, failOn?: () => boolean) =>
    async (payload: Record<string, unknown>, ...rest: unknown[]) => {
      const meta = rest.find(
        (candidate): candidate is { repositoryOptions?: { transaction?: FakeTx } } =>
          typeof candidate === 'object' && candidate !== null && 'repositoryOptions' in candidate,
      );
      const tx = meta?.repositoryOptions?.transaction;
      if (!tx) throw new Error(`${name} wrote outside the transaction`);
      calls.push({ name, payload });
      if (failOn?.()) throw new Error(`${name} failed`);
      tx.staged.push(name);
    };

  const createHeaderService = { main: vi.fn() };
  const createPositionService = { main: vi.fn() };
  const createPositionTaxService = { main: vi.fn() };
  const createTaxBreakdownService = { main: vi.fn() };
  const updateDocumentService = { main: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  const transitioner = { enter: vi.fn() };
  let failPosition: () => boolean;

  let service: BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService;

  const run = (result = ocrResult(), legalEntityId: string | null = 'le-1') =>
    service.main({
      documentId: DOCUMENT_ID,
      legalEntityId,
      documentOutcome: documentOutcome as never,
      result,
    });

  beforeEach(() => {
    vi.clearAllMocks();
    committed = [];
    calls = [];
    failPosition = () => false;
    createHeaderService.main.mockImplementation(write('header'));
    createPositionService.main.mockImplementation(write('position', () => failPosition()));
    createPositionTaxService.main.mockImplementation(write('positionTax'));
    createTaxBreakdownService.main.mockImplementation(write('taxBreakdown'));
    // The document update has the (payload, constraint, meta) shape of the generated service.
    updateDocumentService.main.mockImplementation(write('document'));
    createTraceService.main.mockImplementation(write('trace'));
    findLegalEntityService.main.mockResolvedValue({ totalAmountTolerance: '0.01' });
    transitioner.enter.mockImplementation(
      async (_type: string, _id: string, _account: unknown, options: { transaction?: FakeTx }) => {
        if (!options.transaction) throw new Error('enter wrote outside the transaction');
        options.transaction.staged.push('enter');
        return { id: RECEIVED_STATE_ID, code: 'RECEIVED' };
      },
    );

    service = new BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService(
      db as never,
      transitioner as never,
      createHeaderService as never,
      createPositionService as never,
      createPositionTaxService as never,
      createTaxBreakdownService as never,
      updateDocumentService as never,
      findLegalEntityService as never,
      createTraceService as never,
    );
  });

  it('writes the invoice entry, header, positions, taxes, breakdown and the document outcome in ONE committed transaction', async () => {
    const invoiceId = await run();

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(committed).toEqual([
      'enter',
      'header',
      'position',
      'positionTax',
      'position',
      'taxBreakdown',
      'document',
    ]);
    expect(invoiceId).toEqual(expect.any(String));
  });

  it('enters the invoice into the state machine as the system, so it is born in the initial state', async () => {
    const invoiceId = await run();

    const [entityType, itemId, account] = transitioner.enter.mock.calls[0];
    expect(entityType).toBe(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE);
    expect(itemId).toBe(invoiceId);
    expect(account).toBeNull();
    const header = calls.find((call) => call.name === 'header')!.payload;
    expect(header).toMatchObject({ id: invoiceId, stateId: RECEIVED_STATE_ID });
  });

  it('links the children to the invoice and the document to the invoice (the 1:1 link)', async () => {
    const invoiceId = await run();

    const positions = calls.filter((call) => call.name === 'position').map((call) => call.payload);
    expect(positions.map((p) => p.purchaseInvoiceHeaderId)).toEqual([invoiceId, invoiceId]);
    expect(positions.map((p) => p.positionNumber)).toEqual([1, 2]);

    const positionTax = calls.find((call) => call.name === 'positionTax')!.payload;
    expect(positionTax).toMatchObject({
      purchaseInvoicePositionId: positions[0].id,
      percentage: 21,
    });

    const breakdown = calls.find((call) => call.name === 'taxBreakdown')!.payload;
    expect(breakdown).toMatchObject({ purchaseInvoiceHeaderId: invoiceId, base: 100, amount: 21 });

    const document = calls.find((call) => call.name === 'document')!.payload;
    expect(document).toEqual({
      id: DOCUMENT_ID,
      ...documentOutcome,
      purchaseInvoiceHeaderId: invoiceId,
    });
  });

  it('writes the mapped header with the document legal entity and no supplier relation', async () => {
    await run();

    const header = calls.find((call) => call.name === 'header')!.payload;
    expect(header).toMatchObject({
      supplierTin: 'B12345678',
      legalEntityTin: 'A87654321',
      legalEntityId: 'le-1',
      totalAmount: 121,
    });
    expect(header).not.toHaveProperty('businessPartnerId');
    expect(header).not.toHaveProperty('invoiceNumber');
  });

  it('commits nothing and propagates the error when a write fails mid-way, so the job retries the OCR', async () => {
    failPosition = () => calls.filter((call) => call.name === 'position').length === 2;

    await expect(run()).rejects.toThrow('position failed');

    expect(committed).toEqual([]);
    expect(updateDocumentService.main).not.toHaveBeenCalled();
  });

  it('commits nothing when the document write fails after the invoice rows were staged', async () => {
    updateDocumentService.main.mockRejectedValue(new Error('document failed'));

    await expect(run()).rejects.toThrow('document failed');

    expect(committed).toEqual([]);
  });

  it('writes no invoice row when the state machine rejects the entry', async () => {
    transitioner.enter.mockRejectedValue(new Error('no machine registered'));

    await expect(run()).rejects.toThrow('no machine registered');

    expect(createHeaderService.main).not.toHaveBeenCalled();
    expect(committed).toEqual([]);
  });

  describe('line amounts printed with the tax included', () => {
    const positionTotals = () =>
      calls.filter((call) => call.name === 'position').map((call) => call.payload.positionTotal);

    it('stores the net amounts and writes the conversion trace in the same transaction', async () => {
      const invoiceId = await run(taxInclusiveOcrResult());

      expect(positionTotals()).toEqual([100, 100]);
      expect(committed).toEqual([
        'enter',
        'header',
        'position',
        'positionTax',
        'position',
        'positionTax',
        'taxBreakdown',
        'trace',
        'document',
      ]);
      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(createTraceService.main.mock.calls[0][0]).toEqual({
        id: expect.any(String),
        purchaseInvoiceHeaderId: invoiceId,
        eventType:
          BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED,
        accountId: null,
        detail: {
          subtotal: 200,
          total: 220,
          tolerance: 0.01,
          lines: [
            { positionNumber: 1, before: 110, after: 100 },
            { positionNumber: 2, before: 110, after: 100 },
          ],
        },
      });
    });

    it('commits no invoice when the trace write fails', async () => {
      createTraceService.main.mockRejectedValue(new Error('trace failed'));

      await expect(run(taxInclusiveOcrResult())).rejects.toThrow('trace failed');

      expect(committed).toEqual([]);
    });

    it('writes no trace when the lines are read as printed', async () => {
      await run();

      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it('compares the sums with the total tolerance of the legal entity of the document', async () => {
      findLegalEntityService.main.mockResolvedValue({ totalAmountTolerance: '0.05' });

      await run(taxInclusiveOcrResult(220.04));

      expect(findLegalEntityService.main).toHaveBeenCalledWith('le-1');
      expect(positionTotals()).toEqual([100, 100]);
      expect(createTraceService.main.mock.calls[0][0].detail).toMatchObject({ tolerance: 0.05 });
    });

    it('uses one cent without a legal entity and reads no entity', async () => {
      await run(taxInclusiveOcrResult(220.04), null);

      expect(findLegalEntityService.main).not.toHaveBeenCalled();
      expect(positionTotals()).toEqual([110, 110]);
      expect(createTraceService.main).not.toHaveBeenCalled();
    });
  });
});
