import type { BusinessPartnerPortalPurchaseTax } from '@bridges/business-partner-portal/purchase-tax/index.js';
import {
  businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput,
  type BusinessPartnerPortalPurchaseInvoiceReviewDeriveSource,
} from './business-partner-portal-build-purchase-invoice-review-derive-input.function.js';

const CATALOG: BusinessPartnerPortalPurchaseTax[] = [
  {
    id: 'vat-21',
    code: 'VAT21',
    percentage: 21,
    category: 'STANDARD_VAT',
    administrativeAreaLevel1Id: null,
    fiscalPositionIds: [],
  },
];

const context = (
  overrides: Partial<BusinessPartnerPortalPurchaseInvoiceReviewDeriveSource['context']> = {},
): BusinessPartnerPortalPurchaseInvoiceReviewDeriveSource['context'] => ({
  invoice: { fiscalPositionId: 'fp-stored' },
  readTotalAmount: 121,
  supplier: { administrativeAreaLevel1Id: 'region-1' },
  legalEntity: {
    sendWithUnmatchedTaxes: true,
    sendWithAmbiguousTaxes: true,
    rowAmountTolerance: 0.02,
    totalAmountTolerance: 0.1,
  },
  catalog: CATALOG,
  stored: {
    positions: [{ id: 'pos-1', positionNumber: 1, description: 'Servicio', positionTotal: 100 }],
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
      { id: 'brk-1', taxId: 'vat-21', label: null, percentage: 21, base: 100, amount: 21.5 },
    ],
  },
  readBreakdowns: [
    { taxId: null, label: 'IVA', percentage: 21, base: 100, amount: 21 },
    { taxId: null, label: null, percentage: null, base: null, amount: 23.73 },
  ],
  supplierTin: { read: 'B-READ', master: 'B-MASTER' },
  customerTin: { hasLegalEntity: true, read: null, master: null },
  doubt: { reasons: [{ code: 'KEY_FIELD_MISSING', field: 'invoiceDate' }], review: null },
  ...overrides,
});

const payload = (
  overrides: Partial<BusinessPartnerPortalPurchaseInvoiceReviewDeriveSource['payload']> = {},
): BusinessPartnerPortalPurchaseInvoiceReviewDeriveSource['payload'] => ({
  hasManualTaxAmounts: true,
  fiscalPositionId: 'fp-payload',
  positions: [
    {
      id: 'pos-1',
      positionTotal: 100,
      taxes: [{ id: 'ptx-1', taxId: 'vat-21' }, { id: 'ptx-2' }],
    },
  ],
  taxBreakdownAmounts: [{ key: 'vat-21', amount: 21.5 }],
  ...overrides,
});

describe('businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput', () => {
  it('builds the derivation input from the payload (what was edited) and the context (what was read)', () => {
    const input = businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
      payload: payload(),
      context: context(),
    });

    expect(input).toEqual({
      header: { hasManualTaxAmounts: true, fiscalPositionId: 'fp-payload', readTotalAmount: 121 },
      // A tax without taxId (an unmatched read the reviewer kept) reaches the derivation as null.
      positions: [
        {
          id: 'pos-1',
          positionTotal: 100,
          taxes: [
            { id: 'ptx-1', taxId: 'vat-21' },
            { id: 'ptx-2', taxId: null },
          ],
        },
      ],
      manualAmounts: [{ key: 'vat-21', amount: 21.5 }],
      stored: {
        positionTaxes: [{ id: 'ptx-1', taxId: null, percentage: 7, label: 'Tasa local' }],
        breakdowns: [{ taxId: 'vat-21', percentage: 21, label: null, amount: 21.5 }],
      },
      supplier: { administrativeAreaLevel1Id: 'region-1' },
      legalEntity: {
        sendWithUnmatchedTaxes: true,
        sendWithAmbiguousTaxes: true,
        rowAmountTolerance: 0.02,
        totalAmountTolerance: 0.1,
      },
      readBreakdowns: [
        { taxId: null, label: 'IVA', percentage: 21, base: 100, amount: 21 },
        { taxId: null, label: null, percentage: null, base: null, amount: 23.73 },
      ],
      catalog: CATALOG,
      supplierTin: { read: 'B-READ', master: 'B-MASTER' },
      customerTin: { hasLegalEntity: true, read: null, master: null },
      doubt: { reasons: [{ code: 'KEY_FIELD_MISSING', field: 'invoiceDate' }], review: null },
    });
  });

  it('hands over a null supplier as it is: the tax control does not run without one', () => {
    const input = businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
      payload: payload(),
      context: context({ supplier: null }),
    });

    expect(input.supplier).toBeNull();
  });

  it('hands over the total the document read, never one from the payload', () => {
    const input = businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
      payload: { ...payload(), totalAmount: 999 } as never,
      context: context({ readTotalAmount: 130 }),
    });

    expect(input.header.readTotalAmount).toBe(130);
  });

  it('an omitted fiscalPositionId keeps the stored one, and an explicit null clears it', () => {
    const omitted = businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
      payload: payload({ fiscalPositionId: undefined }),
      context: context(),
    });
    const cleared = businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
      payload: payload({ fiscalPositionId: null }),
      context: context(),
    });

    expect(omitted.header.fiscalPositionId).toBe('fp-stored');
    expect(cleared.header.fiscalPositionId).toBeNull();
  });
});
