import {
  BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum,
  BusinessPartnerPortalSupplierDocumentClassificationEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
  ToolsCustomFieldDefinitionTypeEnum,
} from '@api/graphql.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import type { BusinessPartnerPortalDoubtReason } from '../extraction-step-two/business-partner-portal-extraction-doubt.types.js';
import type { BusinessPartnerPortalInvoiceOcrResult } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import { BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService } from './business-partner-portal-purchase-invoice-create-from-extraction.service.js';

const DOCUMENT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const LINKED_AT = new Date('2026-09-01T10:05:00Z');
const RECEIVED_STATE_ID = '11111111-1111-4111-8111-111111111111';

const ocrResult = (): BusinessPartnerPortalInvoiceOcrResult => ({
  classification: { isInvoice: true, needsReview: false, reviewReason: null },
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
    {
      description: 'Widget',
      quantity: 2,
      unitPrice: 10,
      amount: 20,
      taxRate: 21,
    },
    {
      description: 'Service',
      quantity: 1,
      unitPrice: 80,
      amount: 80,
      taxRate: null,
    },
  ],
  taxes: [{ kind: 'TAX', rate: 21, taxableAmount: 100, taxAmount: 21 }],
  extraFields: [],
  reading: {
    agent: 'invoice-step-one',
    version: '1.0',
    runId: 'run-1',
    model: 'claude-haiku-5-5-20260101',
  },
  rawResponse: {},
});

// The lines print the tax included (110 + 110 = the total) while the subtotal is 200.
const taxInclusiveOcrResult = (total = 220): BusinessPartnerPortalInvoiceOcrResult => ({
  ...ocrResult(),
  header: { ...ocrResult().header, subtotal: 200, totalTax: 20, total },
  lines: [
    {
      description: 'Room',
      quantity: 1,
      unitPrice: 110,
      amount: 110,
      taxRate: 10,
    },
    {
      description: 'Breakfast',
      quantity: null,
      unitPrice: null,
      amount: 110,
      taxRate: 10,
    },
  ],
  taxes: [{ kind: 'TAX', rate: 10, taxableAmount: 200, taxAmount: 20 }],
});

const catalogTax = (id: string, percentage: number) => ({
  id,
  code: id,
  percentage,
  category: 'STANDARD_VAT',
  administrativeAreaLevel1Id: null as string | null,
  fiscalPositionIds: [],
});

