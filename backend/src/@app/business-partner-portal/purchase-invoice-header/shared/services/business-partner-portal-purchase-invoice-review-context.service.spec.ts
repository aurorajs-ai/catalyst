import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/get/business-partner-portal-get-purchase-invoice-position-taxes.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/get/business-partner-portal-get-purchase-invoice-tax-breakdowns.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTracesService } from '@app/business-partner-portal/purchase-invoice-trace/application/get/business-partner-portal-get-purchase-invoice-traces.service.js';
import { BusinessPartnerPortalSupplierFiscalLocationService } from '@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-supplier-fiscal-location.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER } from '@bridges/business-partner-portal/purchase-tax/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceReviewContextService } from './business-partner-portal-purchase-invoice-review-context.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceReviewContextService', () => {
  let service: BusinessPartnerPortalPurchaseInvoiceReviewContextService;

  const findInvoiceService = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  const findPartnerService = { main: vi.fn() };
  const fiscalLocationService = { main: vi.fn() };
  const getPositionsService = { main: vi.fn() };
  const getPositionTaxesService = { main: vi.fn() };
  const getBreakdownsService = { main: vi.fn() };
  const getTracesService = { main: vi.fn() };
  const taxReader = { findActivePurchaseTaxesByCountry: vi.fn() };

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { transaction: { marker: 'TX' } } };
  const invoiceId = 'inv-1';
  const CATALOG = [
    {
      id: 'vat-21',
      code: 'VAT21',
      percentage: 21,
      category: 'STANDARD_VAT',
      administrativeAreaLevel1Id: null,
      fiscalPositionIds: [],
    },
  ];

  const invoice = (overrides: object = {}) => ({
    id: invoiceId,
    legalEntityId: 'le-1',
    businessPartnerId: 'partner-stored',
    supplierTin: 'B-STORED',
    totalAmount: '121.00',
    extractedData: null,
    state: { code: 'IN_REVIEW', category: { code: 'REVIEW' } },
    ...overrides,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    findInvoiceService.main.mockResolvedValue(invoice());
    findLegalEntityService.main.mockResolvedValue({
      id: 'le-1',
      countryId: 'country-es',
      sendWithUnmatchedTaxes: true,
      sendWithAmbiguousTaxes: false,
      rowAmountTolerance: '0.02',
      totalAmountTolerance: '0.10',
      tin: 'ES A-LE-MASTER',
    });
    findPartnerService.main.mockResolvedValue({ id: 'partner-selected', tin: 'ES B12345678' });
    fiscalLocationService.main.mockResolvedValue({
      countryId: 'country-it',
      administrativeAreaLevel1Id: 'region-s',
    });
    getPositionsService.main.mockResolvedValue([
      {
        id: 'pos-1',
        positionNumber: 1,
        description: 'Servicio',
        quantity: '3.0000',
        unitPrice: '8.26',
        subtotal: '24.79',
        discountPercent: '5.00',
        discountAmount: '1.24',
        positionTotal: '23.55',
      },
    ]);
    getPositionTaxesService.main.mockResolvedValue([
      {
        id: 'ptx-1',
        purchaseInvoicePositionId: 'pos-1',
        taxId: null,
        label: 'Tasa local',
        percentage: '7.00',
        amount: '7.00',
      },
    ]);
    getBreakdownsService.main.mockResolvedValue([
      {
        id: 'brk-1',
        taxId: 'vat-21',
        label: null,
        percentage: '21.00',
        base: '100.00',
        amount: '21.00',
      },
    ]);
    getTracesService.main.mockResolvedValue([]);
    taxReader.findActivePurchaseTaxesByCountry.mockResolvedValue(CATALOG);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceReviewContextService,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        {
          provide: BusinessPartnerPortalFindLegalEntityByIdService,
          useValue: findLegalEntityService,
        },
        {
          provide: BusinessPartnerPortalFindBusinessPartnerByIdService,
          useValue: findPartnerService,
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
          provide: BusinessPartnerPortalGetPurchaseInvoiceTracesService,
          useValue: getTracesService,
        },
        { provide: BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER, useValue: taxReader },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceReviewContextService);
  });

  describe('the doubt', () => {
    const REASONS = [{ code: 'KEY_FIELD_MISSING', field: 'totalAmount' }];
    const REVIEW = { actions: [], reconciled: true, humanReviewReason: null };

    it('reads the reasons and the review from the snapshot, never from the trace', async () => {
      findInvoiceService.main.mockResolvedValue(
        invoice({ extractedData: { header: {}, doubt: { reasons: REASONS, review: REVIEW } } }),
      );

      const context = await service.load(invoiceId, {}, handlerMeta as any);

      expect(context.doubt).toEqual({ reasons: REASONS, review: REVIEW });
      expect(getTracesService.main).not.toHaveBeenCalled();
    });

    it.each([
      ['an invoice without snapshot', null],
      ['a snapshot written before the doubt existed', { header: {} }],
      ['a doubt block that is not an object', { header: {}, doubt: 'x' }],
      ['reasons that are not a list', { header: {}, doubt: { reasons: 3, review: null } }],
    ])('has no reasons and no review for %s', async (_label, extractedData) => {
      findInvoiceService.main.mockResolvedValue(invoice({ extractedData }));

      const context = await service.load(invoiceId, {}, handlerMeta as any);

      expect(context.doubt).toEqual({ reasons: [], review: null });
    });
  });

  describe('the invoice, its legal entity and the catalog', () => {
    it('reads the invoice with the category of its state', async () => {
      const context = await service.load(
        invoiceId,
        { businessPartnerId: null },
        handlerMeta as any,
      );

      expect(findInvoiceService.main).toHaveBeenCalledWith(
        invoiceId,
        { relations: { state: { relations: { category: true } } } },
        handlerMeta,
      );
      expect(context.invoice.id).toBe(invoiceId);
    });

    it('the read total comes from extractedData.header, never from the stored total a save overwrites', async () => {
      findInvoiceService.main.mockResolvedValue(
        invoice({ totalAmount: '999.00', extractedData: { header: { totalAmount: 121.5 } } }),
      );

      const context = await service.load(invoiceId, { businessPartnerId: null });

      expect(context.readTotalAmount).toBe(121.5);
    });

    it('an invoice without snapshot has no read total, although it stores one', async () => {
      const context = await service.load(invoiceId, { businessPartnerId: null });

      expect(context.readTotalAmount).toBeNull();
    });

    it('takes tolerances from the legal entity, as numbers, and the catalog of the supplier country', async () => {
      const context = await service.load(invoiceId, {});

      expect(findLegalEntityService.main).toHaveBeenCalledWith('le-1', undefined, undefined);
      expect(taxReader.findActivePurchaseTaxesByCountry).toHaveBeenCalledWith('country-it');
      expect(taxReader.findActivePurchaseTaxesByCountry).not.toHaveBeenCalledWith('country-es');
      expect(context.legalEntity).toEqual({
        sendWithUnmatchedTaxes: true,
        sendWithAmbiguousTaxes: false,
        rowAmountTolerance: 0.02,
        totalAmountTolerance: 0.1,
      });
      expect(context.catalog).toBe(CATALOG);
    });

    it('an invoice without legal entity has strict tolerances and reads no legal entity, but keeps the catalog of the supplier country', async () => {
      findInvoiceService.main.mockResolvedValue(invoice({ legalEntityId: null }));

      const context = await service.load(invoiceId, {});

      expect(findLegalEntityService.main).not.toHaveBeenCalled();
      expect(taxReader.findActivePurchaseTaxesByCountry).toHaveBeenCalledWith('country-it');
      expect(context.catalog).toBe(CATALOG);
      expect(context.legalEntity).toEqual({
        sendWithUnmatchedTaxes: false,
        sendWithAmbiguousTaxes: false,
        rowAmountTolerance: 0,
        totalAmountTolerance: 0,
      });
    });
  });

  describe('the legal entity of the payload', () => {
    const SELECTED = {
      id: 'le-2',
      countryId: 'country-pt',
      sendWithUnmatchedTaxes: false,
      sendWithAmbiguousTaxes: true,
      rowAmountTolerance: '0.05',
      totalAmountTolerance: '0.50',
      tin: 'ES A-LE-2',
    };

    it('takes the tolerances and flags from the legal entity selected in the payload, not the stored one', async () => {
      findLegalEntityService.main.mockResolvedValue(SELECTED);

      const context = await service.load(
        invoiceId,
        { businessPartnerId: null, legalEntityId: 'le-2' },
        handlerMeta as any,
      );

      expect(findLegalEntityService.main).toHaveBeenCalledWith('le-2', undefined, handlerMeta);
      expect(context.legalEntity).toEqual({
        sendWithUnmatchedTaxes: false,
        sendWithAmbiguousTaxes: true,
        rowAmountTolerance: 0.05,
        totalAmountTolerance: 0.5,
      });
    });

    it('an invoice without legal entity gets catalog and tolerances as soon as the payload selects one', async () => {
      findInvoiceService.main.mockResolvedValue(invoice({ legalEntityId: null }));
      findLegalEntityService.main.mockResolvedValue(SELECTED);

      const context = await service.load(invoiceId, { legalEntityId: 'le-2' });

      expect(taxReader.findActivePurchaseTaxesByCountry).toHaveBeenCalledWith('country-it');
      expect(context.catalog).toBe(CATALOG);
      expect(context.legalEntity.totalAmountTolerance).toBe(0.5);
    });

    it('the customer-tin verdict input follows the payload: the selected legal entity is the one whose master tin is compared', async () => {
      findInvoiceService.main.mockResolvedValue(invoice({ legalEntityId: null }));
      findLegalEntityService.main.mockResolvedValue(SELECTED);

      const context = await service.load(invoiceId, {
        businessPartnerId: null,
        legalEntityId: 'le-2',
      });

      expect(context.customerTin).toEqual({
        hasLegalEntity: true,
        read: null,
        master: 'ES A-LE-2',
      });
    });

    it('a payload without legal entity keeps the stored one', async () => {
      await service.load(invoiceId, { businessPartnerId: null, legalEntityId: null });

      expect(findLegalEntityService.main).toHaveBeenCalledWith('le-1', undefined, undefined);
    });
  });

  describe('the supplier tax scope', () => {
    it('takes the catalog and the territory from the billing location of the stored supplier', async () => {
      const context = await service.load(invoiceId, {}, handlerMeta as any);

      expect(fiscalLocationService.main).toHaveBeenCalledWith('partner-stored', handlerMeta);
      expect(taxReader.findActivePurchaseTaxesByCountry).toHaveBeenCalledWith('country-it');
      expect(context.supplier).toEqual({ administrativeAreaLevel1Id: 'region-s' });
      expect(context.catalog).toBe(CATALOG);
    });

    it('the supplier of the payload wins over the stored one', async () => {
      await service.load(invoiceId, { businessPartnerId: 'partner-selected' });

      expect(fiscalLocationService.main).toHaveBeenCalledTimes(1);
      expect(fiscalLocationService.main).toHaveBeenCalledWith('partner-selected', undefined);
    });

    it('a null supplier in the payload clears it: the tax control does not run', async () => {
      const context = await service.load(invoiceId, { businessPartnerId: null });

      expect(fiscalLocationService.main).not.toHaveBeenCalled();
      expect(taxReader.findActivePurchaseTaxesByCountry).not.toHaveBeenCalled();
      expect(context.supplier).toBeNull();
      expect(context.catalog).toEqual([]);
    });

    it('an invoice without a stored supplier and an omitted payload one does not run the control either', async () => {
      findInvoiceService.main.mockResolvedValue(invoice({ businessPartnerId: null }));

      const context = await service.load(invoiceId, {});

      expect(context.supplier).toBeNull();
    });

    it('a supplier without billing address gets an empty catalog and no territory', async () => {
      fiscalLocationService.main.mockResolvedValue(null);

      const context = await service.load(invoiceId, {});

      expect(taxReader.findActivePurchaseTaxesByCountry).not.toHaveBeenCalled();
      expect(context.supplier).toEqual({ administrativeAreaLevel1Id: null });
      expect(context.catalog).toEqual([]);
    });
  });

  describe('stored rows', () => {
    it('returns the lines, line taxes and breakdown with numeric columns converted to numbers', async () => {
      const context = await service.load(invoiceId, { businessPartnerId: null });

      expect(getPositionsService.main).toHaveBeenCalledWith(
        { where: { purchaseInvoiceHeaderId: { eq: invoiceId } } },
        undefined,
        undefined,
      );
      expect(getPositionTaxesService.main).toHaveBeenCalledWith(
        { where: { purchaseInvoicePositionId: { in: ['pos-1'] } } },
        undefined,
        undefined,
      );
      expect(getBreakdownsService.main).toHaveBeenCalledWith(
        { where: { purchaseInvoiceHeaderId: { eq: invoiceId } } },
        undefined,
        undefined,
      );
      expect(context.stored).toEqual({
        positions: [
          {
            id: 'pos-1',
            positionNumber: 1,
            description: 'Servicio',
            quantity: 3,
            unitPrice: 8.26,
            subtotal: 24.79,
            discountPercent: 5,
            discountAmount: 1.24,
            positionTotal: 23.55,
          },
        ],
        positionTaxes: [
          {
            id: 'ptx-1',
            purchaseInvoicePositionId: 'pos-1',
            taxId: null,
            label: 'Tasa local',
            percentage: 7,
            amount: 7,
          },
        ],
        breakdowns: [
          { id: 'brk-1', taxId: 'vat-21', label: null, percentage: 21, base: 100, amount: 21 },
        ],
      });
    });

    it('does not query line taxes for an invoice without lines', async () => {
      getPositionsService.main.mockResolvedValue([]);

      const context = await service.load(invoiceId, { businessPartnerId: null });

      expect(getPositionTaxesService.main).not.toHaveBeenCalled();
      expect(context.stored.positionTaxes).toEqual([]);
    });

    it('passes the caller handler meta (and so its transaction) to every read', async () => {
      await service.load(invoiceId, { businessPartnerId: 'partner-selected' }, handlerMeta as any);

      for (const read of [
        findLegalEntityService,
        findPartnerService,
        getPositionsService,
        getPositionTaxesService,
        getBreakdownsService,
      ]) {
        expect(read.main.mock.calls[0].at(-1)).toBe(handlerMeta);
      }
    });
  });

  describe('supplier tax ids', () => {
    it('the master tin is the one of the SELECTED supplier, not the stored one', async () => {
      const context = await service.load(invoiceId, { businessPartnerId: 'partner-selected' });

      expect(findPartnerService.main).toHaveBeenCalledWith(
        'partner-selected',
        undefined,
        undefined,
      );
      expect(context.supplierTin.master).toBe('ES B12345678');
    });

    it('an omitted supplier keeps the stored one: its master tin is read', async () => {
      const context = await service.load(invoiceId, {});

      expect(findPartnerService.main).toHaveBeenCalledWith('partner-stored', undefined, undefined);
      expect(context.supplierTin.master).toBe('ES B12345678');
    });

    it('no selected supplier: no master tin and no partner read', async () => {
      const context = await service.load(invoiceId, { businessPartnerId: null });

      expect(findPartnerService.main).not.toHaveBeenCalled();
      expect(context.supplierTin.master).toBeNull();
    });

    it('the read tin comes from extractedData.header, and the traces are not queried', async () => {
      findInvoiceService.main.mockResolvedValue(
        invoice({
          extractedData: { header: { supplierTin: 'B-READ' }, positions: [], taxBreakdowns: [] },
        }),
      );

      const context = await service.load(invoiceId, { businessPartnerId: null });

      expect(context.supplierTin.read).toBe('B-READ');
      expect(getTracesService.main).not.toHaveBeenCalled();
    });

    it('a snapshot that read no tin means no verdict: it does not fall back to the trace or the invoice', async () => {
      findInvoiceService.main.mockResolvedValue(
        invoice({ businessPartnerId: null, extractedData: { header: { supplierTin: null } } }),
      );

      const context = await service.load(invoiceId, { businessPartnerId: null });

      expect(context.supplierTin.read).toBeNull();
      expect(getTracesService.main).not.toHaveBeenCalled();
    });

    it('without snapshot, the read tin is the readTin of the latest SUPPLIER_TIN_MISMATCH trace', async () => {
      getTracesService.main.mockResolvedValue([
        { detail: { readTin: 'B-TRACE', supplierTin: 'X' } },
      ]);

      const context = await service.load(invoiceId, { businessPartnerId: null });

      expect(getTracesService.main).toHaveBeenCalledWith(
        {
          where: {
            purchaseInvoiceHeaderId: { eq: invoiceId },
            eventType: { eq: 'SUPPLIER_TIN_MISMATCH' },
          },
          order: [{ field: 'rowId', dir: 'desc' }],
          limit: 1,
        },
        undefined,
        undefined,
      );
      expect(context.supplierTin.read).toBe('B-TRACE');
    });

    it('without snapshot and trace, the invoice supplierTin counts only while no supplier is assigned', async () => {
      findInvoiceService.main.mockResolvedValue(invoice({ businessPartnerId: null }));
      expect((await service.load(invoiceId, { businessPartnerId: null })).supplierTin.read).toBe(
        'B-STORED',
      );

      findInvoiceService.main.mockResolvedValue(invoice({ businessPartnerId: 'partner-stored' }));
      expect(
        (await service.load(invoiceId, { businessPartnerId: null })).supplierTin.read,
      ).toBeNull();
    });
  });

  describe('customer tin without legal entity', () => {
    beforeEach(() => {
      findInvoiceService.main.mockResolvedValue(invoice({ legalEntityId: null }));
    });

    it('with a legal entity, reads the customer tin from extractedData.header and the master tin of the legal entity', async () => {
      findInvoiceService.main.mockResolvedValue(
        invoice({ extractedData: { header: { legalEntityTin: 'A-READ' } } }),
      );

      const context = await service.load(invoiceId, { businessPartnerId: null });

      expect(context.customerTin).toEqual({
        hasLegalEntity: true,
        read: 'A-READ',
        master: 'ES A-LE-MASTER',
      });
    });

    it('with a legal entity and no snapshot, the customer tin falls back to the identification trace', async () => {
      getTracesService.main.mockImplementation(async (query: any) =>
        query.where.eventType.eq === 'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY'
          ? [{ detail: { readTin: 'A-TRACE' } }]
          : [],
      );

      const context = await service.load(invoiceId, { businessPartnerId: null });

      expect(context.customerTin.read).toBe('A-TRACE');
    });

    it('a legal entity without master tin gives a null master', async () => {
      findLegalEntityService.main.mockResolvedValue({
        id: 'le-1',
        countryId: 'country-es',
        sendWithUnmatchedTaxes: true,
        sendWithAmbiguousTaxes: false,
        rowAmountTolerance: '0.02',
        totalAmountTolerance: '0.10',
        tin: undefined,
      });

      const context = await service.load(invoiceId, { businessPartnerId: null });

      expect(context.customerTin.master).toBeNull();
    });

    it('reads the customer tin from extractedData.header', async () => {
      findInvoiceService.main.mockResolvedValue(
        invoice({ legalEntityId: null, extractedData: { header: { legalEntityTin: 'A-READ' } } }),
      );

      const context = await service.load(invoiceId, { businessPartnerId: null });

      expect(context.customerTin).toEqual({ hasLegalEntity: false, read: 'A-READ', master: null });
    });

    it('without snapshot, falls back to the readTin of the latest CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY trace', async () => {
      getTracesService.main.mockImplementation(async (query: any) =>
        query.where.eventType.eq === 'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY'
          ? [{ detail: { readTin: 'A-TRACE' } }]
          : [],
      );

      const context = await service.load(invoiceId, { businessPartnerId: null });

      expect(getTracesService.main).toHaveBeenCalledWith(
        {
          where: {
            purchaseInvoiceHeaderId: { eq: invoiceId },
            eventType: { eq: 'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY' },
          },
          order: [{ field: 'rowId', dir: 'desc' }],
          limit: 1,
        },
        undefined,
        undefined,
      );
      expect(context.customerTin).toEqual({ hasLegalEntity: false, read: 'A-TRACE', master: null });
    });
  });

  describe('read breakdown rows', () => {
    it('are the rows of the extraction snapshot, as read, when the invoice has one', async () => {
      findInvoiceService.main.mockResolvedValue(
        invoice({
          extractedData: {
            header: {},
            positions: [],
            taxBreakdowns: [{ percentage: null, base: null, amount: 23.73 }],
          },
        }),
      );

      const context = await service.load(
        invoiceId,
        { businessPartnerId: null },
        handlerMeta as any,
      );

      expect(context.readBreakdowns).toEqual([
        { taxId: null, label: null, percentage: null, base: null, amount: 23.73 },
      ]);
    });

    it('are the stored breakdown rows when the invoice has no snapshot', async () => {
      const context = await service.load(
        invoiceId,
        { businessPartnerId: null },
        handlerMeta as any,
      );

      expect(context.readBreakdowns).toEqual([
        { taxId: 'vat-21', label: null, percentage: 21, base: 100, amount: 21 },
      ]);
    });

    it('a snapshot with no rows means nothing was read: the stored rows are not used', async () => {
      findInvoiceService.main.mockResolvedValue(
        invoice({ extractedData: { header: {}, positions: [], taxBreakdowns: [] } }),
      );

      const context = await service.load(
        invoiceId,
        { businessPartnerId: null },
        handlerMeta as any,
      );

      expect(context.readBreakdowns).toEqual([]);
    });
  });
});
