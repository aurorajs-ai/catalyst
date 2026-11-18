import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/get/business-partner-portal-get-purchase-invoice-position-taxes.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/update/business-partner-portal-update-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/get/business-partner-portal-get-purchase-invoice-tax-breakdowns.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/update/business-partner-portal-update-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER } from '@bridges/business-partner-portal/purchase-tax/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceTaxValidationService } from './business-partner-portal-purchase-invoice-tax-validation.service.js';
import { BusinessPartnerPortalSupplierFiscalLocationService } from './business-partner-portal-supplier-fiscal-location.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceTaxValidationService', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const LEGAL_ENTITY_ID = '33333333-3333-4333-8333-333333333333';
  const COUNTRY_ID = '44444444-4444-4444-8444-444444444444';
  const SUPPLIER_ID = '77777777-7777-4777-8777-777777777777';
  const SUPPLIER_COUNTRY_ID = '88888888-8888-4888-8888-888888888888';

  // Drizzle returns numeric columns as strings: the service must cope with that.
  const invoice = {
    id: INVOICE_ID,
    legalEntityId: LEGAL_ENTITY_ID,
    businessPartnerId: SUPPLIER_ID,
    fiscalPositionId: null,
    subtotal: '100.00',
    totalAmount: '121.00',
    taxAmount: '21.00',
  };
  const legalEntity = {
    id: LEGAL_ENTITY_ID,
    countryId: COUNTRY_ID,
    sendWithUnmatchedTaxes: false,
    sendWithAmbiguousTaxes: false,
    rowAmountTolerance: '0.02',
    totalAmountTolerance: '0.10',
  };
  const vat21 = {
    id: 'vat-21',
    code: 'S1',
    percentage: 21,
    category: 'STANDARD_VAT',
    administrativeAreaLevel1Id: null,
    fiscalPositionIds: [],
  };

  const findInvoiceService = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  const fiscalLocationService = { main: vi.fn() };
  const getPositionsService = { main: vi.fn() };
  const getPositionTaxesService = { main: vi.fn() };
  const getBreakdownsService = { main: vi.fn() };
  const updatePositionTaxService = { main: vi.fn() };
  const updateBreakdownService = { main: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const taxReader = { findActivePurchaseTaxesByCountry: vi.fn() };
  const tx = { marker: 'transaction' };
  const sequence: string[] = [];
  const db = {
    transaction: vi.fn(async (callback: (transaction: unknown) => Promise<unknown>) => {
      sequence.push('tx:begin');
      const result = await callback(tx);
      sequence.push('tx:commit');
      return result;
    }),
  };

  let service: BusinessPartnerPortalPurchaseInvoiceTaxValidationService;

  const breakdown = (overrides: Record<string, unknown> = {}) => ({
    id: 'brk-1',
    taxId: null,
    percentage: '21.00',
    base: '100.00',
    amount: '21.00',
    ...overrides,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence.length = 0;
    findInvoiceService.main.mockResolvedValue(invoice);
    findLegalEntityService.main.mockResolvedValue(legalEntity);
    fiscalLocationService.main.mockResolvedValue({
      countryId: SUPPLIER_COUNTRY_ID,
      administrativeAreaLevel1Id: null,
    });
    getPositionsService.main.mockResolvedValue([
      { id: 'pos-1', positionTotal: '100.00', purchaseInvoiceHeaderId: INVOICE_ID },
    ]);
    getPositionTaxesService.main.mockResolvedValue([]);
    getBreakdownsService.main.mockResolvedValue([breakdown()]);
    taxReader.findActivePurchaseTaxesByCountry.mockResolvedValue([vat21]);
    updateBreakdownService.main.mockImplementation(async () => {
      sequence.push('update:breakdown');
    });
    updatePositionTaxService.main.mockImplementation(async () => {
      sequence.push('update:positionTax');
    });
    createTraceService.main.mockImplementation(async () => {
      sequence.push('trace');
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceTaxValidationService,
        { provide: DRIZZLE_CONNECTION, useValue: db },
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        {
          provide: BusinessPartnerPortalFindLegalEntityByIdService,
          useValue: findLegalEntityService,
        },
        {
          provide: BusinessPartnerPortalSupplierFiscalLocationService,
          useValue: fiscalLocationService,
        },
        {
          provide: BusinessPartnerPortalGetPurchaseInvoicePositionsService,
          useValue: getPositionsService,
        },
        {
          provide: BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService,
          useValue: getPositionTaxesService,
        },
        {
          provide: BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService,
          useValue: getBreakdownsService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService,
          useValue: updatePositionTaxService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService,
          useValue: updateBreakdownService,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
        { provide: BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER, useValue: taxReader },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceTaxValidationService);
  });

  it('changes nothing without a legal entity: it cannot run, and TAX_ERROR stays as it is', async () => {
    findInvoiceService.main.mockResolvedValue({ ...invoice, legalEntityId: null });

    expect(await service.main(INVOICE_ID)).toEqual({ set: [], clear: [] });

    expect(findLegalEntityService.main).not.toHaveBeenCalled();
    expect(getBreakdownsService.main).not.toHaveBeenCalled();
    expect(db.transaction).not.toHaveBeenCalled();
    expect(createTraceService.main).not.toHaveBeenCalled();
  });

  it('validates an invoice whatever its state: the check no longer reads it', async () => {
    findInvoiceService.main.mockResolvedValue({ ...invoice, stateId: 'some-other-state' });

    expect(await service.main(INVOICE_ID)).toEqual({ set: [], clear: ['TAX_ERROR'] });
  });

  it('looks the catalog up by the country of the supplier, not by the one of the legal entity', async () => {
    await service.main(INVOICE_ID);

    expect(fiscalLocationService.main).toHaveBeenCalledWith(SUPPLIER_ID);
    expect(taxReader.findActivePurchaseTaxesByCountry).toHaveBeenCalledTimes(1);
    expect(taxReader.findActivePurchaseTaxesByCountry).toHaveBeenCalledWith(SUPPLIER_COUNTRY_ID);
    expect(taxReader.findActivePurchaseTaxesByCountry).not.toHaveBeenCalledWith(COUNTRY_ID);
  });

  it('matches an Italian supplier 10 % against the Italian tax, whatever the legal entity country', async () => {
    const italianVat10 = { ...vat21, id: 'it-vat-10', code: 'IT10', percentage: 10 };
    taxReader.findActivePurchaseTaxesByCountry.mockImplementation(async (countryId: string) =>
      countryId === SUPPLIER_COUNTRY_ID
        ? [italianVat10]
        : [{ ...vat21, id: 'es-vat-10', percentage: 10 }],
    );
    getBreakdownsService.main.mockResolvedValue([
      breakdown({ percentage: '10.00', amount: '10.00' }),
    ]);
    findInvoiceService.main.mockResolvedValue({ ...invoice, totalAmount: '110.00' });

    await service.main(INVOICE_ID);

    expect(updateBreakdownService.main).toHaveBeenCalledWith(
      { id: 'brk-1', taxId: 'it-vat-10' },
      undefined,
      { repositoryOptions: { transaction: tx } },
    );
  });

  it('does not run without a supplier: it clears TAX_ERROR and reads and writes nothing', async () => {
    findInvoiceService.main.mockResolvedValue({ ...invoice, businessPartnerId: null });

    expect(await service.main(INVOICE_ID)).toEqual({ set: [], clear: ['TAX_ERROR'] });

    expect(fiscalLocationService.main).not.toHaveBeenCalled();
    expect(taxReader.findActivePurchaseTaxesByCountry).not.toHaveBeenCalled();
    expect(db.transaction).not.toHaveBeenCalled();
    expect(updateBreakdownService.main).not.toHaveBeenCalled();
    expect(createTraceService.main).not.toHaveBeenCalled();
  });

  describe('supplier without billing address', () => {
    beforeEach(() => {
      fiscalLocationService.main.mockResolvedValue(null);
    });

    it('leaves every row TAX_UNMATCHED against an empty catalog and sets TAX_ERROR', async () => {
      expect(await service.main(INVOICE_ID)).toEqual({ set: ['TAX_ERROR'], clear: [] });

      expect(taxReader.findActivePurchaseTaxesByCountry).not.toHaveBeenCalled();
      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({ eventType: 'TAX_UNMATCHED' }),
        { repositoryOptions: { transaction: tx } },
      );
    });

    it('lets sendWithUnmatchedTaxes decide: with the flag TAX_ERROR is cleared', async () => {
      findLegalEntityService.main.mockResolvedValue({
        ...legalEntity,
        sendWithUnmatchedTaxes: true,
      });

      expect(await service.main(INVOICE_ID)).toEqual({ set: [], clear: ['TAX_ERROR'] });
    });
  });

  it('stores the taxId of a matched row inside a transaction and clears TAX_ERROR', async () => {
    expect(await service.main(INVOICE_ID)).toEqual({ set: [], clear: ['TAX_ERROR'] });

    expect(updateBreakdownService.main).toHaveBeenCalledWith(
      { id: 'brk-1', taxId: 'vat-21' },
      undefined,
      { repositoryOptions: { transaction: tx } },
    );
    expect(createTraceService.main).not.toHaveBeenCalled();
    expect(sequence).toEqual(['tx:begin', 'update:breakdown', 'tx:commit']);
  });

  it('stores the taxId of a position tax through its own service', async () => {
    getPositionTaxesService.main.mockResolvedValue([
      {
        id: 'ptx-1',
        purchaseInvoicePositionId: 'pos-1',
        taxId: null,
        percentage: '21.00',
        amount: null,
      },
    ]);
    getBreakdownsService.main.mockResolvedValue([]);

    await service.main(INVOICE_ID);

    expect(updatePositionTaxService.main).toHaveBeenCalledWith(
      { id: 'ptx-1', taxId: 'vat-21' },
      undefined,
      { repositoryOptions: { transaction: tx } },
    );
    expect(getPositionTaxesService.main).toHaveBeenCalledWith({
      where: { purchaseInvoicePositionId: { in: ['pos-1'] } },
    });
  });

  it('balances an invoice without breakdown rows with the header tax amount', async () => {
    getBreakdownsService.main.mockResolvedValue([]);

    expect(await service.main(INVOICE_ID)).toEqual({ set: [], clear: ['TAX_ERROR'] });

    // subtotal 100 + taxAmount 21 = totalAmount 121.
    expect(createTraceService.main).not.toHaveBeenCalled();
  });

  it('does not rewrite a taxId that is already the matched one', async () => {
    getBreakdownsService.main.mockResolvedValue([breakdown({ taxId: 'vat-21' })]);

    expect(await service.main(INVOICE_ID)).toEqual({ set: [], clear: ['TAX_ERROR'] });

    expect(updateBreakdownService.main).not.toHaveBeenCalled();
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it('keeps a stored taxId on a re-run: no write, no trace, and TAX_ERROR is cleared', async () => {
    getBreakdownsService.main.mockResolvedValue([
      breakdown({ taxId: 'reviewer-tax', percentage: '7.00', amount: '7.00' }),
    ]);
    findInvoiceService.main.mockResolvedValue({ ...invoice, totalAmount: '107.00' });

    expect(await service.main(INVOICE_ID)).toEqual({ set: [], clear: ['TAX_ERROR'] });

    expect(updateBreakdownService.main).not.toHaveBeenCalled();
    expect(createTraceService.main).not.toHaveBeenCalled();
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it('reads the independent data in parallel', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const slow = (value: unknown) => async () => {
      maxInFlight = Math.max(maxInFlight, ++inFlight);
      await new Promise((resolve) => setTimeout(resolve, 0));
      inFlight--;

      return value;
    };
    findLegalEntityService.main.mockImplementation(slow(legalEntity));
    getPositionsService.main.mockImplementation(slow([{ id: 'pos-1', positionTotal: '100.00' }]));
    getBreakdownsService.main.mockImplementation(slow([breakdown()]));

    await service.main(INVOICE_ID);

    expect(maxInFlight).toBe(3);
  });

  it('writes every trace row and the taxIds in one transaction and sets TAX_ERROR', async () => {
    getBreakdownsService.main.mockResolvedValue([
      breakdown(),
      breakdown({ id: 'brk-7', percentage: '7.00', amount: '9.00' }),
    ]);
    findInvoiceService.main.mockResolvedValue({ ...invoice, totalAmount: '130.00' });

    expect(await service.main(INVOICE_ID)).toEqual({ set: ['TAX_ERROR'], clear: [] });

    expect(createTraceService.main).toHaveBeenCalledTimes(2);
    expect(createTraceService.main).toHaveBeenCalledWith(
      {
        id: expect.any(String),
        purchaseInvoiceHeaderId: INVOICE_ID,
        accountId: null,
        eventType: 'TAX_UNMATCHED',
        detail: { rowKind: 'TAX_BREAKDOWN', rowId: 'brk-7', percentage: 7, sent: false },
      },
      { repositoryOptions: { transaction: tx } },
    );
    expect(createTraceService.main).toHaveBeenCalledWith(
      expect.objectContaining({ eventType: 'TAX_AMOUNT_MISMATCH' }),
      { repositoryOptions: { transaction: tx } },
    );
  });

  it('records an unmatched tax in the trace and sets no TAX_ERROR when the legal entity sends unmatched taxes', async () => {
    findLegalEntityService.main.mockResolvedValue({ ...legalEntity, sendWithUnmatchedTaxes: true });
    getBreakdownsService.main.mockResolvedValue([
      breakdown({ percentage: '7.00', amount: '7.00' }),
    ]);
    findInvoiceService.main.mockResolvedValue({ ...invoice, totalAmount: '107.00' });

    expect(await service.main(INVOICE_ID)).toEqual({ set: [], clear: ['TAX_ERROR'] });

    expect(createTraceService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: 'TAX_UNMATCHED',
        detail: expect.objectContaining({ sent: true }),
      }),
      { repositoryOptions: { transaction: tx } },
    );
  });

  describe('ambiguous tax (two candidates at 21 %)', () => {
    const vat21Twin = { ...vat21, id: 'vat-21-b', code: 'S2' };

    beforeEach(() => {
      taxReader.findActivePurchaseTaxesByCountry.mockResolvedValue([vat21, vat21Twin]);
    });

    it('sets TAX_ERROR and traces sent false when the legal entity does not send ambiguous taxes', async () => {
      expect(await service.main(INVOICE_ID)).toEqual({ set: ['TAX_ERROR'], clear: [] });

      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'TAX_AMBIGUOUS',
          detail: expect.objectContaining({ candidateCodes: ['S1', 'S2'], sent: false }),
        }),
        { repositoryOptions: { transaction: tx } },
      );
    });

    it('sets no TAX_ERROR and traces sent true when the legal entity sends ambiguous taxes', async () => {
      findLegalEntityService.main.mockResolvedValue({
        ...legalEntity,
        sendWithAmbiguousTaxes: true,
      });

      expect(await service.main(INVOICE_ID)).toEqual({ set: [], clear: ['TAX_ERROR'] });

      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'TAX_AMBIGUOUS',
          detail: expect.objectContaining({ sent: true }),
        }),
        { repositoryOptions: { transaction: tx } },
      );
    });
  });

  it('reports no issue change when the transaction fails: the error reaches the caller', async () => {
    getBreakdownsService.main.mockResolvedValue([
      breakdown({ percentage: '7.00', amount: '7.00' }),
    ]);
    findInvoiceService.main.mockResolvedValue({ ...invoice, totalAmount: '107.00' });
    createTraceService.main.mockRejectedValue(new Error('trace failed'));

    await expect(service.main(INVOICE_ID)).rejects.toThrow('trace failed');
  });

  it('applies the tolerances of the legal entity, read from their string form', async () => {
    findInvoiceService.main.mockResolvedValue({ ...invoice, totalAmount: '121.10' });

    expect(await service.main(INVOICE_ID)).toEqual({ set: [], clear: ['TAX_ERROR'] });

    // 0.10 is inside totalAmountTolerance '0.10': no TOTAL_AMOUNT_MISMATCH.
    expect(createTraceService.main).not.toHaveBeenCalled();
  });
});