const documentOutcome = {
  ocrData: { analyzeResult: {} },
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
  const taxReader = { findActivePurchaseTaxesByCountry: vi.fn() };
  const transitioner = { enter: vi.fn() };
  const definitionReader = { listActiveDefinitions: vi.fn() };
  let failPosition: () => boolean;

  let service: BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService;

  const run = (
    result = ocrResult(),
    legalEntityId: string | null = 'le-1',
    doubtReasons: BusinessPartnerPortalDoubtReason[] = [],
  ) =>
    service.main({
      documentId: DOCUMENT_ID,
      legalEntityId,
      documentOutcome: documentOutcome as never,
      result,
      doubtReasons,
    });

  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(LINKED_AT);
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
    findLegalEntityService.main.mockResolvedValue({
      totalAmountTolerance: '0.01',
      countryId: 'es',
      rowAmountTolerance: '0.02',
    });
    taxReader.findActivePurchaseTaxesByCountry.mockResolvedValue(
      [21, 10, 4].map((percentage) => catalogTax(`t${percentage}`, percentage)),
    );
    definitionReader.listActiveDefinitions.mockResolvedValue([]);
    transitioner.enter.mockImplementation(
      async (
        _type: string,
        _field: string,
        _id: string,
        _account: unknown,
        options: { transaction?: FakeTx },
      ) => {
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
      taxReader as never,
      definitionReader as never,
    );
  });

  describe('the doubt and the reading kept in the snapshot (BR-BPP-PURCHASE-INVOICE-HEADER-069)', () => {
    it('stores the doubt reasons the extraction found, with no review yet', async () => {
      const reasons: BusinessPartnerPortalDoubtReason[] = [
        { code: 'TOTALS_MISMATCH', taxBase: 100, taxAmount: 21, total: 130 },
      ];

      await run(ocrResult(), 'le-1', reasons);

      const header = calls.find((call) => call.name === 'header')!.payload as {
        extractedData: { doubt: unknown; readings: unknown[] };
      };
      expect(header.extractedData.doubt).toEqual({ reasons, review: null });
      expect(header.extractedData.readings).toEqual([
        {
          step: 'STEP_ONE',
          model: 'claude-haiku-5-5-20260101',
          agent: 'invoice-step-one',
          version: '1.0',
          runId: 'run-1',
          replacedFields: [],
        },
      ]);
    });
  });

  describe('the extra fields kept in the snapshot', () => {
    const extraFields = [
      { name: 'agencyCode', value: 'MAD01' },
      { name: 'taxSecret', value: 'S-123' },
    ];

    it('leave out the ones of an ENCRYPTED header definition, so no plaintext of them is stored', async () => {
      definitionReader.listActiveDefinitions.mockResolvedValue([
        { id: 'd-1', key: 'agencyCode', type: ToolsCustomFieldDefinitionTypeEnum.TEXT },
        { id: 'd-2', key: 'taxSecret', type: ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED },
      ]);

      await run({ ...ocrResult(), extraFields });

      const header = calls.find((call) => call.name === 'header')!.payload as {
        extractedData: { extraFields: { name: string }[] };
      };
      expect(header.extractedData.extraFields.map((field) => field.name)).toEqual(['agencyCode']);
      expect(definitionReader.listActiveDefinitions).toHaveBeenCalledWith(
        'BusinessPartnerPortalPurchaseInvoiceHeader',
      );
    });

    it('leave out the ones of an ENCRYPTED line definition too', async () => {
      definitionReader.listActiveDefinitions.mockImplementation(async (entityType: string) =>
        entityType === 'BusinessPartnerPortalPurchaseInvoicePosition'
          ? [{ id: 'd-2', key: 'taxSecret', type: ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED }]
          : [{ id: 'd-1', key: 'agencyCode', type: ToolsCustomFieldDefinitionTypeEnum.TEXT }],
      );

      await run({ ...ocrResult(), extraFields });

      const header = calls.find((call) => call.name === 'header')!.payload as {
        extractedData: { extraFields: { name: string }[] };
      };
      expect(header.extractedData.extraFields.map((field) => field.name)).toEqual(['agencyCode']);
    });

    it('leave out a name that no active definition has: it can be a misspelled ENCRYPTED one', async () => {
      definitionReader.listActiveDefinitions.mockResolvedValue([
        { id: 'd-1', key: 'agencyCode', type: ToolsCustomFieldDefinitionTypeEnum.TEXT },
      ]);

      await run({ ...ocrResult(), extraFields });

      const header = calls.find((call) => call.name === 'header')!.payload as {
        extractedData: { extraFields: { name: string }[] };
      };
      expect(header.extractedData.extraFields.map((field) => field.name)).toEqual(['agencyCode']);
    });

    it('cost no definition read when the OCR found no extra field', async () => {
      await run();

      expect(definitionReader.listActiveDefinitions).not.toHaveBeenCalled();
    });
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

    const [entityType, field, itemId, account] = transitioner.enter.mock.calls[0];
    expect(entityType).toBe(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE);
    expect(field).toBe('stateId');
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
      status: BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED,
      linkedAt: LINKED_AT,
    });
  });

  it('moves the document to LINKED with linkedAt in the same write as the link, overriding the PROCESSED outcome', async () => {
    await run();

    const document = calls.find((call) => call.name === 'document')!.payload;
    expect(document.status).toBe(BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED);
    expect(document.linkedAt).toEqual(LINKED_AT);
    // The `write` fake throws when the update does not carry the transaction, and `committed`
    // only holds it when the whole callback resolved.
    expect(committed).toContain('document');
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

  describe('breakdown read with only the tax amount', () => {
    // CORVELA 2026/000001: the lines print the tax included and the breakdown has only the cuota.
    const corvelaOcrResult = (
      overrides: Partial<BusinessPartnerPortalInvoiceOcrResult> = {},
    ): BusinessPartnerPortalInvoiceOcrResult => ({
      ...ocrResult(),
      header: { ...ocrResult().header, subtotal: 237.27, totalTax: 23.73, total: 261 },
      lines: [
        {
          description: 'Room',
          quantity: null,
          unitPrice: null,
          amount: 200,
          taxRate: null,
        },
        {
          description: 'Breakfast',
          quantity: null,
          unitPrice: null,
          amount: 61,
          taxRate: null,
        },
      ],
      taxes: [{ kind: 'TAX', rate: null, taxableAmount: null, taxAmount: 23.73 }],
      ...overrides,
    });
    const breakdown = () => calls.find((call) => call.name === 'taxBreakdown')!.payload;
    const deducedTraces = () =>
      createTraceService.main.mock.calls
        .map(([payload]) => payload)
        .filter(
          ({ eventType }) =>
            eventType === BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.TAX_RATE_DEDUCED,
        );
    const positionTaxes = () =>
      calls.filter((call) => call.name === 'positionTax').map((call) => call.payload.percentage);

    it('completes the breakdown and the line taxes and writes the trace in the same transaction', async () => {
      const invoiceId = await run(corvelaOcrResult());

      expect(taxReader.findActivePurchaseTaxesByCountry).toHaveBeenCalledWith('es');
      expect(breakdown()).toMatchObject({ percentage: 10, base: 237.27, amount: 23.73 });
      expect(positionTaxes()).toEqual([10, 10]);
      expect(committed).toContain('trace');
      const traces = createTraceService.main.mock.calls.map(([payload]) => payload);
      expect(deducedTraces()).toHaveLength(1);
      expect(traces).toContainEqual({
        id: expect.any(String),
        purchaseInvoiceHeaderId: invoiceId,
        eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.TAX_RATE_DEDUCED,
        accountId: null,
        detail: { subtotal: 237.27, taxAmount: 23.73, total: 261, tolerance: 0.01, percentage: 10 },
      });
    });

    it('writes the deduced values to extractedData, not to the OCR data of the document', async () => {
      await run(corvelaOcrResult());

      const header = calls.find((call) => call.name === 'header')!.payload as {
        extractedData: { taxBreakdowns: unknown[] };
      };
      expect(header.extractedData.taxBreakdowns).toEqual([
        { percentage: 10, base: 237.27, amount: 23.73 },
      ]);
      const document = calls.find((call) => call.name === 'document')!.payload;
      expect(document.ocrData).toEqual(documentOutcome.ocrData);
    });

    it('commits no invoice when the trace write fails', async () => {
      createTraceService.main.mockImplementation(async (payload: { eventType: string }, meta) => {
        if (
          payload.eventType ===
          BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.TAX_RATE_DEDUCED
        ) {
          throw new Error('trace failed');
        }
        await write('trace')(payload as never, meta);
      });

      await expect(run(corvelaOcrResult())).rejects.toThrow('trace failed');

      expect(committed).toEqual([]);
    });

    it('deduces nothing and writes no trace when the percentage matches no catalog tax', async () => {
      taxReader.findActivePurchaseTaxesByCountry.mockResolvedValue([catalogTax('t21', 21)]);

      await run(corvelaOcrResult());

      expect(breakdown()).toMatchObject({ percentage: null, base: null, amount: 23.73 });
      expect(positionTaxes()).toEqual([]);
      expect(deducedTraces()).toEqual([]);
    });

    it('compares subtotal plus tax amount with the total using the tolerance of the legal entity', async () => {
      findLegalEntityService.main.mockResolvedValue({
        totalAmountTolerance: '0.05',
        countryId: 'es',
        rowAmountTolerance: '0.02',
      });

      await run(corvelaOcrResult({ header: { ...corvelaOcrResult().header, total: 261.04 } }));

      expect(breakdown()).toMatchObject({ percentage: 10 });
    });

    it('scopes the catalog to the region of the legal entity and excludes withholdings', async () => {
      findLegalEntityService.main.mockResolvedValue({
        totalAmountTolerance: '0.01',
        countryId: 'es',
        rowAmountTolerance: '0.02',
        administrativeAreaLevel1Id: 'canarias',
      });
      taxReader.findActivePurchaseTaxesByCountry.mockResolvedValue([
        { ...catalogTax('igic7', 7), administrativeAreaLevel1Id: 'canarias' },
        { ...catalogTax('irpf7', 7), category: 'WITHHOLDING' },
      ]);

      await run(
        corvelaOcrResult({
          header: { ...corvelaOcrResult().header, subtotal: 100, totalTax: 7, total: 107 },
          lines: [],
          taxes: [{ kind: 'TAX', rate: null, taxableAmount: null, taxAmount: 7 }],
        }),
      );

      expect(breakdown()).toMatchObject({ percentage: 7, base: 100 });
    });

    it('does not read the catalog when the figures do not add up to the total', async () => {
      await run(corvelaOcrResult({ header: { ...corvelaOcrResult().header, total: 300 } }));

      expect(taxReader.findActivePurchaseTaxesByCountry).not.toHaveBeenCalled();
    });

    it('deduces nothing without a legal entity: there is no country catalog to match', async () => {
      await run(corvelaOcrResult(), null);

      expect(taxReader.findActivePurchaseTaxesByCountry).not.toHaveBeenCalled();
      expect(breakdown()).toMatchObject({ percentage: null, base: null });
      expect(deducedTraces()).toEqual([]);
    });

    it('does not read the tax catalog when the breakdown already carries its percentage', async () => {
      await run(ocrResult());

      expect(taxReader.findActivePurchaseTaxesByCountry).not.toHaveBeenCalled();

      expect(deducedTraces()).toEqual([]);
      expect(breakdown()).toMatchObject({ percentage: 21, base: 100, amount: 21 });
    });
  });
});
