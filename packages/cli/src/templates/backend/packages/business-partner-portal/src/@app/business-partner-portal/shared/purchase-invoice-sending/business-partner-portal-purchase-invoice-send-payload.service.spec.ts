import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/get/business-partner-portal-get-purchase-invoice-position-taxes.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/get/business-partner-portal-get-purchase-invoice-tax-breakdowns.service.js';
import { BusinessPartnerPortalPurchaseInvoiceSendError } from '@bridges/business-partner-portal/purchase-invoice-sending/index.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER } from '@bridges/business-partner-portal/purchase-tax/index.js';
import { TOOLS_CUSTOM_FIELD_VALUE_STORE } from '@bridges/tools/custom-field/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceSendPayloadService } from './business-partner-portal-purchase-invoice-send-payload.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceSendPayloadService', () => {
  const INVOICE_ID = 'inv-1';
  const LEGAL_ENTITY_ID = 'le-1';
  const COUNTRY_ID = 'country-es';

  // Drizzle returns numeric columns as strings: the service must hand the port numbers.
  const invoice = (overrides: Record<string, unknown> = {}) => ({
    id: INVOICE_ID,
    supplierInvoiceNumber: 'F-2026-001',
    originalSupplierInvoiceNumber: 'F-2026-000',
    invoiceDate: '2026-10-15',
    totalAmount: '126.20',
    supplierTin: 'B70000070',
    supplierLegalName: 'Marolasa, S.L.U.',
    legalEntityLegalName: 'AGRUPACION EMPRESAS DE TURISMO, S.A.',
    legalEntityTin: 'A70000021',
    businessPartnerId: 'bp-1',
    legalEntityId: LEGAL_ENTITY_ID,
    ...overrides,
  });
  const legalEntity = {
    id: LEGAL_ENTITY_ID,
    countryId: COUNTRY_ID,
    externalId: 'LE-EXT',
    addressLine1: 'C. del Dr. Esquerdo, 136',
    city: 'MADRID',
  };
  const catalog = [
    { id: 'vat-21', category: 'STANDARD_VAT' },
    { id: 'surcharge', category: 'SURCHARGE' },
    { id: 'irpf', category: 'WITHHOLDING' },
    { id: 'rent-irpf', category: 'RENTAL_WITHHOLDING' },
    { id: 'it-ritenuta', category: 'WITHHOLDING' },
  ];

  const findInvoiceService = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  const findPartnerService = { main: vi.fn() };
  const getPositionsService = { main: vi.fn() };
  const getPositionTaxesService = { main: vi.fn() };
  const getBreakdownsService = { main: vi.fn() };
  const customFieldValues = { readByKey: vi.fn() };
  const taxReader = {
    findActivePurchaseTaxesByCountry: vi.fn(),
    findActivePurchaseTaxesByIds: vi.fn(),
  };
  let service: BusinessPartnerPortalPurchaseInvoiceSendPayloadService;

  const position = (id: string, positionTotal: string, extra: Record<string, unknown> = {}) => ({
    id,
    positionNumber: 1,
    quantity: '2.0000',
    description: 'Hotel night',
    positionTotal,
    ...extra,
  });
  const positionTax = (
    positionId: string,
    taxId: string | null,
    percentage: string,
    amount: string,
  ) => ({
    id: `${positionId}-${taxId ?? 'none'}-${percentage}`,
    purchaseInvoicePositionId: positionId,
    taxId,
    percentage,
    amount,
  });

  const sendInvoice = async (
    positions: unknown[],
    taxes: unknown[],
    breakdowns: unknown[] = [],
  ) => {
    getPositionsService.main.mockResolvedValue(positions);
    getPositionTaxesService.main.mockResolvedValue(taxes);
    getBreakdownsService.main.mockResolvedValue(breakdowns);

    return await service.main(INVOICE_ID);
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    findInvoiceService.main.mockResolvedValue(invoice());
    findLegalEntityService.main.mockResolvedValue(legalEntity);
    findPartnerService.main.mockResolvedValue({ id: 'bp-1', externalId: 'SUPPLIER-EXT' });
    getPositionsService.main.mockResolvedValue([]);
    getPositionTaxesService.main.mockResolvedValue([]);
    getBreakdownsService.main.mockResolvedValue([]);
    customFieldValues.readByKey.mockResolvedValue({});
    taxReader.findActivePurchaseTaxesByIds.mockImplementation(async (ids: string[]) =>
      catalog.filter(({ id }) => ids.includes(id)),
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceSendPayloadService,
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
        { provide: TOOLS_CUSTOM_FIELD_VALUE_STORE, useValue: customFieldValues },
        { provide: BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER, useValue: taxReader },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceSendPayloadService);
  });

  describe('the header, supplier and legal entity', () => {
    it('hands the port the header fields the contract needs, with decimals as numbers', async () => {
      const payload = await sendInvoice([], []);

      expect(payload).toMatchObject({
        id: INVOICE_ID,
        supplierInvoiceNumber: 'F-2026-001',
        originalSupplierInvoiceNumber: 'F-2026-000',
        invoiceDate: '2026-10-15',
        totalAmount: 126.2,
        supplierTin: 'B70000070',
        supplierLegalName: 'Marolasa, S.L.U.',
        legalEntityLegalName: 'AGRUPACION EMPRESAS DE TURISMO, S.A.',
        legalEntityTin: 'A70000021',
      });
    });

    it('takes the supplier external id from the business partner of the header', async () => {
      const payload = await sendInvoice([], []);

      expect(findPartnerService.main).toHaveBeenCalledWith('bp-1');
      expect(payload.supplier).toStrictEqual({ externalId: 'SUPPLIER-EXT' });
    });

    it('has no supplier external id, and reads no partner, when the header has no business partner', async () => {
      findInvoiceService.main.mockResolvedValue(invoice({ businessPartnerId: null }));

      const payload = await sendInvoice([], []);

      expect(findPartnerService.main).not.toHaveBeenCalled();
      expect(payload.supplier).toStrictEqual({ externalId: null });
    });

    it('maps a business partner without external id to null', async () => {
      findPartnerService.main.mockResolvedValue({ id: 'bp-1', externalId: undefined });

      const payload = await sendInvoice([], []);

      expect(payload.supplier).toStrictEqual({ externalId: null });
    });

    it('takes the legal entity external id, first address line and city', async () => {
      const payload = await sendInvoice([], []);

      expect(payload.legalEntity).toStrictEqual({
        externalId: 'LE-EXT',
        addressLine1: 'C. del Dr. Esquerdo, 136',
        city: 'MADRID',
      });
    });

    it('maps an original supplier invoice number that is absent to null', async () => {
      findInvoiceService.main.mockResolvedValue(
        invoice({ originalSupplierInvoiceNumber: undefined }),
      );

      const payload = await sendInvoice([], []);

      expect(payload.originalSupplierInvoiceNumber).toBeNull();
    });
  });

  describe('the positions', () => {
    it('carries quantity, description and net amount as numbers, in position order', async () => {
      const payload = await sendInvoice([position('pos-1', '100.00')], []);

      expect(getPositionsService.main).toHaveBeenCalledWith({
        where: { purchaseInvoiceHeaderId: { eq: INVOICE_ID } },
        order: [{ field: 'positionNumber', dir: 'asc' }],
      });
      expect(payload.positions).toHaveLength(1);
      expect(payload.positions[0]).toMatchObject({
        quantity: 2,
        description: 'Hotel night',
        positionTotal: 100,
      });
    });

    it('carries the custom values of each line from the value store, by the id of that line', async () => {
      customFieldValues.readByKey.mockImplementation(async (_entityType: string, id: string) =>
        id === 'pos-1' ? { locator: 'LOC-1' } : { locator: 'LOC-2' },
      );

      const payload = await sendInvoice(
        [position('pos-1', '100.00'), position('pos-2', '50.00')],
        [],
      );

      expect(customFieldValues.readByKey).toHaveBeenCalledWith(
        'BusinessPartnerPortalPurchaseInvoicePosition',
        'pos-1',
      );
      expect(payload.positions.map(({ customValues }) => customValues)).toStrictEqual([
        { locator: 'LOC-1' },
        { locator: 'LOC-2' },
      ]);
    });

    it('gives each line only its own taxes, with percentage and amount as numbers', async () => {
      const payload = await sendInvoice(
        [position('pos-1', '100.00'), position('pos-2', '50.00')],
        [
          positionTax('pos-1', 'vat-21', '21.00', '21.00'),
          positionTax('pos-1', 'surcharge', '5.20', '5.20'),
          positionTax('pos-2', 'vat-21', '21.00', '10.50'),
        ],
      );

      expect(payload.positions[0]!.taxes).toStrictEqual([
        { percentage: 21, amount: 21, isWithholding: false },
        { percentage: 5.2, amount: 5.2, isWithholding: false },
      ]);
      expect(payload.positions[1]!.taxes).toStrictEqual([
        { percentage: 21, amount: 10.5, isWithholding: false },
      ]);
    });

    it('reads no taxes when the invoice has no lines', async () => {
      await sendInvoice([], []);

      expect(getPositionTaxesService.main).not.toHaveBeenCalled();
    });
  });

  describe('the tax breakdown', () => {
    it('carries percentage, base and amount of each row as numbers', async () => {
      const payload = await sendInvoice(
        [],
        [],
        [{ id: 'b-1', taxId: 'vat-21', percentage: '21.00', base: '100.00', amount: '21.00' }],
      );

      expect(getBreakdownsService.main).toHaveBeenCalledWith({
        where: { purchaseInvoiceHeaderId: { eq: INVOICE_ID } },
      });
      expect(payload.taxBreakdowns).toStrictEqual([
        { percentage: 21, base: 100, amount: 21, isWithholding: false },
      ]);
    });
  });

  describe('isWithholding', () => {
    it('reads the taxes by the stored taxIds of every row, once each, never by country', async () => {
      await sendInvoice(
        [position('pos-1', '100.00')],
        [
          positionTax('pos-1', 'irpf', '15.00', '-15.00'),
          positionTax('pos-1', 'vat-21', '21.00', '21.00'),
          positionTax('pos-1', null, '7.00', '7.00'),
        ],
        [
          { id: 'b-1', taxId: 'vat-21', percentage: '21.00', base: '100.00', amount: '21.00' },
          { id: 'b-2', taxId: null, percentage: '7.00', base: '100.00', amount: '7.00' },
        ],
      );

      expect(taxReader.findActivePurchaseTaxesByIds).toHaveBeenCalledTimes(1);
      expect(taxReader.findActivePurchaseTaxesByIds.mock.calls[0]![0].sort()).toEqual([
        'irpf',
        'vat-21',
      ]);
      expect(taxReader.findActivePurchaseTaxesByCountry).not.toHaveBeenCalled();
    });

    it('is a withholding for a stored withholding of another country than the legal entity, even with a positive amount', async () => {
      const payload = await sendInvoice(
        [position('pos-1', '100.00')],
        [positionTax('pos-1', 'it-ritenuta', '20.00', '20.00')],
        [{ id: 'b-1', taxId: 'it-ritenuta', percentage: '20.00', base: '100.00', amount: '20.00' }],
      );

      expect(payload.positions[0]!.taxes[0]!.isWithholding).toBe(true);
      expect(payload.taxBreakdowns[0]!.isWithholding).toBe(true);
    });

    it('decides by sign a row whose id the reader does not return', async () => {
      const payload = await sendInvoice(
        [position('pos-1', '100.00')],
        [
          positionTax('pos-1', 'unknown-id', '20.00', '20.00'),
          positionTax('pos-1', 'unknown-id', '20.00', '-20.00'),
        ],
      );

      expect(payload.positions[0]!.taxes.map(({ isWithholding }) => isWithholding)).toStrictEqual([
        false,
        true,
      ]);
    });

    it.each([
      ['WITHHOLDING', 'irpf'],
      ['RENTAL_WITHHOLDING', 'rent-irpf'],
    ])(
      'is true for a row whose catalog tax is a %s, whatever sign was read',
      async (_category, taxId) => {
        const payload = await sendInvoice(
          [position('pos-1', '100.00')],
          [
            positionTax('pos-1', taxId, '15.00', '15.00'),
            positionTax('pos-1', taxId, '15.00', '-15.00'),
          ],
          [{ id: 'b-1', taxId, percentage: '15.00', base: '100.00', amount: '15.00' }],
        );

        expect(payload.positions[0]!.taxes.map(({ isWithholding }) => isWithholding)).toStrictEqual(
          [true, true],
        );
        expect(payload.taxBreakdowns[0]!.isWithholding).toBe(true);
      },
    );

    it('is false for a row whose catalog tax is of another category, even with the opposite sign', async () => {
      const payload = await sendInvoice(
        [position('pos-1', '100.00')],
        [positionTax('pos-1', 'vat-21', '21.00', '-21.00')],
      );

      expect(payload.positions[0]!.taxes[0]!.isWithholding).toBe(false);
    });

    describe('an unmatched row', () => {
      it('is a withholding when its amount has the sign opposite to the line net amount', async () => {
        const payload = await sendInvoice(
          [position('pos-1', '100.00')],
          [positionTax('pos-1', null, '15.00', '-15.00')],
        );

        expect(payload.positions[0]!.taxes[0]!.isWithholding).toBe(true);
      });

      it('is an ordinary tax when its amount has the same sign as the line net amount', async () => {
        const payload = await sendInvoice(
          [position('pos-1', '100.00')],
          [positionTax('pos-1', null, '15.00', '15.00')],
        );

        expect(payload.positions[0]!.taxes[0]!.isWithholding).toBe(false);
      });

      it('is an ordinary tax on a credit line (negative net amount) with a negative amount', async () => {
        const payload = await sendInvoice(
          [position('pos-1', '-100.00')],
          [positionTax('pos-1', null, '21.00', '-21.00')],
        );

        expect(payload.positions[0]!.taxes[0]!.isWithholding).toBe(false);
      });

      it('is a withholding on a credit line when its amount is positive', async () => {
        const payload = await sendInvoice(
          [position('pos-1', '-100.00')],
          [positionTax('pos-1', null, '15.00', '15.00')],
        );

        expect(payload.positions[0]!.taxes[0]!.isWithholding).toBe(true);
      });

      it('is an ordinary tax when the amount is zero: there is no opposite sign', async () => {
        const payload = await sendInvoice(
          [position('pos-1', '100.00')],
          [positionTax('pos-1', null, '0.00', '0.00')],
        );

        expect(payload.positions[0]!.taxes[0]!.isWithholding).toBe(false);
      });

      it('compares a breakdown row against its own base', async () => {
        const payload = await sendInvoice(
          [],
          [],
          [
            { id: 'b-1', taxId: null, percentage: '15.00', base: '100.00', amount: '-15.00' },
            { id: 'b-2', taxId: null, percentage: '21.00', base: '100.00', amount: '21.00' },
          ],
        );

        expect(payload.taxBreakdowns.map(({ isWithholding }) => isWithholding)).toStrictEqual([
          true,
          false,
        ]);
      });

      it('treats a stored tax that is not in the active catalog as unmatched', async () => {
        const payload = await sendInvoice(
          [position('pos-1', '100.00')],
          [positionTax('pos-1', 'retired-tax', '15.00', '-15.00')],
        );

        expect(payload.positions[0]!.taxes[0]!.isWithholding).toBe(true);
      });
    });
  });

  describe('data the BTP key needs', () => {
    it.each([['supplierInvoiceNumber'], ['invoiceDate']])(
      'throws a non-retryable REJECTED failure, before reading anything else, without %s',
      async (field) => {
        findInvoiceService.main.mockResolvedValue(invoice({ [field]: null }));

        const failure = await service.main(INVOICE_ID).catch((error: unknown) => error);

        expect(failure).toBeInstanceOf(BusinessPartnerPortalPurchaseInvoiceSendError);
        expect(failure).toMatchObject({ kind: 'REJECTED', isRetryable: false });
        expect((failure as Error).message).toContain(field);
        expect(getPositionsService.main).not.toHaveBeenCalled();
      },
    );

    it('treats a blank supplier invoice number as missing', async () => {
      findInvoiceService.main.mockResolvedValue(invoice({ supplierInvoiceNumber: '  ' }));

      await expect(service.main(INVOICE_ID)).rejects.toMatchObject({ kind: 'REJECTED' });
    });

    it('throws a non-retryable REJECTED failure when the invoice has no legal entity', async () => {
      findInvoiceService.main.mockResolvedValue(invoice({ legalEntityId: null }));

      await expect(service.main(INVOICE_ID)).rejects.toMatchObject({
        kind: 'REJECTED',
        isRetryable: false,
      });
    });
  });
});
