import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/get/business-partner-portal-get-purchase-invoice-position-taxes.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/update/business-partner-portal-update-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/get/business-partner-portal-get-purchase-invoice-tax-breakdowns.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/update/business-partner-portal-update-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { AUTOMATION_STATE_MACHINE_READER } from '@bridges/automation/state-machine/index.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER } from '@bridges/business-partner-portal/purchase-tax/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceTaxValidationService } from './business-partner-portal-purchase-invoice-tax-validation.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceTaxValidationService', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const EXTRACTED_STATE_ID = '22222222-2222-4222-8222-222222222222';
  const LEGAL_ENTITY_ID = '33333333-3333-4333-8333-333333333333';
  const COUNTRY_ID = '44444444-4444-4444-8444-444444444444';

  // Drizzle returns numeric columns as strings: the service must cope with that.
  const invoice = {
    id: INVOICE_ID,
    stateId: EXTRACTED_STATE_ID,
    legalEntityId: LEGAL_ENTITY_ID,
    fiscalPositionId: null,
    subtotal: '100.00',
    totalAmount: '121.00',
    taxAmount: '21.00',
  };
  const legalEntity = {
    id: LEGAL_ENTITY_ID,
    countryId: COUNTRY_ID,
    administrativeAreaLevel1Id: null,
    sendWithUnmatchedTaxes: false,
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
  const getPositionsService = { main: vi.fn() };
  const getPositionTaxesService = { main: vi.fn() };
  const getBreakdownsService = { main: vi.fn() };
  const updatePositionTaxService = { main: vi.fn() };
  const updateBreakdownService = { main: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const stateMover = { moveTo: vi.fn() };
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
    stateReader.findStateByCode.mockResolvedValue({ id: EXTRACTED_STATE_ID, code: 'EXTRACTED' });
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
    stateMover.moveTo.mockImplementation(async (_id: string, code: string) => {
      sequence.push(`move:${code}`);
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
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
        { provide: BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER, useValue: taxReader },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceTaxValidationService);
  });

  it('does nothing when the invoice is no longer EXTRACTED (the verdict or the duplicate check moved it)', async () => {
    findInvoiceService.main.mockResolvedValue({ ...invoice, stateId: 'some-other-state' });

    await service.main(INVOICE_ID);

    expect(getBreakdownsService.main).not.toHaveBeenCalled();
    expect(db.transaction).not.toHaveBeenCalled();
    expect(stateMover.moveTo).not.toHaveBeenCalled();
  });

  it('fails loudly when an EXTRACTED invoice has no legal entity: the verdict would have sent it to review', async () => {
    findInvoiceService.main.mockResolvedValue({ ...invoice, legalEntityId: null });

    await expect(service.main(INVOICE_ID)).rejects.toThrow(INVOICE_ID);

    expect(stateMover.moveTo).not.toHaveBeenCalled();
  });

  it('looks the catalog up by the country of the legal entity, not by anything of the supplier', async () => {
    await service.main(INVOICE_ID);

    expect(findLegalEntityService.main).toHaveBeenCalledWith(LEGAL_ENTITY_ID);
    expect(taxReader.findActivePurchaseTaxesByCountry).toHaveBeenCalledWith(COUNTRY_ID);
  });

  it('stores the taxId of a matched row inside a transaction and leaves a clean invoice in EXTRACTED', async () => {
    await service.main(INVOICE_ID);

    expect(updateBreakdownService.main).toHaveBeenCalledWith(
      { id: 'brk-1', taxId: 'vat-21' },
      undefined,
      { repositoryOptions: { transaction: tx } },
    );
    expect(createTraceService.main).not.toHaveBeenCalled();
    expect(stateMover.moveTo).not.toHaveBeenCalled();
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

    await service.main(INVOICE_ID);

    // subtotal 100 + taxAmount 21 = totalAmount 121.
    expect(createTraceService.main).not.toHaveBeenCalled();
    expect(stateMover.moveTo).not.toHaveBeenCalled();
  });

  it('does not rewrite a taxId that is already the matched one', async () => {
    getBreakdownsService.main.mockResolvedValue([breakdown({ taxId: 'vat-21' })]);

    await service.main(INVOICE_ID);

    expect(updateBreakdownService.main).not.toHaveBeenCalled();
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it('keeps a stored taxId on a re-run: no write, no trace, and the invoice is not sent back to review', async () => {
    getBreakdownsService.main.mockResolvedValue([
      breakdown({ taxId: 'reviewer-tax', percentage: '7.00', amount: '7.00' }),
    ]);
    findInvoiceService.main.mockResolvedValue({ ...invoice, totalAmount: '107.00' });

    await service.main(INVOICE_ID);

    expect(updateBreakdownService.main).not.toHaveBeenCalled();
    expect(createTraceService.main).not.toHaveBeenCalled();
    expect(db.transaction).not.toHaveBeenCalled();
    expect(stateMover.moveTo).not.toHaveBeenCalled();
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

  it('writes every trace row and the taxIds in one transaction, then moves the invoice to IN_REVIEW after the commit', async () => {
    getBreakdownsService.main.mockResolvedValue([
      breakdown(),
      breakdown({ id: 'brk-7', percentage: '7.00', amount: '9.00' }),
    ]);
    findInvoiceService.main.mockResolvedValue({ ...invoice, totalAmount: '130.00' });

    await service.main(INVOICE_ID);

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
    expect(stateMover.moveTo).toHaveBeenCalledWith(INVOICE_ID, 'IN_REVIEW');
    expect(sequence.at(-1)).toBe('move:IN_REVIEW');
    expect(sequence.indexOf('tx:commit')).toBeLessThan(sequence.indexOf('move:IN_REVIEW'));
  });

  it('records an unmatched tax in the trace without moving the invoice when the legal entity sends unmatched taxes', async () => {
    findLegalEntityService.main.mockResolvedValue({ ...legalEntity, sendWithUnmatchedTaxes: true });
    getBreakdownsService.main.mockResolvedValue([
      breakdown({ percentage: '7.00', amount: '7.00' }),
    ]);
    findInvoiceService.main.mockResolvedValue({ ...invoice, totalAmount: '107.00' });

    await service.main(INVOICE_ID);

    expect(createTraceService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: 'TAX_UNMATCHED',
        detail: expect.objectContaining({ sent: true }),
      }),
      { repositoryOptions: { transaction: tx } },
    );
    expect(stateMover.moveTo).not.toHaveBeenCalled();
  });

  it('does not move the invoice when the transaction fails', async () => {
    getBreakdownsService.main.mockResolvedValue([
      breakdown({ percentage: '7.00', amount: '7.00' }),
    ]);
    findInvoiceService.main.mockResolvedValue({ ...invoice, totalAmount: '107.00' });
    createTraceService.main.mockRejectedValue(new Error('trace failed'));

    await expect(service.main(INVOICE_ID)).rejects.toThrow('trace failed');

    expect(stateMover.moveTo).not.toHaveBeenCalled();
  });

  it('applies the tolerances of the legal entity, read from their string form', async () => {
    findInvoiceService.main.mockResolvedValue({ ...invoice, totalAmount: '121.10' });

    await service.main(INVOICE_ID);

    // 0.10 is inside totalAmountTolerance '0.10': no TOTAL_AMOUNT_MISMATCH.
    expect(createTraceService.main).not.toHaveBeenCalled();
    expect(stateMover.moveTo).not.toHaveBeenCalled();
  });
});
