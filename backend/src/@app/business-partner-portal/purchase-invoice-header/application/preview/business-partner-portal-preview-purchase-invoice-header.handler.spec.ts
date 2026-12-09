// The derivation and the input builder are REAL: only the reads behind the context are faked. The
// module provides ONLY the context service, so a writer (or any other dependency) added to the
// handler makes the module fail to compile: that is what proves the preview writes nothing.
import {
  BusinessPartnerPortalPurchaseInvoiceReviewWarningCodeEnum as EventType,
  type BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceReviewContextService } from '../../shared/services/business-partner-portal-purchase-invoice-review-context.service.js';
import { BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler } from './business-partner-portal-preview-purchase-invoice-header.handler.js';

describe('BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler', () => {
  let handler: BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler;

  const contextService = { load: vi.fn() };
  const handlerMeta = { timezone: 'UTC' };
  const VAT_21 = {
    id: 'vat-21',
    code: 'VAT21',
    percentage: 21,
    category: 'STANDARD_VAT',
    administrativeAreaLevel1Id: null,
    fiscalPositionIds: [],
  };

  const readContext = (overrides: object = {}) => ({
    invoice: { id: 'inv-1', fiscalPositionId: null },
    readTotalAmount: 121,
    supplier: { administrativeAreaLevel1Id: null },
    legalEntity: {
      sendWithUnmatchedTaxes: false,
      sendWithAmbiguousTaxes: false,
      rowAmountTolerance: 0.02,
      totalAmountTolerance: 0.1,
    },
    catalog: [VAT_21],
    stored: { positions: [], positionTaxes: [], breakdowns: [] },
    readBreakdowns: [],
    supplierTin: { read: 'B-READ', master: 'B-OTHER' },
    customerTin: { hasLegalEntity: true, read: null, master: null },
    doubt: { reasons: [], review: null },
    ...overrides,
  });

  const payload = (
    overrides: Partial<BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput> = {},
  ): BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput => ({
    id: 'inv-1',
    legalEntityId: 'le-2',
    businessPartnerId: 'partner-2',
    fiscalPositionId: null,
    hasManualTaxAmounts: false,
    positions: [
      {
        id: 'pos-1',
        quantity: 1,
        unitPrice: 100,
        discountPercent: 0,
        taxes: [{ id: 'ptx-1', taxId: 'vat-21' }],
      },
    ],
    taxBreakdownAmounts: [],
    ...overrides,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    contextService.load.mockResolvedValue(readContext());

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler,
        {
          provide: BusinessPartnerPortalPurchaseInvoiceReviewContextService,
          useValue: contextService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler);
  });

  it('loads the context with the supplier and the legal entity of the payload and the caller meta', async () => {
    await handler.main(payload(), handlerMeta);

    expect(contextService.load).toHaveBeenCalledWith(
      'inv-1',
      { businessPartnerId: 'partner-2', legalEntityId: 'le-2' },
      handlerMeta,
    );
  });

  it('returns the derivation of the payload: line tax, breakdown row, subtotal, tax amount and expected total', async () => {
    const result = await handler.main(payload(), handlerMeta);

    expect(result.positions).toEqual([
      {
        id: 'pos-1',
        quantity: 1,
        unitPrice: 100,
        subtotal: 100,
        discountPercent: 0,
        discountAmount: 0,
        positionTotal: 100,
        taxes: [{ id: 'ptx-1', taxId: 'vat-21', label: null, percentage: 21, amount: 21 }],
      },
    ]);
    expect(result.taxBreakdowns).toEqual([
      { key: 'vat-21', taxId: 'vat-21', label: null, percentage: 21, base: 100, amount: 21 },
    ]);
    expect(result).toMatchObject({
      subtotal: 100,
      taxAmount: 21,
      totalAmount: 121,
      warnings: [
        {
          code: EventType.SUPPLIER_TIN_MISMATCH,
          detail: { readTin: 'B-READ', supplierTin: 'B-OTHER' },
        },
      ],
      supplierTin: { verdict: 'MISMATCH', readTin: 'B-READ', masterTin: 'B-OTHER' },
      legalEntityTin: { verdict: 'NO_VERDICT', readTin: null, masterTin: null },
    });
  });

  it('uses the manual amount of the payload in manual mode and warns beyond the tolerance', async () => {
    const result = await handler.main(
      payload({
        hasManualTaxAmounts: true,
        taxBreakdownAmounts: [{ key: 'vat-21', amount: 25 }],
      }),
      handlerMeta,
    );

    expect(result.taxBreakdowns[0].amount).toBe(25);
    expect(result.warnings.map(({ code }) => code)).toContain(EventType.TAX_AMOUNT_MISMATCH);
  });

  it('an invoice with no legal entity and none selected gets the WITHOUT_LEGAL_ENTITY verdict', async () => {
    contextService.load.mockResolvedValue(
      readContext({ customerTin: { hasLegalEntity: false, read: 'A-READ', master: null } }),
    );

    const result = await handler.main(payload({ legalEntityId: null }), handlerMeta);

    expect(result.legalEntityTin).toEqual({
      verdict: 'WITHOUT_LEGAL_ENTITY',
      readTin: 'A-READ',
      masterTin: null,
    });
  });

  it('computes the line amount from quantity, price and discount, and taxes the discounted amount (BR-BPP-PURCHASE-INVOICE-HEADER-084)', async () => {
    const result = await handler.main(
      payload({
        positions: [
          {
            id: 'pos-1',
            quantity: 2,
            unitPrice: 50,
            discountAmount: 10,
            taxes: [{ id: 'ptx-1', taxId: 'vat-21' }],
          },
        ],
      }),
      handlerMeta,
    );

    expect(result.positions[0]).toMatchObject({
      subtotal: 100,
      discountPercent: 10,
      discountAmount: 10,
      positionTotal: 90,
    });
    expect(result.positions[0].taxes[0].amount).toBe(18.9);
    expect(result.subtotal).toBe(90);
  });

  it('returns the read rows no derived row explains (CORVELA: lines without taxes, one row with only an amount)', async () => {
    contextService.load.mockResolvedValue(
      readContext({
        readBreakdowns: [{ taxId: null, label: null, percentage: null, base: null, amount: 23.73 }],
      }),
    );

    const result = await handler.main(
      payload({
        positions: [{ id: 'pos-1', quantity: 1, unitPrice: 100, discountPercent: 0, taxes: [] }],
      }),
    );

    expect(result.unassignedReadTaxBreakdowns).toEqual([
      { label: null, percentage: null, base: null, amount: 23.73 },
    ]);
    expect(result.taxBreakdowns).toEqual([]);
  });

  it('a customer tin that differs from the legal entity master tin warns and returns both', async () => {
    contextService.load.mockResolvedValue(
      readContext({
        customerTin: { hasLegalEntity: true, read: 'A11111111', master: 'B22222222' },
      }),
    );

    const result = await handler.main(payload(), handlerMeta);

    expect(result.legalEntityTin).toEqual({
      verdict: 'MISMATCH',
      readTin: 'A11111111',
      masterTin: 'B22222222',
    });
    expect(result.warnings.map(({ code }) => code)).toContain(EventType.LEGAL_ENTITY_TIN_MISMATCH);
  });

  it('writes nothing: the context service is the only dependency of the handler', () => {
    expect(
      Reflect.getMetadata(
        'design:paramtypes',
        BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler,
      ),
    ).toEqual([BusinessPartnerPortalPurchaseInvoiceReviewContextService]);
  });
});
